-- ============================================================================
-- ALMANAK: Complete Peer-to-Peer Student Borrowing & Admin Supervision Migration
-- - Direct Student-to-Student Borrowing (Admin approves books & monitors only)
-- - First-Come, First-Served chronological queue enforced server-side
-- - Owner-controlled Accept + Meetup + Deadline -> Handed Over -> Confirm Return
-- - Real Overdue detection & Notifications for Owner, Borrower, and Admin
-- ============================================================================

-- 1. Extend public.books for verified ownership & full lifecycle statuses
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS owner_auth_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS owner_department text;

ALTER TABLE public.books
  DROP CONSTRAINT IF EXISTS books_status_check;

ALTER TABLE public.books
  ADD CONSTRAINT books_status_check
  CHECK (status IN ('Pending Review', 'Approved', 'Rejected', 'Removed'));

ALTER TABLE public.books
  DROP CONSTRAINT IF EXISTS books_availability_check;

ALTER TABLE public.books
  ADD CONSTRAINT books_availability_check
  CHECK (availability IN ('Available', 'Currently Borrowed', 'Reserved', 'Exchanged'));

-- Backfill owner_auth_id from profiles / auth.users / student_email (preserving existing rows)
UPDATE public.books b
SET owner_auth_id = COALESCE(
  (SELECT COALESCE(p.auth_id, p.id) FROM public.profiles p WHERE p.id = b.user_id LIMIT 1),
  (SELECT u.id FROM auth.users u WHERE LOWER(BTRIM(u.email)) = LOWER(BTRIM(COALESCE(b.student_email, ''))) LIMIT 1)
)
WHERE b.owner_auth_id IS NULL;

-- Link Alex Chen's existing seeded listings if unlinked
UPDATE public.books b
SET student_email = 'alex.chen@campus.edu',
    owner_auth_id = u.id,
    user_id = COALESCE(b.user_id, (SELECT p.id FROM public.profiles p WHERE p.auth_id = u.id OR p.id = u.id LIMIT 1)),
    owner_department = COALESCE(b.owner_department, 'Computer Science & Engineering')
FROM auth.users u
WHERE LOWER(BTRIM(u.email)) = 'alex.chen@campus.edu'
  AND b.id IN ('ALM-2026-001', 'ALM-2026-004')
  AND b.owner_auth_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_books_owner_auth_id ON public.books(owner_auth_id);
CREATE INDEX IF NOT EXISTS idx_books_status_availability ON public.books(status, availability);

-- 2. Extend public.exchanges for meetup, deadline, handover, return & overdue tracking
ALTER TABLE public.exchanges
  ADD COLUMN IF NOT EXISTS meetup_location text,
  ADD COLUMN IF NOT EXISTS meetup_instructions text,
  ADD COLUMN IF NOT EXISTS return_deadline timestamp with time zone,
  ADD COLUMN IF NOT EXISTS accepted_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS handed_over_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS rejected_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS overdue_notified_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS owner_department text;

ALTER TABLE public.exchanges
  DROP CONSTRAINT IF EXISTS exchanges_status_check;

ALTER TABLE public.exchanges
  ADD CONSTRAINT exchanges_status_check
  CHECK (
    status IN (
      'Pending',
      'Accepted',
      'Active',
      'Returned',
      'Rejected',
      'Cancelled',
      'Approved for Pickup',
      'Completed',
      'Return Requested',
      'Declined',
      'Exchanged'
    )
  );

-- Replace trigger function first so backfills inside migrations succeed cleanly
CREATE OR REPLACE FUNCTION public.enforce_exchange_update_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF COALESCE(current_setting('almanak.trusted_rpc', true), '') = 'on' THEN
    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
  END IF;

  IF v_uid IS NULL AND (
    COALESCE(current_setting('role', true), '') IN ('postgres', 'service_role', 'supabase_admin')
    OR current_user IN ('postgres', 'service_role', 'supabase_admin')
  ) THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Borrowing workflow transitions must be executed by the authorized book owner or requester via platform actions.';
END;
$$;

-- Backfill owner_id & requester_id where null
UPDATE public.exchanges e
SET owner_id = COALESCE(
      e.owner_id,
      (SELECT b.owner_auth_id FROM public.books b WHERE b.id = e.book_id LIMIT 1),
      (SELECT u.id FROM auth.users u WHERE LOWER(BTRIM(u.email)) = LOWER(BTRIM(COALESCE(e.owner_email, ''))) LIMIT 1)
    ),
    requester_id = COALESCE(
      e.requester_id,
      (SELECT u.id FROM auth.users u WHERE LOWER(BTRIM(u.email)) = LOWER(BTRIM(COALESCE(e.requester_email, ''))) LIMIT 1)
    )
WHERE e.owner_id IS NULL OR e.requester_id IS NULL;

-- Recreate partial unique indexes for clean queue + single active borrowing guarantees
DROP INDEX IF EXISTS idx_exchanges_unique_active_by_uid;
DROP INDEX IF EXISTS idx_exchanges_unique_active_by_email;

CREATE UNIQUE INDEX IF NOT EXISTS idx_exchanges_unique_active_by_uid
  ON public.exchanges (book_id, requester_id)
  WHERE requester_id IS NOT NULL
    AND status IN ('Pending', 'Accepted', 'Active');

CREATE UNIQUE INDEX IF NOT EXISTS idx_exchanges_unique_active_by_email
  ON public.exchanges (book_id, LOWER(BTRIM(requester_email)))
  WHERE status IN ('Pending', 'Accepted', 'Active');

-- Only one Accepted or Active borrowing per physical book at any time
CREATE UNIQUE INDEX IF NOT EXISTS idx_exchanges_one_accepted_or_active_per_book
  ON public.exchanges (book_id)
  WHERE status IN ('Accepted', 'Active');

CREATE INDEX IF NOT EXISTS idx_exchanges_book_created ON public.exchanges(book_id, created_at ASC, id ASC);

-- 3. Extend public.campus_notifications with clickable navigation context
ALTER TABLE public.campus_notifications
  ADD COLUMN IF NOT EXISTS related_book_id text,
  ADD COLUMN IF NOT EXISTS link_view text;

ALTER TABLE public.campus_notifications
  DROP CONSTRAINT IF EXISTS campus_notifications_type_check;

ALTER TABLE public.campus_notifications
  ADD CONSTRAINT campus_notifications_type_check
  CHECK (
    type IN (
      'approval',
      'exchange',
      'bounty',
      'announcement',
      'return',
      'borrow_request',
      'request_accepted',
      'request_rejected',
      'request_cancelled',
      'handover',
      'overdue',
      'book_submitted'
    )
  );

-- Helper: insert notification safely inside RPCs
CREATE OR REPLACE FUNCTION public._create_notification(
  p_target_email text,
  p_title text,
  p_message text,
  p_type text,
  p_related_request_id text DEFAULT NULL,
  p_related_book_id text DEFAULT NULL,
  p_link_view text DEFAULT NULL,
  p_actor_name text DEFAULT NULL,
  p_actor_email text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.campus_notifications (
    id,
    target_email,
    title,
    message,
    type,
    related_request_id,
    related_book_id,
    link_view,
    actor_name,
    actor_email,
    is_read
  ) VALUES (
    'NTF-' || floor(extract(epoch from clock_timestamp()) * 1000)::bigint::text || '-' || substr(md5(random()::text), 1, 5),
    CASE WHEN p_target_email IN ('ADMIN', 'ALL') THEN p_target_email ELSE LOWER(BTRIM(p_target_email)) END,
    p_title,
    p_message,
    p_type,
    p_related_request_id,
    p_related_book_id,
    p_link_view,
    p_actor_name,
    CASE WHEN p_actor_email IS NULL THEN NULL ELSE LOWER(BTRIM(p_actor_email)) END,
    false
  );
END;
$$;

-- 4. Update books RLS so owners can read their own listings (including Pending/Rejected/Removed)
DROP POLICY IF EXISTS "Active students and admins read books" ON public.books;
CREATE POLICY "Active students and admins read books"
  ON public.books FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND (
        status = 'Approved'
        OR owner_auth_id = (SELECT auth.uid())
        OR user_id = (SELECT auth.uid())
        OR LOWER(BTRIM(COALESCE(student_email, ''))) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      )
    )
  );

-- 5. Hardened trigger for public.exchanges
-- Blocks arbitrary client UPDATEs outside trusted RPCs or SQL/admin migrations
CREATE OR REPLACE FUNCTION public.enforce_exchange_update_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF COALESCE(current_setting('almanak.trusted_rpc', true), '') = 'on' THEN
    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
  END IF;

  IF v_uid IS NULL AND COALESCE(current_setting('role', true), '') IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Borrowing workflow transitions must be executed by the authorized book owner or requester via platform actions.';
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_exchange_update_permissions ON public.exchanges;
CREATE TRIGGER trg_enforce_exchange_update_permissions
  BEFORE UPDATE ON public.exchanges
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_exchange_update_permissions();

-- RLS on public.exchanges: students can read their own incoming/outgoing; admins can read all for monitoring
DROP POLICY IF EXISTS "Eligible participants and admins read exchanges" ON public.exchanges;
DROP POLICY IF EXISTS "Eligible students request exchanges" ON public.exchanges;
DROP POLICY IF EXISTS "Participants and admins update exchanges" ON public.exchanges;

CREATE POLICY "Eligible participants and admins read exchanges"
  ON public.exchanges FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND (
        requester_id = (SELECT auth.uid())
        OR owner_id = (SELECT auth.uid())
        OR LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
        OR LOWER(BTRIM(owner_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      )
    )
  );

-- Direct INSERT/UPDATE prevented for clients; handled via validated RPCs below (keep policy tight)
CREATE POLICY "Eligible students request exchanges"
  ON public.exchanges FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_eligible_student((SELECT auth.uid()))
    AND requester_id = (SELECT auth.uid())
    AND LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
    AND status = 'Pending'
  );

-- ============================================================================
-- 6. SERVER-SIDE VALIDATED WORKFLOW RPCs
-- ============================================================================

-- A) Student submits a borrow request directly to the book owner
CREATE OR REPLACE FUNCTION public.submit_borrow_request(
  p_book_id text,
  p_note text DEFAULT NULL
)
RETURNS public.exchanges
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req_email text;
  v_req_name text;
  v_req_usn text;
  v_req_dept text;
  v_book public.books%ROWTYPE;
  v_owner_uid uuid;
  v_owner_email text;
  v_req_id text;
  v_inserted public.exchanges%ROWTYPE;
  v_queue_pos integer;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_eligible_student(v_uid) THEN
    RAISE EXCEPTION 'Only verified, active students can request to borrow books.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_req_email FROM auth.users WHERE id = v_uid;

  SELECT
    COALESCE(NULLIF(ext.f->>'full_name', ''), split_part(v_req_email, '@', 1)),
    NULLIF(ext.f->>'usn', ''),
    NULLIF(ext.f->>'department', '')
  INTO v_req_name, v_req_usn, v_req_dept
  FROM public.students s
  CROSS JOIN LATERAL (SELECT public._extract_student_fields(to_jsonb(s)) AS f) ext
  WHERE LOWER(BTRIM(ext.f->>'email')) = v_req_email
  LIMIT 1;

  IF v_req_dept IS NULL THEN
    SELECT department INTO v_req_dept FROM public.profiles WHERE auth_id = v_uid OR id = v_uid LIMIT 1;
  END IF;

  SELECT * INTO v_book FROM public.books WHERE id = p_book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book listing not found.';
  END IF;

  IF v_book.status <> 'Approved' THEN
    RAISE EXCEPTION 'This book is not approved for public discovery.';
  END IF;

  IF v_book.availability <> 'Available' THEN
    RAISE EXCEPTION 'This book is currently % and cannot be requested right now.', v_book.availability;
  END IF;

  v_owner_email := LOWER(BTRIM(COALESCE(v_book.student_email, '')));
  v_owner_uid := COALESCE(
    v_book.owner_auth_id,
    (SELECT COALESCE(p.auth_id, p.id) FROM public.profiles p WHERE p.id = v_book.user_id LIMIT 1),
    (SELECT u.id FROM auth.users u WHERE LOWER(BTRIM(u.email)) = v_owner_email LIMIT 1)
  );

  IF v_owner_uid IS NULL OR v_owner_email = '' THEN
    RAISE EXCEPTION 'This book listing does not have an active verified student owner.';
  END IF;

  IF v_owner_uid = v_uid OR v_owner_email = v_req_email THEN
    RAISE EXCEPTION 'You cannot request to borrow your own book.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.exchanges
    WHERE book_id = p_book_id
      AND (requester_id = v_uid OR LOWER(BTRIM(requester_email)) = v_req_email)
      AND status IN ('Pending', 'Accepted', 'Active')
  ) THEN
    RAISE EXCEPTION 'You already have an active or pending borrowing request for this book.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.exchanges
    WHERE book_id = p_book_id
      AND status IN ('Accepted', 'Active')
  ) THEN
    RAISE EXCEPTION 'This book already has a confirmed borrower awaiting handover or currently reading.';
  END IF;

  v_req_id := 'REQ-' || to_char(clock_timestamp(), 'YYMMDDHH24MISSMS') || '-' || upper(substr(md5(random()::text), 1, 3));

  INSERT INTO public.exchanges (
    id,
    book_id,
    book_title,
    book_author,
    book_image,
    book_cover_url,
    requester_id,
    requester_name,
    requester_email,
    requester_department,
    requester_student_id,
    owner_id,
    owner_name,
    owner_email,
    owner_department,
    status,
    exchange_type,
    pickup_zone,
    handover_notes,
    updated_at
  ) VALUES (
    v_req_id,
    v_book.id,
    v_book.title,
    v_book.author,
    v_book.processed_image_url,
    v_book.processed_image_url,
    v_uid,
    CASE WHEN v_req_usn IS NOT NULL THEN v_req_name || ' (' || v_req_usn || ')' ELSE v_req_name END,
    v_req_email,
    v_req_dept,
    v_req_usn,
    v_owner_uid,
    v_book.student_name,
    v_owner_email,
    v_book.owner_department,
    'Pending',
    'Borrow',
    v_book.pickup_zone,
    NULLIF(BTRIM(COALESCE(p_note, '')), ''),
    timezone('utc'::text, now())
  )
  RETURNING * INTO v_inserted;

  SELECT count(*)::integer INTO v_queue_pos
  FROM public.exchanges
  WHERE book_id = v_book.id AND status = 'Pending';

  PERFORM public._create_notification(
    v_owner_email,
    'New Borrow Request: "' || v_book.title || '"',
    v_inserted.requester_name || ' requested to borrow "' || v_book.title || '" (Queue #' || v_queue_pos || '). Review in My Requests.',
    'borrow_request',
    v_inserted.id,
    v_book.id,
    'my-requests',
    v_inserted.requester_name,
    v_req_email
  );

  PERFORM public._create_notification(
    'ADMIN',
    'New Borrowing Request (' || v_inserted.id || ')',
    v_inserted.requester_name || ' requested "' || v_book.title || '" from ' || v_book.student_name || '.',
    'borrow_request',
    v_inserted.id,
    v_book.id,
    'borrowing-records',
    v_inserted.requester_name,
    v_req_email
  );

  RETURN v_inserted;
END;
$$;

-- B) Book owner accepts or rejects a Pending request (strictly enforces First-Come, First-Served!)
CREATE OR REPLACE FUNCTION public.process_borrow_request(
  p_request_id text,
  p_action text, -- 'accept' | 'reject'
  p_meetup_location text DEFAULT NULL,
  p_meetup_instructions text DEFAULT NULL,
  p_return_deadline timestamp with time zone DEFAULT NULL,
  p_reason text DEFAULT NULL
)
RETURNS public.exchanges
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_email text;
  v_req public.exchanges%ROWTYPE;
  v_book public.books%ROWTYPE;
  v_earlier_count integer;
  v_updated public.exchanges%ROWTYPE;
  v_next_req public.exchanges%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_eligible_student(v_uid) THEN
    RAISE EXCEPTION 'Only verified active students can process borrowing requests for their books.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_actor_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_req FROM public.exchanges WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Borrowing request not found.';
  END IF;

  -- Lock the book and verify ownership (Admin MUST NOT process student borrowing decisions)
  SELECT * INTO v_book FROM public.books WHERE id = v_req.book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book listing not found.';
  END IF;

  IF NOT (
    v_req.owner_id = v_uid
    OR LOWER(BTRIM(v_req.owner_email)) = v_actor_email
    OR v_book.owner_auth_id = v_uid
    OR LOWER(BTRIM(COALESCE(v_book.student_email, ''))) = v_actor_email
  ) THEN
    RAISE EXCEPTION 'Only the book owner can accept or reject requests for this book.';
  END IF;

  IF v_req.status <> 'Pending' THEN
    RAISE EXCEPTION 'Only Pending requests can be processed (current status: %).', v_req.status;
  END IF;

  -- Enforce First-Come, First-Served priority queue
  SELECT count(*)::integer INTO v_earlier_count
  FROM public.exchanges
  WHERE book_id = v_req.book_id
    AND status = 'Pending'
    AND (created_at, id) < (v_req.created_at, v_req.id);

  IF v_earlier_count > 0 THEN
    RAISE EXCEPTION 'Priority order enforced: an earlier pending request must be processed before this request.';
  END IF;

  PERFORM set_config('almanak.trusted_rpc', 'on', true);

  IF LOWER(BTRIM(p_action)) = 'accept' THEN
    IF NULLIF(BTRIM(COALESCE(p_meetup_location, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Please provide a campus meetup location before accepting.';
    END IF;
    IF p_return_deadline IS NULL THEN
      RAISE EXCEPTION 'Please specify a return deadline before accepting.';
    END IF;
    IF v_book.availability <> 'Available' THEN
      RAISE EXCEPTION 'This book is currently % and cannot accept another borrower.', v_book.availability;
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.exchanges
      WHERE book_id = v_req.book_id
        AND id <> v_req.id
        AND status IN ('Accepted', 'Active')
    ) THEN
      RAISE EXCEPTION 'Another request for this book is already accepted or active.';
    END IF;

    UPDATE public.exchanges
    SET status = 'Accepted',
        meetup_location = BTRIM(p_meetup_location),
        meetup_instructions = NULLIF(BTRIM(COALESCE(p_meetup_instructions, '')), ''),
        return_deadline = p_return_deadline,
        due_date = (p_return_deadline AT TIME ZONE 'UTC')::date,
        scheduled_meeting = BTRIM(p_meetup_location),
        accepted_at = timezone('utc'::text, now())
    WHERE id = v_req.id
    RETURNING * INTO v_updated;

    PERFORM public._create_notification(
      v_updated.requester_email,
      'Borrow Request Accepted: "' || COALESCE(v_updated.book_title, v_book.title) || '"',
      'Meet ' || v_updated.owner_name || ' at ' || v_updated.meetup_location ||
      '. Return deadline: ' || to_char(v_updated.return_deadline, 'Mon DD, YYYY') ||
      COALESCE('. Note: ' || v_updated.meetup_instructions, '') || '.',
      'request_accepted',
      v_updated.id,
      v_book.id,
      'my-requests',
      v_updated.owner_name,
      v_actor_email
    );

    PERFORM public._create_notification(
      'ADMIN',
      'Request Accepted & Meetup Set (' || v_updated.id || ')',
      v_updated.owner_name || ' accepted ' || v_updated.requester_name || ' for "' || v_book.title || '" at ' || v_updated.meetup_location || ' (Deadline: ' || to_char(v_updated.return_deadline, 'Mon DD, YYYY') || ').',
      'request_accepted',
      v_updated.id,
      v_book.id,
      'borrowing-records',
      v_updated.owner_name,
      v_actor_email
    );

    RETURN v_updated;

  ELSIF LOWER(BTRIM(p_action)) = 'reject' THEN
    UPDATE public.exchanges
    SET status = 'Rejected',
        rejected_at = timezone('utc'::text, now()),
        rejection_reason = NULLIF(BTRIM(COALESCE(p_reason, '')), '')
    WHERE id = v_req.id
    RETURNING * INTO v_updated;

    PERFORM public._create_notification(
      v_updated.requester_email,
      'Request Rejected: "' || COALESCE(v_updated.book_title, v_book.title) || '"',
      'The book owner could not approve your request for "' || v_book.title || '"' ||
      COALESCE(' (' || v_updated.rejection_reason || ')', '') || '.',
      'request_rejected',
      v_updated.id,
      v_book.id,
      'my-requests',
      v_updated.owner_name,
      v_actor_email
    );

    PERFORM public._create_notification(
      'ADMIN',
      'Request Rejected (' || v_updated.id || ')',
      v_updated.owner_name || ' rejected ' || v_updated.requester_name || '''s request for "' || v_book.title || '".',
      'request_rejected',
      v_updated.id,
      v_book.id,
      'borrowing-records',
      v_updated.owner_name,
      v_actor_email
    );

    -- Check if another pending student moved up to Priority #1
    SELECT * INTO v_next_req
    FROM public.exchanges
    WHERE book_id = v_req.book_id AND status = 'Pending'
    ORDER BY created_at ASC, id ASC
    LIMIT 1;

    IF FOUND THEN
      PERFORM public._create_notification(
        v_actor_email,
        'Next Request Ready: "' || v_book.title || '"',
        v_next_req.requester_name || ' is now Priority #1 in the queue for "' || v_book.title || '".',
        'borrow_request',
        v_next_req.id,
        v_book.id,
        'my-requests',
        v_next_req.requester_name,
        v_next_req.requester_email
      );
    END IF;

    RETURN v_updated;
  ELSE
    RAISE EXCEPTION 'Invalid action. Use accept or reject.';
  END IF;
END;
$$;

-- C) Requester cancels their own Pending or Accepted request (before physical handover)
CREATE OR REPLACE FUNCTION public.cancel_borrow_request(
  p_request_id text
)
RETURNS public.exchanges
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_email text;
  v_req public.exchanges%ROWTYPE;
  v_updated public.exchanges%ROWTYPE;
  v_next_req public.exchanges%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_eligible_student(v_uid) THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_actor_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_req FROM public.exchanges WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found.';
  END IF;

  IF NOT (v_req.requester_id = v_uid OR LOWER(BTRIM(v_req.requester_email)) = v_actor_email) THEN
    RAISE EXCEPTION 'Only the requesting student can cancel this request.';
  END IF;

  IF v_req.status NOT IN ('Pending', 'Accepted') THEN
    RAISE EXCEPTION 'Cannot cancel a request with status %.', v_req.status;
  END IF;

  PERFORM set_config('almanak.trusted_rpc', 'on', true);

  UPDATE public.exchanges
  SET status = 'Cancelled',
      cancelled_at = timezone('utc'::text, now())
  WHERE id = v_req.id
  RETURNING * INTO v_updated;

  PERFORM public._create_notification(
    v_updated.owner_email,
    'Request Cancelled: "' || COALESCE(v_updated.book_title, 'Book') || '"',
    v_updated.requester_name || ' cancelled their borrowing request (' || v_updated.id || ').',
    'request_cancelled',
    v_updated.id,
    v_updated.book_id,
    'my-requests',
    v_updated.requester_name,
    v_actor_email
  );

  PERFORM public._create_notification(
    'ADMIN',
    'Request Cancelled (' || v_updated.id || ')',
    v_updated.requester_name || ' cancelled their request for "' || COALESCE(v_updated.book_title, 'Book') || '".',
    'request_cancelled',
    v_updated.id,
    v_updated.book_id,
    'borrowing-records',
    v_updated.requester_name,
    v_actor_email
  );

  SELECT * INTO v_next_req
  FROM public.exchanges
  WHERE book_id = v_req.book_id AND status = 'Pending'
  ORDER BY created_at ASC, id ASC
  LIMIT 1;

  IF FOUND THEN
    PERFORM public._create_notification(
      v_updated.owner_email,
      'Queue Updated: "' || COALESCE(v_updated.book_title, 'Book') || '"',
      v_next_req.requester_name || ' is now Priority #1 in your incoming queue.',
      'borrow_request',
      v_next_req.id,
      v_updated.book_id,
      'my-requests',
      v_next_req.requester_name,
      v_next_req.requester_email
    );
  END IF;

  RETURN v_updated;
END;
$$;

-- D) Owner clicks "Handed Over" -> activates borrowing & marks book Currently Borrowed
CREATE OR REPLACE FUNCTION public.confirm_book_handover(
  p_request_id text
)
RETURNS public.exchanges
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_email text;
  v_req public.exchanges%ROWTYPE;
  v_book public.books%ROWTYPE;
  v_updated public.exchanges%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_eligible_student(v_uid) THEN
    RAISE EXCEPTION 'Only verified active students can confirm handover.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_actor_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_req FROM public.exchanges WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Borrowing request not found.';
  END IF;

  SELECT * INTO v_book FROM public.books WHERE id = v_req.book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book listing not found.';
  END IF;

  IF NOT (
    v_req.owner_id = v_uid
    OR LOWER(BTRIM(v_req.owner_email)) = v_actor_email
    OR v_book.owner_auth_id = v_uid
    OR LOWER(BTRIM(COALESCE(v_book.student_email, ''))) = v_actor_email
  ) THEN
    RAISE EXCEPTION 'Only the book owner can confirm physical handover.';
  END IF;

  IF v_req.status <> 'Accepted' THEN
    RAISE EXCEPTION 'Handover can only be confirmed after accepting the request and setting meetup details.';
  END IF;

  PERFORM set_config('almanak.trusted_rpc', 'on', true);

  UPDATE public.exchanges
  SET status = 'Active',
      handed_over_at = timezone('utc'::text, now()),
      due_date = COALESCE(due_date, (return_deadline AT TIME ZONE 'UTC')::date)
  WHERE id = v_req.id
  RETURNING * INTO v_updated;

  UPDATE public.books
  SET availability = 'Currently Borrowed'
  WHERE id = v_book.id;

  PERFORM public._create_notification(
    v_updated.requester_email,
    'Book Handed Over: "' || v_book.title || '"',
    v_updated.owner_name || ' confirmed handover! Your borrowing is now Active. Return by ' ||
    to_char(v_updated.return_deadline, 'Mon DD, YYYY') || '.',
    'handover',
    v_updated.id,
    v_book.id,
    'my-borrowings',
    v_updated.owner_name,
    v_actor_email
  );

  PERFORM public._create_notification(
    'ADMIN',
    'Book Handed Over (' || v_updated.id || ')',
    v_updated.owner_name || ' handed "' || v_book.title || '" to ' || v_updated.requester_name ||
    ' (Return deadline: ' || to_char(v_updated.return_deadline, 'Mon DD, YYYY') || ').',
    'handover',
    v_updated.id,
    v_book.id,
    'borrowing-records',
    v_updated.owner_name,
    v_actor_email
  );

  RETURN v_updated;
END;
$$;

-- E) Owner clicks "Confirm Return" -> marks Returned & restores book to Available
CREATE OR REPLACE FUNCTION public.confirm_book_return(
  p_request_id text
)
RETURNS public.exchanges
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_actor_email text;
  v_req public.exchanges%ROWTYPE;
  v_book public.books%ROWTYPE;
  v_updated public.exchanges%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_eligible_student(v_uid) THEN
    RAISE EXCEPTION 'Only verified active students can confirm book return.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_actor_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_req FROM public.exchanges WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Borrowing transaction not found.';
  END IF;

  SELECT * INTO v_book FROM public.books WHERE id = v_req.book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book listing not found.';
  END IF;

  IF NOT (
    v_req.owner_id = v_uid
    OR LOWER(BTRIM(v_req.owner_email)) = v_actor_email
    OR v_book.owner_auth_id = v_uid
    OR LOWER(BTRIM(COALESCE(v_book.student_email, ''))) = v_actor_email
  ) THEN
    RAISE EXCEPTION 'Only the book owner can confirm that the book was returned.';
  END IF;

  IF v_req.status NOT IN ('Active', 'Completed', 'Return Requested') THEN
    RAISE EXCEPTION 'Only an active borrowing can be confirmed as returned (current status: %).', v_req.status;
  END IF;

  PERFORM set_config('almanak.trusted_rpc', 'on', true);

  UPDATE public.exchanges
  SET status = 'Returned',
      returned_at = timezone('utc'::text, now()),
      completed_at = COALESCE(completed_at, timezone('utc'::text, now()))
  WHERE id = v_req.id
  RETURNING * INTO v_updated;

  UPDATE public.books
  SET availability = 'Available'
  WHERE id = v_book.id;

  PERFORM public._create_notification(
    v_updated.requester_email,
    'Return Confirmed: "' || v_book.title || '"',
    v_updated.owner_name || ' confirmed your return of "' || v_book.title || '". Thank you!',
    'return',
    v_updated.id,
    v_book.id,
    'my-borrowings',
    v_updated.owner_name,
    v_actor_email
  );

  PERFORM public._create_notification(
    v_actor_email,
    'Book Returned: "' || v_book.title || '"',
    '"' || v_book.title || '" is now marked Available again on ALMANAK.',
    'return',
    v_updated.id,
    v_book.id,
    'my-books',
    v_updated.owner_name,
    v_actor_email
  );

  PERFORM public._create_notification(
    'ADMIN',
    'Book Returned (' || v_updated.id || ')',
    v_updated.requester_name || ' returned "' || v_book.title || '" to ' || v_updated.owner_name || '.',
    'return',
    v_updated.id,
    v_book.id,
    'borrowing-records',
    v_updated.owner_name,
    v_actor_email
  );

  RETURN v_updated;
END;
$$;

-- F) Owner edits own book or removes unborrowed listing (cannot self-approve or make pending/rejected available)
CREATE OR REPLACE FUNCTION public.owner_update_book(
  p_book_id text,
  p_title text,
  p_author text,
  p_genre text,
  p_condition text,
  p_pickup_zone text,
  p_description text DEFAULT NULL,
  p_availability text DEFAULT NULL
)
RETURNS public.books
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_book public.books%ROWTYPE;
  v_next_avail text;
  v_updated public.books%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_eligible_student(v_uid) THEN
    RAISE EXCEPTION 'Only verified active students can edit their books.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_book FROM public.books WHERE id = p_book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book not found.';
  END IF;

  IF NOT (
    v_book.owner_auth_id = v_uid
    OR LOWER(BTRIM(COALESCE(v_book.student_email, ''))) = v_email
  ) THEN
    RAISE EXCEPTION 'You can only edit your own book listings.';
  END IF;

  IF v_book.status = 'Removed' THEN
    RAISE EXCEPTION 'Removed books cannot be edited.';
  END IF;

  v_next_avail := v_book.availability;
  IF p_availability IS NOT NULL AND v_book.status = 'Approved' THEN
    IF v_book.availability = 'Currently Borrowed' THEN
      RAISE EXCEPTION 'Cannot change availability while the book is currently borrowed.';
    END IF;
    IF p_availability IN ('Available', 'Reserved') THEN
      v_next_avail := p_availability;
    END IF;
  END IF;

  UPDATE public.books
  SET title = COALESCE(NULLIF(BTRIM(p_title), ''), title),
      author = COALESCE(NULLIF(BTRIM(p_author), ''), author),
      category = COALESCE(NULLIF(BTRIM(p_genre), ''), category),
      genre = COALESCE(NULLIF(BTRIM(p_genre), ''), genre),
      condition = COALESCE(NULLIF(BTRIM(p_condition), ''), condition),
      pickup_zone = COALESCE(NULLIF(BTRIM(p_pickup_zone), ''), pickup_zone),
      description = COALESCE(p_description, description),
      availability = v_next_avail
  WHERE id = v_book.id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

CREATE OR REPLACE FUNCTION public.owner_remove_book(
  p_book_id text
)
RETURNS public.books
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_book public.books%ROWTYPE;
  v_updated public.books%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_eligible_student(v_uid) THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_book FROM public.books WHERE id = p_book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book not found.';
  END IF;

  IF NOT (
    v_book.owner_auth_id = v_uid
    OR LOWER(BTRIM(COALESCE(v_book.student_email, ''))) = v_email
  ) THEN
    RAISE EXCEPTION 'You can only remove your own book listings.';
  END IF;

  IF v_book.availability = 'Currently Borrowed' OR EXISTS (
    SELECT 1 FROM public.exchanges
    WHERE book_id = v_book.id AND status IN ('Accepted', 'Active')
  ) THEN
    RAISE EXCEPTION 'Cannot remove a book that has an accepted meetup or active borrowing.';
  END IF;

  PERFORM set_config('almanak.trusted_rpc', 'on', true);

  UPDATE public.exchanges
  SET status = 'Cancelled',
      cancelled_at = timezone('utc'::text, now())
  WHERE book_id = v_book.id AND status = 'Pending';

  UPDATE public.books
  SET status = 'Removed',
      availability = 'Reserved'
  WHERE id = v_book.id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

-- G) Admin approves or rejects student-uploaded books (never touches borrowing requests)
CREATE OR REPLACE FUNCTION public.admin_review_book(
  p_book_id text,
  p_decision text, -- 'Approved' | 'Rejected'
  p_notes text DEFAULT NULL
)
RETURNS public.books
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_admin_email text;
  v_book public.books%ROWTYPE;
  v_updated public.books%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin_user(v_uid) THEN
    RAISE EXCEPTION 'Only authorized administrators may review book listings.';
  END IF;

  IF p_decision NOT IN ('Approved', 'Rejected') THEN
    RAISE EXCEPTION 'Decision must be Approved or Rejected.';
  END IF;

  SELECT LOWER(BTRIM(email)) INTO v_admin_email FROM auth.users WHERE id = v_uid;

  SELECT * INTO v_book FROM public.books WHERE id = p_book_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Book listing not found.';
  END IF;

  UPDATE public.books
  SET status = p_decision,
      availability = CASE WHEN p_decision = 'Approved' THEN 'Available' ELSE availability END,
      admin_notes = NULLIF(BTRIM(COALESCE(p_notes, '')), ''),
      reviewed_at = timezone('utc'::text, now()),
      reviewed_by = v_admin_email
  WHERE id = v_book.id
  RETURNING * INTO v_updated;

  IF v_book.student_email IS NOT NULL THEN
    PERFORM public._create_notification(
      v_book.student_email,
      CASE WHEN p_decision = 'Approved' THEN 'Book Approved: "' || v_book.title || '"' ELSE 'Book Rejected: "' || v_book.title || '"' END,
      CASE
        WHEN p_decision = 'Approved' THEN 'Your book "' || v_book.title || '" is now live and Available in Discover Books!'
        ELSE 'Your submission "' || v_book.title || '" was not approved' || COALESCE(' (' || NULLIF(BTRIM(p_notes), '') || ')', '') || '.'
      END,
      'approval',
      NULL,
      v_book.id,
      'my-books',
      'Platform Admin',
      v_admin_email
    );
  END IF;

  PERFORM public._create_notification(
    'ADMIN',
    'Book ' || p_decision || ': "' || v_book.title || '"',
    'Reviewed listing by ' || v_book.student_name || ' (' || p_decision || ').',
    'approval',
    NULL,
    v_book.id,
    'book-approvals',
    'Platform Admin',
    v_admin_email
  );

  RETURN v_updated;
END;
$$;

-- H) Overdue detection: automatically identifies Active borrowings past return_deadline & notifies once
CREATE OR REPLACE FUNCTION public.check_and_notify_overdue_borrowings()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer := 0;
  rec public.exchanges%ROWTYPE;
  v_days integer;
BEGIN
  IF v_uid IS NULL OR (NOT public.is_admin_user(v_uid) AND NOT public.is_active_eligible_student(v_uid)) THEN
    RETURN 0;
  END IF;

  PERFORM set_config('almanak.trusted_rpc', 'on', true);

  FOR rec IN
    SELECT *
    FROM public.exchanges
    WHERE status = 'Active'
      AND returned_at IS NULL
      AND COALESCE(return_deadline, (due_date::timestamp AT TIME ZONE 'UTC')) < timezone('utc'::text, now())
      AND overdue_notified_at IS NULL
    FOR UPDATE SKIP LOCKED
  LOOP
    v_days := GREATEST(
      1,
      CEIL(EXTRACT(EPOCH FROM (timezone('utc'::text, now()) - COALESCE(rec.return_deadline, (rec.due_date::timestamp AT TIME ZONE 'UTC')))) / 86400.0)::integer
    );

    UPDATE public.exchanges
    SET overdue_notified_at = timezone('utc'::text, now())
    WHERE id = rec.id;

    PERFORM public._create_notification(
      rec.requester_email,
      'Overdue Book Reminder: "' || COALESCE(rec.book_title, 'Book') || '"',
      '"' || COALESCE(rec.book_title, 'Book') || '" is ' || v_days || ' day(s) overdue. Please coordinate its return with ' || rec.owner_name || '.',
      'overdue',
      rec.id,
      rec.book_id,
      'my-borrowings',
      'ALMANAK System',
      NULL
    );

    PERFORM public._create_notification(
      rec.owner_email,
      'Overdue Loan Notice: "' || COALESCE(rec.book_title, 'Book') || '"',
      rec.requester_name || ' has not yet returned "' || COALESCE(rec.book_title, 'Book') || '" (' || v_days || ' day(s) overdue).',
      'overdue',
      rec.id,
      rec.book_id,
      'my-requests',
      'ALMANAK System',
      NULL
    );

    PERFORM public._create_notification(
      'ADMIN',
      'Overdue Book Alert (' || rec.id || ')',
      '"' || COALESCE(rec.book_title, 'Book') || '" borrowed by ' || rec.requester_name || ' from ' || rec.owner_name || ' is ' || v_days || ' day(s) overdue.',
      'overdue',
      rec.id,
      rec.book_id,
      'overdue',
      'ALMANAK System',
      NULL
    );

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_borrow_request(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.process_borrow_request(text, text, text, text, timestamp with time zone, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_borrow_request(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_book_handover(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_book_return(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_update_book(text, text, text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_remove_book(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_book(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_notify_overdue_borrowings() TO authenticated;
