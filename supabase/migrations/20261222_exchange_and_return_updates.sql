-- ============================================================================
-- ALMANAK: Real-Time Borrow & Return Request Sync to Admin Portal
-- Extends public.exchanges, adds public.campus_notifications, updates RLS,
-- and enables Supabase Realtime for instant Admin Portal updates.
-- ============================================================================

-- 1. Extend public.exchanges for full borrow, swap, and return lifecycle
ALTER TABLE public.exchanges
  DROP CONSTRAINT IF EXISTS exchanges_book_id_fkey;

ALTER TABLE public.exchanges
  ADD COLUMN IF NOT EXISTS book_title text,
  ADD COLUMN IF NOT EXISTS book_author text,
  ADD COLUMN IF NOT EXISTS book_image text,
  ADD COLUMN IF NOT EXISTS pickup_zone text,
  ADD COLUMN IF NOT EXISTS preferred_slot text,
  ADD COLUMN IF NOT EXISTS exchange_type text NOT NULL DEFAULT 'Borrow',
  ADD COLUMN IF NOT EXISTS offered_book_title text,
  ADD COLUMN IF NOT EXISTS pickup_pin text,
  ADD COLUMN IF NOT EXISTS due_date date,
  ADD COLUMN IF NOT EXISTS return_requested_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS return_note text,
  ADD COLUMN IF NOT EXISTS returned_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now());

ALTER TABLE public.exchanges
  DROP CONSTRAINT IF EXISTS exchanges_status_check;

ALTER TABLE public.exchanges
  ADD CONSTRAINT exchanges_status_check
  CHECK (
    status IN (
      'Pending',
      'Approved for Pickup',
      'Completed',
      'Return Requested',
      'Returned',
      'Declined',
      'Accepted',
      'Exchanged',
      'Cancelled'
    )
  );

CREATE INDEX IF NOT EXISTS idx_exchanges_status ON public.exchanges(status);
CREATE INDEX IF NOT EXISTS idx_exchanges_created_at ON public.exchanges(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exchanges_requester_email ON public.exchanges(LOWER(BTRIM(requester_email)));
CREATE INDEX IF NOT EXISTS idx_exchanges_owner_email ON public.exchanges(LOWER(BTRIM(owner_email)));

-- Replace RLS policies on public.exchanges to support SELECT, INSERT, UPDATE
ALTER TABLE public.exchanges ENABLE ROW LEVEL SECURITY;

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
        LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
        OR LOWER(BTRIM(owner_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      )
    )
  );

CREATE POLICY "Eligible students request exchanges"
  ON public.exchanges FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
    )
  );

CREATE POLICY "Participants and admins update exchanges"
  ON public.exchanges FOR UPDATE
  TO authenticated
  USING (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND (
        LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
        OR LOWER(BTRIM(owner_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      )
    )
  )
  WITH CHECK (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND (
        LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
        OR LOWER(BTRIM(owner_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      )
    )
  );

-- 2. Persistent Campus & Admin Notifications table
CREATE TABLE IF NOT EXISTS public.campus_notifications (
  id text PRIMARY KEY,
  target_email text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'exchange' CHECK (type IN ('approval', 'exchange', 'bounty', 'announcement', 'return')),
  related_request_id text,
  actor_name text,
  actor_email text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_campus_notifications_target_created
  ON public.campus_notifications(target_email, created_at DESC);

ALTER TABLE public.campus_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and recipients read notifications" ON public.campus_notifications;
DROP POLICY IF EXISTS "Students and admins send notifications" ON public.campus_notifications;
DROP POLICY IF EXISTS "Admins and recipients mark notifications read" ON public.campus_notifications;

CREATE POLICY "Admins and recipients read notifications"
  ON public.campus_notifications FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND (
        target_email = 'ALL'
        OR LOWER(BTRIM(target_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      )
    )
  );

CREATE POLICY "Students and admins send notifications"
  ON public.campus_notifications FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND LOWER(BTRIM(COALESCE(actor_email, ''))) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
    )
  );

CREATE POLICY "Admins and recipients mark notifications read"
  ON public.campus_notifications FOR UPDATE
  TO authenticated
  USING (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND LOWER(BTRIM(target_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
    )
  )
  WITH CHECK (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND LOWER(BTRIM(target_email)) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
    )
  );

-- 3. Enable Supabase Realtime for live Admin Portal updates
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.exchanges;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.campus_notifications;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.books;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
