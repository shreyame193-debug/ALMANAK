-- ============================================================================
-- ALMANAK: Email-Whitelisted Student Authentication, Auth Hook & Strict RLS
-- Preserves existing public.students records imported from Excel.
-- ============================================================================

-- 1. Safely extend public.students without altering/deleting imported rows
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_account_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS account_linked_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS last_verified_at timestamp with time zone;

CREATE INDEX IF NOT EXISTS idx_students_auth_user_id ON public.students(auth_user_id);

-- 2. Separate Administrator / Faculty Registry (keeps admin auth independent of student whitelist)
CREATE TABLE IF NOT EXISTS public.app_admins (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL DEFAULT 'Campus Librarian',
  role text NOT NULL DEFAULT 'librarian' CHECK (role IN ('admin', 'librarian', 'faculty')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.app_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.app_admins FROM anon;
REVOKE ALL ON TABLE public.app_admins FROM authenticated;

-- 3. Schema-adaptive extractor for public.students rows (handles Excel-imported column variants)
CREATE OR REPLACE FUNCTION public._extract_student_fields(row_json jsonb)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_email text;
  v_usn text;
  v_name text;
  v_dept text;
  v_sem text;
  v_arrears text;
  v_parent_name text;
  v_parent_phone text;
  v_dropout_flag text;
  v_status_text text;
  v_is_dropout boolean := false;
  v_has_valid_email boolean := false;
BEGIN
  v_email := LOWER(BTRIM(COALESCE(
    row_json->>'email',
    row_json->>'email_id',
    row_json->>'email_address',
    row_json->>'student_email',
    row_json->>'college_email',
    row_json->>'mail_id',
    row_json->>'Email',
    row_json->>'Email ID',
    row_json->>'EMAIL',
    ''
  )));

  -- Fallback: inspect any non-parent email-like column from Excel import
  IF v_email = '' THEN
    SELECT COALESCE(LOWER(BTRIM(kv.val)), '')
    INTO v_email
    FROM jsonb_each_text(row_json) AS kv(k, val)
    WHERE LOWER(kv.k) ~ '(e_?mail|mail_?id)'
      AND LOWER(kv.k) !~ '(parent|father|mother|guardian)'
      AND BTRIM(kv.val) ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$'
    LIMIT 1;
    v_email := COALESCE(v_email, '');
  END IF;

  v_has_valid_email := v_email <> '' AND v_email ~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$';

  v_usn := NULLIF(BTRIM(COALESCE(
    row_json->>'usn',
    row_json->>'USN',
    row_json->>'student_id',
    row_json->>'roll_no',
    row_json->>'reg_no',
    ''
  )), '');

  v_name := NULLIF(BTRIM(COALESCE(
    row_json->>'full_name',
    row_json->>'name',
    row_json->>'student_name',
    row_json->>'Student Name',
    row_json->>'Name',
    ''
  )), '');

  v_dept := NULLIF(BTRIM(COALESCE(
    row_json->>'department',
    row_json->>'branch',
    row_json->>'dept',
    row_json->>'Department',
    row_json->>'Branch',
    ''
  )), '');

  v_sem := NULLIF(BTRIM(COALESCE(
    row_json->>'semester',
    row_json->>'sem',
    row_json->>'year_of_study',
    row_json->>'year',
    row_json->>'Semester',
    ''
  )), '');

  v_arrears := NULLIF(BTRIM(COALESCE(
    row_json->>'arrears',
    row_json->>'backlogs',
    row_json->>'active_arrears',
    row_json->>'Arrears',
    ''
  )), '');

  v_parent_name := NULLIF(BTRIM(COALESCE(
    row_json->>'parent_name',
    row_json->>'father_name',
    row_json->>'guardian_name',
    row_json->>'Parent Name',
    ''
  )), '');

  v_parent_phone := NULLIF(BTRIM(COALESCE(
    row_json->>'parent_phone',
    row_json->>'parent_contact',
    row_json->>'parent_mobile',
    row_json->>'father_phone',
    row_json->>'father_mobile',
    row_json->>'guardian_phone',
    row_json->>'Parent Contact',
    row_json->>'Parent Phone',
    ''
  )), '');

  v_dropout_flag := LOWER(BTRIM(COALESCE(
    row_json->>'is_dropout',
    row_json->>'dropout',
    row_json->>'dropped_out',
    row_json->>'Dropout',
    ''
  )));

  v_status_text := LOWER(BTRIM(COALESCE(
    row_json->>'status',
    row_json->>'academic_status',
    row_json->>'student_status',
    row_json->>'Status',
    ''
  )));

  IF v_dropout_flag IN ('true', 't', '1', 'yes', 'y', 'dropout', 'dropped') THEN
    v_is_dropout := true;
  ELSIF v_status_text IN ('dropout', 'dropped', 'dropped out', 'discontinued', 'terminated', 'inactive', 'suspended', 'detained') THEN
    v_is_dropout := true;
  END IF;

  RETURN jsonb_build_object(
    'email', v_email,
    'has_valid_email', v_has_valid_email,
    'usn', COALESCE(v_usn, ''),
    'full_name', COALESCE(v_name, ''),
    'department', COALESCE(v_dept, ''),
    'semester', COALESCE(v_sem, ''),
    'arrears', COALESCE(v_arrears, '0'),
    'parent_name', COALESCE(v_parent_name, ''),
    'parent_phone', COALESCE(v_parent_phone, ''),
    'is_dropout', v_is_dropout
  );
END;
$$;

REVOKE ALL ON FUNCTION public._extract_student_fields(jsonb) FROM PUBLIC, anon, authenticated;

-- 4. BEFORE USER CREATED AUTH HOOK
-- Enforces whitelist on backend so direct Supabase API signup calls cannot bypass it.
CREATE OR REPLACE FUNCTION public.before_user_created_student_whitelist(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_raw_email text;
  v_email text;
  v_is_admin boolean := false;
  v_existing_auth boolean := false;
  v_eligible_count integer := 0;
  v_generic_error CONSTANT jsonb := jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Unable to register with this email address. Only active eligible campus members may create an account.'
    )
  );
BEGIN
  v_raw_email := COALESCE(event->'user'->>'email', '');
  v_email := LOWER(BTRIM(v_raw_email));

  -- Require valid non-empty email syntax
  IF v_email = '' OR v_email !~* '^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$' THEN
    RETURN v_generic_error;
  END IF;

  -- Prevent duplicate authentication accounts
  SELECT EXISTS (
    SELECT 1 FROM auth.users u
    WHERE LOWER(BTRIM(u.email)) = v_email
  ) INTO v_existing_auth;

  IF v_existing_auth THEN
    RETURN v_generic_error;
  END IF;

  -- Allow administrator/faculty accounts only if pre-registered in public.app_admins
  SELECT EXISTS (
    SELECT 1 FROM public.app_admins a
    WHERE LOWER(BTRIM(a.email)) = v_email
      AND a.is_active = true
      AND a.auth_user_id IS NULL
  ) INTO v_is_admin;

  IF v_is_admin THEN
    RETURN '{}'::jsonb;
  END IF;

  -- Check eligibility in public.students:
  -- 1. Case-insensitive trimmed email match
  -- 2. Valid non-empty email
  -- 3. Not marked as dropout
  -- 4. Account eligible/active and not already linked
  SELECT COUNT(*)
  INTO v_eligible_count
  FROM public.students s
  CROSS JOIN LATERAL (SELECT public._extract_student_fields(to_jsonb(s)) AS f) ext
  WHERE (ext.f->>'has_valid_email')::boolean = true
    AND (ext.f->>'email') = v_email
    AND (ext.f->>'is_dropout')::boolean = false
    AND COALESCE(s.is_account_active, true) = true
    AND s.auth_user_id IS NULL;

  IF v_eligible_count >= 1 THEN
    RETURN '{}'::jsonb;
  END IF;

  RETURN v_generic_error;
END;
$$;

-- Required grants for Supabase Auth Hooks (supabase_auth_admin ONLY)
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.before_user_created_student_whitelist(jsonb) TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public._extract_student_fields(jsonb) TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.before_user_created_student_whitelist(jsonb) FROM PUBLIC, anon, authenticated;

-- 5. Link Auth UUID to Student / Admin Record AFTER Email Verification
CREATE OR REPLACE FUNCTION public.sync_verified_user_to_student()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email text;
  v_admin_row public.app_admins%ROWTYPE;
  v_student_ctid tid;
  v_fields jsonb;
BEGIN
  -- Only link once email is verified
  IF NEW.email_confirmed_at IS NULL THEN
    RETURN NEW;
  END IF;

  v_email := LOWER(BTRIM(COALESCE(NEW.email, '')));
  IF v_email = '' THEN
    RETURN NEW;
  END IF;

  -- Check if this verified user is a registered admin/faculty member
  SELECT * INTO v_admin_row
  FROM public.app_admins a
  WHERE LOWER(BTRIM(a.email)) = v_email
    AND a.is_active = true
  LIMIT 1;

  IF FOUND THEN
    UPDATE public.app_admins
    SET auth_user_id = NEW.id
    WHERE id = v_admin_row.id
      AND (auth_user_id IS NULL OR auth_user_id = NEW.id);

    IF to_regclass('public.profiles') IS NOT NULL THEN
      INSERT INTO public.profiles (id, auth_id, email, full_name, role, is_verified, updated_at)
      VALUES (NEW.id, NEW.id, v_email, v_admin_row.full_name, v_admin_row.role, true, now())
      ON CONFLICT (email) DO UPDATE SET
        auth_id = NEW.id,
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role,
        is_verified = true,
        updated_at = now();
    END IF;

    RETURN NEW;
  END IF;

  -- Otherwise link eligible student record
  SELECT s.ctid, ext.f
  INTO v_student_ctid, v_fields
  FROM public.students s
  CROSS JOIN LATERAL (SELECT public._extract_student_fields(to_jsonb(s)) AS f) ext
  WHERE (ext.f->>'has_valid_email')::boolean = true
    AND (ext.f->>'email') = v_email
    AND (ext.f->>'is_dropout')::boolean = false
    AND COALESCE(s.is_account_active, true) = true
    AND (s.auth_user_id IS NULL OR s.auth_user_id = NEW.id)
  LIMIT 1;

  IF v_student_ctid IS NOT NULL THEN
    UPDATE public.students
    SET auth_user_id = NEW.id,
        account_linked_at = COALESCE(account_linked_at, now()),
        last_verified_at = now()
    WHERE ctid = v_student_ctid;

    IF to_regclass('public.profiles') IS NOT NULL THEN
      INSERT INTO public.profiles (
        id, auth_id, email, full_name, student_id, department, role, is_verified, updated_at
      )
      VALUES (
        NEW.id,
        NEW.id,
        v_email,
        COALESCE(NULLIF(v_fields->>'full_name', ''), split_part(v_email, '@', 1)),
        NULLIF(v_fields->>'usn', ''),
        NULLIF(v_fields->>'department', ''),
        'student',
        true,
        now()
      )
      ON CONFLICT (email) DO UPDATE SET
        auth_id = NEW.id,
        full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.profiles.full_name),
        student_id = COALESCE(EXCLUDED.student_id, public.profiles.student_id),
        department = COALESCE(EXCLUDED.department, public.profiles.department),
        is_verified = true,
        updated_at = now();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_verified_user_to_student ON auth.users;
CREATE TRIGGER trg_sync_verified_user_to_student
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_verified_user_to_student();

-- 6. Authorization Helper Functions (Enforced Even After Registration)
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
      AND LOWER(BTRIM(a.email)) = LOWER(BTRIM(u.email))
      AND a.is_active = true
      AND (a.auth_user_id IS NULL OR a.auth_user_id = p_uid)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_eligible_student(p_uid uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    JOIN auth.users u ON u.id = p_uid
    CROSS JOIN LATERAL (SELECT public._extract_student_fields(to_jsonb(s)) AS f) ext
    WHERE p_uid IS NOT NULL
      AND u.email_confirmed_at IS NOT NULL
      AND (ext.f->>'has_valid_email')::boolean = true
      AND (ext.f->>'email') = LOWER(BTRIM(u.email))
      AND (ext.f->>'is_dropout')::boolean = false
      AND COALESCE(s.is_account_active, true) = true
      AND (s.auth_user_id IS NULL OR s.auth_user_id = p_uid)
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_eligible_student(uuid) TO authenticated;

-- 7. Student Self-Profile RPC (Excludes Parent Contact Details & Protects Immutable Columns)
CREATE OR REPLACE FUNCTION public.get_my_authorized_student_profile()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user auth.users%ROWTYPE;
  v_email text;
  v_student_ctid tid;
  v_fields jsonb;
  v_active boolean;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_user FROM auth.users WHERE id = v_uid;
  IF NOT FOUND OR v_user.email_confirmed_at IS NULL THEN
    RETURN NULL;
  END IF;

  v_email := LOWER(BTRIM(COALESCE(v_user.email, '')));

  SELECT s.ctid, ext.f, COALESCE(s.is_account_active, true)
  INTO v_student_ctid, v_fields, v_active
  FROM public.students s
  CROSS JOIN LATERAL (SELECT public._extract_student_fields(to_jsonb(s)) AS f) ext
  WHERE (ext.f->>'has_valid_email')::boolean = true
    AND (ext.f->>'email') = v_email
    AND (s.auth_user_id IS NULL OR s.auth_user_id = v_uid)
  LIMIT 1;

  -- Enforce post-registration eligibility: block dropouts or deactivated accounts
  IF v_student_ctid IS NULL OR v_active = false OR (v_fields->>'is_dropout')::boolean = true THEN
    RETURN NULL;
  END IF;

  -- Ensure auth_user_id is linked once verified
  UPDATE public.students
  SET auth_user_id = v_uid,
      account_linked_at = COALESCE(account_linked_at, now()),
      last_verified_at = now()
  WHERE ctid = v_student_ctid
    AND auth_user_id IS NULL;

  -- Return ONLY safe authorized columns (NEVER parent contact columns)
  RETURN jsonb_build_object(
    'auth_user_id', v_uid,
    'email', v_fields->>'email',
    'full_name', v_fields->>'full_name',
    'usn', v_fields->>'usn',
    'department', v_fields->>'department',
    'semester', v_fields->>'semester',
    'arrears', v_fields->>'arrears',
    'is_account_active', v_active,
    'is_verified', true
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_authorized_student_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_authorized_student_profile() TO authenticated;

-- 8. Admin Profile & Student Management RPCs (Admin JWT only)
CREATE OR REPLACE FUNCTION public.get_my_admin_profile()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user auth.users%ROWTYPE;
  v_admin public.app_admins%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_user FROM auth.users WHERE id = v_uid;
  IF NOT FOUND OR v_user.email_confirmed_at IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_admin
  FROM public.app_admins a
  WHERE LOWER(BTRIM(a.email)) = LOWER(BTRIM(COALESCE(v_user.email, '')))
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

-- Admin-only student directory view (includes parent info & eligibility for authorized personnel only)
CREATE OR REPLACE FUNCTION public.admin_list_students()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin_user(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: administrator privileges required.';
  END IF;

  RETURN COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'ctid', s.ctid::text,
        'auth_user_id', s.auth_user_id,
        'email', ext.f->>'email',
        'has_valid_email', (ext.f->>'has_valid_email')::boolean,
        'full_name', ext.f->>'full_name',
        'usn', ext.f->>'usn',
        'department', ext.f->>'department',
        'semester', ext.f->>'semester',
        'arrears', ext.f->>'arrears',
        'is_dropout', (ext.f->>'is_dropout')::boolean,
        'is_account_active', COALESCE(s.is_account_active, true),
        'parent_name', ext.f->>'parent_name',
        'parent_phone', ext.f->>'parent_phone',
        'account_linked_at', s.account_linked_at
      )
      ORDER BY ext.f->>'full_name'
    )
    FROM public.students s
    CROSS JOIN LATERAL (SELECT public._extract_student_fields(to_jsonb(s)) AS f) ext
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_students() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_students() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_student_access(p_email text, p_active boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email text := LOWER(BTRIM(COALESCE(p_email, '')));
BEGIN
  IF NOT public.is_admin_user(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: administrator privileges required.';
  END IF;

  UPDATE public.students s
  SET is_account_active = p_active
  FROM (
    SELECT st.ctid AS row_ctid, public._extract_student_fields(to_jsonb(st)) AS f
    FROM public.students st
  ) ext
  WHERE s.ctid = ext.row_ctid
    AND (ext.f->>'email') = v_email;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_student_access(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_student_access(text, boolean) TO authenticated;

-- 9. Strict Row Level Security on public.students
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Block anon and direct student table SELECT/INSERT/UPDATE/DELETE completely.
-- Students read ONLY their own safe fields via get_my_authorized_student_profile().
-- Admins read/manage via admin_list_students() / admin_set_student_access().
REVOKE ALL ON TABLE public.students FROM anon;
REVOKE ALL ON TABLE public.students FROM authenticated;

DROP POLICY IF EXISTS "Admins can view students" ON public.students;
CREATE POLICY "Admins can view students"
  ON public.students FOR SELECT
  TO authenticated
  USING (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can update students" ON public.students;
CREATE POLICY "Admins can update students"
  ON public.students FOR UPDATE
  TO authenticated
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

-- 10. Harden RLS on profiles, books, exchanges, and salon_posts
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Authenticated users view own profile or admin"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth_id = auth.uid() OR id = auth.uid() OR public.is_admin_user(auth.uid()));

CREATE POLICY "Users update own safe bio only"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((auth_id = auth.uid() OR id = auth.uid()) AND public.is_active_eligible_student(auth.uid()))
  WITH CHECK ((auth_id = auth.uid() OR id = auth.uid()) AND public.is_active_eligible_student(auth.uid()));

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Approved books are viewable by public" ON public.books;
DROP POLICY IF EXISTS "Users can view their own pending books" ON public.books;
DROP POLICY IF EXISTS "Students can insert pending books" ON public.books;
DROP POLICY IF EXISTS "Admins can update books" ON public.books;

CREATE POLICY "Active students and admins read books"
  ON public.books FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user(auth.uid())
    OR (
      public.is_active_eligible_student(auth.uid())
      AND (status = 'Approved' OR user_id = auth.uid())
    )
  );

CREATE POLICY "Eligible active students submit pending books"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_eligible_student(auth.uid())
    AND status = 'Pending Review'
  );

CREATE POLICY "Only admins can approve or reject books"
  ON public.books FOR UPDATE
  TO authenticated
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));

ALTER TABLE public.exchanges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Exchanges are viewable by participants" ON public.exchanges;
DROP POLICY IF EXISTS "Anyone can create exchange requests" ON public.exchanges;

CREATE POLICY "Eligible participants and admins read exchanges"
  ON public.exchanges FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user(auth.uid())
    OR (
      public.is_active_eligible_student(auth.uid())
      AND (
        LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE(auth.jwt()->>'email', '')))
        OR LOWER(BTRIM(owner_email)) = LOWER(BTRIM(COALESCE(auth.jwt()->>'email', '')))
      )
    )
  );

CREATE POLICY "Eligible students request exchanges"
  ON public.exchanges FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_eligible_student(auth.uid())
    AND LOWER(BTRIM(requester_email)) = LOWER(BTRIM(COALESCE(auth.jwt()->>'email', '')))
  );

ALTER TABLE public.salon_posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Salon posts are viewable by everyone" ON public.salon_posts;
DROP POLICY IF EXISTS "Students can post to salon" ON public.salon_posts;

CREATE POLICY "Eligible users view salon"
  ON public.salon_posts FOR SELECT
  TO authenticated
  USING (public.is_active_eligible_student(auth.uid()) OR public.is_admin_user(auth.uid()));

CREATE POLICY "Eligible users post to salon"
  ON public.salon_posts FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_eligible_student(auth.uid()) OR public.is_admin_user(auth.uid()));
