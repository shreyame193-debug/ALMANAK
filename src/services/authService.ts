import { getSupabaseClient } from '@/services/supabaseService';
import { DbStudentAdminRecord, UserSession } from '@/types/campus';

export const ALLOWED_ADMIN_EMAILS = [
  'shreyame193@gmail.com',
  'sourabh.bayari7002@gmail.com',
] as const;

export function isAllowedAdminEmail(rawEmail: string): boolean {
  const email = normalizeEmail(rawEmail);
  return (ALLOWED_ADMIN_EMAILS as readonly string[]).includes(email);
}

const GENERIC_AUTH_ERROR =
  'Invalid credentials or ineligible email address. Only verified, active campus members may access ALMANAK.';

const GENERIC_ADMIN_ERROR =
  'Access denied. Only authorized administrators may access the Admin Portal.';

function logAuthDiagnostic(
  action: string,
  err: { message?: string; code?: string; status?: number } | null | undefined
): void {
  if (!import.meta.env.DEV || !err) return;
  console.error(`[ALMANAK Auth Diagnostic] ${action}`, {
    status: err.status ?? null,
    code: err.code ?? null,
    message: err.message ?? 'Unknown error',
  });
}

const GENERIC_SIGNUP_ERROR =
  'Unable to create an account with this email address. Please ensure you use your active registered campus email, or contact the library administrator.';

export interface AuthActionResult<T = void> {
  ok: boolean;
  message?: string;
  needsEmailVerification?: boolean;
  data?: T;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character (e.g. !@#$%).';
  }
  return null;
}

function buildStudentSession(profile: Record<string, any>, fallbackEmail: string): UserSession {
  const fullName = String(profile.full_name || fallbackEmail.split('@')[0]).trim();
  const usn = String(profile.usn || '').trim();
  const dept = String(profile.department || '').trim();
  const sem = String(profile.semester || '').trim();
  const arrears = profile.arrears !== undefined && profile.arrears !== null ? String(profile.arrears) : '0';

  return {
    authUserId: String(profile.auth_user_id || ''),
    name: usn ? `${fullName} (${usn})` : fullName,
    email: normalizeEmail(String(profile.email || fallbackEmail)),
    role: 'student',
    studentId: usn || undefined,
    department: dept || undefined,
    semester: sem || undefined,
    arrears,
    verified: Boolean(profile.is_verified),
  };
}

export const authService = {
  isReady(): boolean {
    return getSupabaseClient() !== null;
  },

  async signUpStudent(rawEmail: string, password: string): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        message: 'Authentication service is not configured. Check your Supabase environment settings.',
      };
    }

    const email = normalizeEmail(rawEmail);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email) || isAllowedAdminEmail(email)) {
      return { ok: false, message: GENERIC_SIGNUP_ERROR };
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return { ok: false, message: strengthError };
    }

    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        logAuthDiagnostic('signUpStudent', error as any);
        const errStatus = (error as any).status;
        const errCode = (error as any).code;
        if (errStatus === 429 || errCode === 'over_email_send_rate_limit') {
          return {
            ok: false,
            message:
              'Too many verification emails sent right now (email rate limit exceeded). Configure Custom SMTP in Supabase or try again shortly.',
          };
        }
        return { ok: false, message: GENERIC_SIGNUP_ERROR };
      }

      // Supabase returns empty identities if user already exists (anti-enumeration)
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        logAuthDiagnostic('signUpStudent:duplicate_or_masked', {
          status: 400,
          code: 'user_already_exists_or_masked',
          message: 'Signup returned empty identities array.',
        });
        return { ok: false, message: GENERIC_SIGNUP_ERROR };
      }

      // Ensure no unverified session remains active before email confirmation
      if (data.session && !data.user?.email_confirmed_at) {
        await client.auth.signOut();
      }

      return {
        ok: true,
        needsEmailVerification: true,
        message:
          'Account created! Please check your registered email inbox and click the verification link before signing in.',
      };
    } catch {
      return { ok: false, message: GENERIC_SIGNUP_ERROR };
    }
  },

  async signInStudent(rawEmail: string, password: string): Promise<AuthActionResult<UserSession>> {
    const client = getSupabaseClient();
    if (!client) {
      return {
        ok: false,
        message: 'Authentication service is not configured.',
      };
    }

    const email = normalizeEmail(rawEmail);
    if (!email || !password) {
      return { ok: false, message: 'Please enter your email address and password.' };
    }

    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        logAuthDiagnostic('signInStudent', error as any);
        return { ok: false, message: GENERIC_AUTH_ERROR };
      }

      if (!data.user.email_confirmed_at) {
        logAuthDiagnostic('signInStudent:unconfirmed_email', {
          status: 403,
          code: 'email_not_confirmed',
          message: 'User email_confirmed_at is null.',
        });
        await client.auth.signOut();
        return {
          ok: false,
          needsEmailVerification: true,
          message: 'Please verify your email address before signing in. Check your inbox or spam folder.',
        };
      }

      const { data: profile, error: rpcError } = await client.rpc(
        'get_my_authorized_student_profile'
      );

      if (rpcError || !profile) {
        logAuthDiagnostic(
          'signInStudent:rpc_get_my_authorized_student_profile',
          rpcError || { status: 403, code: 'ineligible_or_missing', message: 'Profile RPC returned null.' }
        );
        await client.auth.signOut();
        return { ok: false, message: GENERIC_AUTH_ERROR };
      }

      return {
        ok: true,
        data: buildStudentSession(profile as Record<string, any>, email),
      };
    } catch {
      return { ok: false, message: GENERIC_AUTH_ERROR };
    }
  },

  async signInAdmin(rawEmail: string, password: string): Promise<AuthActionResult<UserSession>> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: 'Authentication service is not configured.' };
    }

    const email = normalizeEmail(rawEmail);
    if (!email || !password) {
      return { ok: false, message: 'Please enter administrator email and password.' };
    }

    if (!isAllowedAdminEmail(email)) {
      return { ok: false, message: GENERIC_ADMIN_ERROR };
    }

    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        logAuthDiagnostic('signInAdmin', error as any);
        return { ok: false, message: GENERIC_ADMIN_ERROR };
      }

      if (!data.user.email_confirmed_at) {
        logAuthDiagnostic('signInAdmin:unconfirmed_email', {
          status: 403,
          code: 'email_not_confirmed',
          message: 'Admin email_confirmed_at is null.',
        });
        await client.auth.signOut();
        return {
          ok: false,
          needsEmailVerification: true,
          message: 'Administrator email is not verified yet. Please check your inbox.',
        };
      }

      const { data: adminProfile, error: adminErr } = await client.rpc('get_my_admin_profile');
      if (adminErr || !adminProfile) {
        logAuthDiagnostic(
          'signInAdmin:rpc_get_my_admin_profile',
          adminErr || { status: 403, code: 'not_in_app_admins', message: 'Admin RPC returned null.' }
        );
        await client.auth.signOut();
        return { ok: false, message: GENERIC_ADMIN_ERROR };
      }

      const ap = adminProfile as Record<string, any>;
      const verifiedEmail = normalizeEmail(String(ap.email || email));
      if (!isAllowedAdminEmail(verifiedEmail)) {
        await client.auth.signOut();
        return { ok: false, message: GENERIC_ADMIN_ERROR };
      }

      return {
        ok: true,
        data: {
          authUserId: String(ap.auth_user_id || data.user.id),
          name: String(ap.full_name || 'Campus Admin'),
          email: verifiedEmail,
          role: 'admin',
          verified: true,
        },
      };
    } catch {
      return { ok: false, message: GENERIC_ADMIN_ERROR };
    }
  },

  async activateAdminAccount(rawEmail: string, password: string): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: 'Authentication service is not configured.' };
    }

    const email = normalizeEmail(rawEmail);
    if (!isAllowedAdminEmail(email)) {
      return { ok: false, message: GENERIC_ADMIN_ERROR };
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return { ok: false, message: strengthError };
    }

    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });

      if (error) {
        return { ok: false, message: GENERIC_ADMIN_ERROR };
      }

      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return { ok: false, message: 'Admin account already exists. Please sign in or reset password.' };
      }

      if (data.session && !data.user?.email_confirmed_at) {
        await client.auth.signOut();
      }

      return {
        ok: true,
        needsEmailVerification: true,
        message: 'Verification email sent to your authorized admin inbox. Verify it before signing in.',
      };
    } catch {
      return { ok: false, message: GENERIC_ADMIN_ERROR };
    }
  },

  async resolveAuthenticatedSession(): Promise<UserSession | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    try {
      const { data } = await client.auth.getSession();
      const session = data.session;
      if (!session?.user || !session.user.email_confirmed_at) {
        return null;
      }

      // Check admin role first (strictly restricted to authorized admin emails)
      const sessionEmail = normalizeEmail(session.user.email || '');
      if (isAllowedAdminEmail(sessionEmail)) {
        const { data: adminProfile } = await client.rpc('get_my_admin_profile');
        if (adminProfile) {
          const ap = adminProfile as Record<string, any>;
          const verifiedEmail = normalizeEmail(String(ap.email || sessionEmail));
          if (isAllowedAdminEmail(verifiedEmail)) {
            return {
              authUserId: String(ap.auth_user_id || session.user.id),
              name: String(ap.full_name || 'Campus Admin'),
              email: verifiedEmail,
              role: 'admin',
              verified: true,
            };
          }
        }
      }

      // Check active eligible student profile
      const { data: studentProfile } = await client.rpc('get_my_authorized_student_profile');
      if (studentProfile) {
        return buildStudentSession(
          studentProfile as Record<string, any>,
          session.user.email || ''
        );
      }

      // Authenticated user is neither active admin nor eligible active student -> force sign out
      await client.auth.signOut();
      return null;
    } catch {
      return null;
    }
  },

  async sendPasswordReset(rawEmail: string): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: 'Authentication service is not configured.' };
    }

    const email = normalizeEmail(rawEmail);
    if (!email) {
      return { ok: false, message: 'Please enter your campus email address.' };
    }

    try {
      await client.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
    } catch {
      // Intentionally swallow to prevent email enumeration
    }

    return {
      ok: true,
      message:
        'If an eligible verified account exists for this email address, a password reset link has been sent.',
    };
  },

  async updatePassword(newPassword: string): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: 'Authentication service is not configured.' };
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return { ok: false, message: strengthError };
    }

    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      return {
        ok: false,
        message: 'Unable to update password. Please request a fresh password reset link.',
      };
    }

    return {
      ok: true,
      message: 'Your password has been updated! You may now continue with your verified session.',
    };
  },

  async resendVerificationEmail(rawEmail: string): Promise<AuthActionResult> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: 'Authentication service is not configured.' };
    }

    const email = normalizeEmail(rawEmail);
    try {
      await client.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: window.location.origin },
      });
    } catch {
      // keep generic response
    }

    return {
      ok: true,
      message:
        'If this account is pending verification, a fresh verification email has been dispatched.',
    };
  },

  async signOut(): Promise<void> {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut().catch(() => {});
    }
  },

  async adminListStudents(): Promise<DbStudentAdminRecord[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    try {
      const { data, error } = await client.rpc('admin_list_students');
      if (error || !Array.isArray(data)) return null;
      return data as DbStudentAdminRecord[];
    } catch {
      return null;
    }
  },

  async adminSetStudentAccess(email: string, active: boolean): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;

    try {
      const { error } = await client.rpc('admin_set_student_access', {
        p_email: normalizeEmail(email),
        p_active: active,
      });
      return !error;
    } catch {
      return false;
    }
  },
};
