-- ============================================================================
-- ALMANAK: Harden Student-to-Admin Request Pipeline, RLS & Duplicate Prevention
-- ============================================================================

-- 1. Add requester_id, owner_id, and requester profile context columns to public.exchanges
ALTER TABLE public.exchanges
  ADD COLUMN IF NOT EXISTS requester_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS requester_department text,
  ADD COLUMN IF NOT EXISTS requester_student_id text,
  ADD COLUMN IF NOT EXISTS book_cover_url text;

-- Backfill book_cover_url from book_image where present
UPDATE public.exchanges
SET book_cover_url = COALESCE(book_cover_url, book_image)
WHERE book_cover_url IS NULL AND book_image IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_exchanges_requester_id ON public.exchanges(requester_id);
CREATE INDEX IF NOT EXISTS idx_exchanges_owner_id ON public.exchanges(owner_id);

-- Prevent duplicate active requests for the same book by the same authenticated student
CREATE UNIQUE INDEX IF NOT EXISTS idx_exchanges_unique_active_by_uid
  ON public.exchanges (book_id, requester_id)
  WHERE requester_id IS NOT NULL
    AND status IN ('Pending', 'Approved for Pickup', 'Completed', 'Return Requested');

CREATE UNIQUE INDEX IF NOT EXISTS idx_exchanges_unique_active_by_email
  ON public.exchanges (book_id, LOWER(BTRIM(requester_email)))
  WHERE status IN ('Pending', 'Approved for Pickup', 'Completed', 'Return Requested');

-- 2. Enforce that students cannot impersonate others or forge admin-controlled status transitions
CREATE OR REPLACE FUNCTION public.enforce_exchange_update_permissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_admin boolean := public.is_admin_user(v_uid);
BEGIN
  -- Allow privileged SQL/migration sessions where auth.uid() is null and role is service_role/postgres
  IF v_uid IS NULL AND COALESCE(current_setting('role', true), '') IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  IF v_is_admin THEN
    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
  END IF;

  -- Non-admins cannot alter immutable identity/request fields
  IF NEW.book_id IS DISTINCT FROM OLD.book_id
     OR NEW.requester_id IS DISTINCT FROM OLD.requester_id
     OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
     OR LOWER(BTRIM(NEW.requester_email)) IS DISTINCT FROM LOWER(BTRIM(OLD.requester_email))
     OR LOWER(BTRIM(NEW.owner_email)) IS DISTINCT FROM LOWER(BTRIM(OLD.owner_email))
     OR NEW.exchange_type IS DISTINCT FROM OLD.exchange_type
     OR NEW.pickup_pin IS DISTINCT FROM OLD.pickup_pin THEN
    RAISE EXCEPTION 'Only authorized administrators may modify request participants or handover PINs.';
  END IF;

  -- Students may ONLY transition an active borrowing from Completed -> Return Requested
  IF OLD.status = 'Completed'
     AND NEW.status = 'Return Requested'
     AND OLD.requester_id = v_uid THEN
    NEW.updated_at := timezone('utc'::text, now());
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Only authorized administrators may approve, reject, or finalize requests.';
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_exchange_update_permissions ON public.exchanges;
CREATE TRIGGER trg_enforce_exchange_update_permissions
  BEFORE UPDATE ON public.exchanges
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_exchange_update_permissions();

-- 3. Tighten RLS Policies on public.exchanges
ALTER TABLE public.exchanges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Eligible participants and admins read exchanges" ON public.exchanges;
DROP POLICY IF EXISTS "Eligible students request exchanges" ON public.exchanges;
DROP POLICY IF EXISTS "Participants and admins update exchanges" ON public.exchanges;

-- SELECT: Requester, book owner, or authorized Admin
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

-- INSERT: Only authenticated eligible student creating a 'Pending' request for themselves
CREATE POLICY "Eligible students request exchanges"
  ON public.exchanges FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND requester_id = (SELECT auth.uid())
      AND LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      AND status = 'Pending'
    )
  );

-- UPDATE: Admins can update any request; students can only update their own request to 'Return Requested'
CREATE POLICY "Participants and admins update exchanges"
  ON public.exchanges FOR UPDATE
  TO authenticated
  USING (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND requester_id = (SELECT auth.uid())
      AND status = 'Completed'
    )
  )
  WITH CHECK (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND requester_id = (SELECT auth.uid())
      AND status = 'Return Requested'
    )
  );
