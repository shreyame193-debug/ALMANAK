-- ============================================================================
-- ALMANAK: Provision Verified Demo Student Account (Full Platform Access)
-- Gives the 1-click Demo Student login (`alex.chen@campus.edu`) a real
-- authenticated Supabase user, eligible student whitelist entry, and profile
-- so they can borrow, swap, receive handover PINs, return books, and list books.
-- ============================================================================

DO $$
DECLARE
  v_demo_email text := 'alex.chen@campus.edu';
  v_demo_pass  text := 'Demo@1234';
  v_inst       uuid := '00000000-0000-0000-0000-000000000000';
  v_uid        uuid;
  v_next_src   integer;
  v_next_ser   integer;
BEGIN
  SELECT id INTO v_inst FROM auth.instances LIMIT 1;
  v_inst := COALESCE(v_inst, '00000000-0000-0000-0000-000000000000');

  -- 1. Ensure demo auth user exists and is email-confirmed
  SELECT id INTO v_uid
  FROM auth.users
  WHERE LOWER(BTRIM(email)) = v_demo_email
  LIMIT 1;

  IF v_uid IS NULL THEN
    v_uid := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token,
      created_at,
      updated_at
    ) VALUES (
      v_inst,
      v_uid,
      'authenticated',
      'authenticated',
      v_demo_email,
      extensions.crypt(v_demo_pass, extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Alex Chen","is_demo_student":true}'::jsonb,
      '',
      '',
      '',
      '',
      now(),
      now()
    );
  ELSE
    UPDATE auth.users
    SET encrypted_password = extensions.crypt(v_demo_pass, extensions.gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, now()),
        updated_at = now()
    WHERE id = v_uid;
  END IF;

  -- 2. Ensure email identity exists for GoTrue password sign-in
  IF NOT EXISTS (
    SELECT 1 FROM auth.identities
    WHERE user_id = v_uid AND provider = 'email'
  ) THEN
    INSERT INTO auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    ) VALUES (
      gen_random_uuid(),
      v_uid,
      jsonb_build_object(
        'sub', v_uid::text,
        'email', v_demo_email,
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      v_uid::text,
      now(),
      now(),
      now()
    );
  END IF;

  -- 3. Ensure active eligible record exists in public.students
  IF EXISTS (
    SELECT 1 FROM public.students
    WHERE LOWER(BTRIM(email)) = v_demo_email
  ) THEN
    UPDATE public.students
    SET student_name = 'Alex Chen',
        usn = '1KS23CS014',
        residence_status = 'Day Scholar',
        total_arrears = 0,
        is_account_active = true,
        auth_user_id = v_uid,
        account_linked_at = COALESCE(account_linked_at, now()),
        last_verified_at = now()
    WHERE LOWER(BTRIM(email)) = v_demo_email;
  ELSE
    SELECT COALESCE(MAX(source_row), 0) + 1, COALESCE(MAX(serial_no), 0) + 1
    INTO v_next_src, v_next_ser
    FROM public.students;

    INSERT INTO public.students (
      source_row,
      serial_no,
      usn,
      student_name,
      residence_status,
      total_arrears,
      email,
      is_account_active,
      auth_user_id,
      account_linked_at,
      last_verified_at
    ) VALUES (
      v_next_src,
      v_next_ser,
      '1KS23CS014',
      'Alex Chen',
      'Day Scholar',
      0,
      v_demo_email,
      true,
      v_uid,
      now(),
      now()
    );
  END IF;

  -- 4. Ensure matching profile row exists for books_user_id_fkey & UI metadata
  IF to_regclass('public.profiles') IS NOT NULL THEN
    INSERT INTO public.profiles (
      id,
      auth_id,
      email,
      full_name,
      student_id,
      department,
      year_of_study,
      role,
      is_verified,
      updated_at
    ) VALUES (
      v_uid,
      v_uid,
      v_demo_email,
      'Alex Chen',
      '1KS23CS014',
      'Computer Science & Engineering',
      3,
      'student',
      true,
      now()
    )
    ON CONFLICT (email) DO UPDATE SET
      auth_id = EXCLUDED.auth_id,
      full_name = EXCLUDED.full_name,
      student_id = EXCLUDED.student_id,
      department = EXCLUDED.department,
      year_of_study = EXCLUDED.year_of_study,
      role = 'student',
      is_verified = true,
      updated_at = now();
  END IF;
END $$;
