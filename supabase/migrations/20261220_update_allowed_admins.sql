-- ============================================================================
-- ALMANAK: Update Allowed Administrator Emails
-- Authorized Admins ONLY:
--   1. shreyame193@gmail.com
--   2. sourabhbayari7002@gmail.com
-- ============================================================================

-- 1. Drop old constraint first so unauthorized rows can be replaced cleanly
ALTER TABLE public.app_admins
  DROP CONSTRAINT IF EXISTS chk_allowed_admin_emails;

-- 2. Remove any rows not in the strict 2-admin allowlist
DELETE FROM public.app_admins
WHERE LOWER(BTRIM(email)) NOT IN (
  'shreyame193@gmail.com',
  'sourabhbayari7002@gmail.com'
);

-- 3. Re-add strict CHECK constraint
ALTER TABLE public.app_admins
  ADD CONSTRAINT chk_allowed_admin_emails
  CHECK (
    LOWER(BTRIM(email)) IN (
      'shreyame193@gmail.com',
      'sourabhbayari7002@gmail.com'
    )
  );

-- 4. Seed/update the two authorized administrators
INSERT INTO public.app_admins (email, full_name, role, is_active)
VALUES
  ('shreyame193@gmail.com', 'Shreya (Campus Admin)', 'admin', true),
  ('sourabhbayari7002@gmail.com', 'Sourabh Bayari (Campus Admin)', 'admin', true)
ON CONFLICT (email) DO UPDATE SET
  is_active = true,
  role = 'admin';

-- 5. Link existing verified auth.users if either admin already exists in Supabase Auth
UPDATE public.app_admins a
SET auth_user_id = u.id
FROM auth.users u
WHERE LOWER(BTRIM(u.email)) = LOWER(BTRIM(a.email))
  AND u.email_confirmed_at IS NOT NULL
  AND a.auth_user_id IS NULL;

-- 6. Update is_admin_user() and get_my_admin_profile() with the exact allowlist
CREATE OR REPLACE FUNCTION public.is_admin_user(p_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.app_admins a
    JOIN auth.users u ON u.id = p_uid
    WHERE p_uid IS NOT NULL
      AND u.email_confirmed_at IS NOT NULL
      AND LOWER(BTRIM(u.email)) IN (
        'shreyame193@gmail.com',
        'sourabhbayari7002@gmail.com'
      )
      AND LOWER(BTRIM(a.email)) = LOWER(BTRIM(u.email))
      AND a.is_active = true
      AND (a.auth_user_id IS NULL OR a.auth_user_id = p_uid)
  );
$$;

CREATE OR REPLACE FUNCTION public.get_my_admin_profile()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user auth.users%ROWTYPE;
  v_email text;
  v_admin public.app_admins%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_user FROM auth.users WHERE id = v_uid;
  IF NOT FOUND OR v_user.email_confirmed_at IS NULL THEN
    RETURN NULL;
  END IF;

  v_email := LOWER(BTRIM(COALESCE(v_user.email, '')));

  IF v_email NOT IN ('shreyame193@gmail.com', 'sourabhbayari7002@gmail.com') THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_admin
  FROM public.app_admins a
  WHERE LOWER(BTRIM(a.email)) = v_email
    AND a.is_active = true
    AND (a.auth_user_id IS NULL OR a.auth_user_id = v_uid)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  UPDATE public.app_admins
  SET auth_user_id = v_uid
  WHERE id = v_admin.id AND auth_user_id IS NULL;

  RETURN jsonb_build_object(
    'auth_user_id', v_uid,
    'email', v_admin.email,
    'full_name', v_admin.full_name,
    'role', v_admin.role
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_admin_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_admin_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_user(uuid) TO authenticated;
