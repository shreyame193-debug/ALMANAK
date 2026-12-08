const ADMIN_SESSION_KEY = 'almanak_librarian_session';

export interface AdminUser {
  id: string;
  name: string;
  role: string;
  institution: string;
  avatar: string;
}

const DEFAULT_ADMIN: AdminUser = {
  id: 'admin-head-librarian',
  name: 'Chief Librarian Sharma',
  role: 'Head of Campus Collections & Verification',
  institution: 'KSIT Central Library',
  avatar: 'LS',
};

export const adminAuth = {
  isAdminLoggedIn(): boolean {
    return localStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  },

  login(passcode: string): boolean {
    // Standard librarian passcode or demo access
    if (passcode.trim() === 'ksit-books-2026' || passcode.trim() === 'admin' || passcode.trim() === 'librarian') {
      localStorage.setItem(ADMIN_SESSION_KEY, 'true');
      return true;
    }
    return false;
  },

  loginDirectDemo(): void {
    localStorage.setItem(ADMIN_SESSION_KEY, 'true');
  },

  logout(): void {
    localStorage.removeItem(ADMIN_SESSION_KEY);
  },

  getAdmin(): AdminUser {
    return DEFAULT_ADMIN;
  },
};
