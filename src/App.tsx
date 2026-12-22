import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Compass,
  Eye,
  EyeOff,
  Home,
  Key,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AdminDashboardView } from '@/components/campus/AdminDashboardView';
import { AdminOriginalModal, BookDetailModal } from '@/components/campus/Modals';
import {
  DiscoverBooksView,
  MyBooksView,
  MyBorrowingsView,
  MyProfileView,
  MyRequestsView,
  NotificationsView,
  StudentHomeView,
} from '@/components/campus/StudentPortalViews';
import { authService, validatePasswordStrength } from '@/services/authService';
import { getSupabaseClient, supabaseService } from '@/services/supabaseService';
import {
  BookItem,
  CampusNotification,
  DbStudentAdminRecord,
  ExchangeRequest,
  StudentNavTab,
  UserSession,
} from '@/types/campus';

type AppView = 'welcome' | 'student-login' | 'admin-login' | StudentNavTab | 'admin';

export function App() {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [currentView, setCurrentView] = useState<AppView>('welcome');
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const [books, setBooks] = useState<BookItem[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>([]);
  const [notifications, setNotifications] = useState<CampusNotification[]>([]);
  const [dbStudents, setDbStudents] = useState<DbStudentAdminRecord[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [isBooksLoading, setIsBooksLoading] = useState(false);

  const [inspectBook, setInspectBook] = useState<BookItem | null>(null);
  const [adminInspectBook, setAdminInspectBook] = useState<BookItem | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isDarkTheme =
    currentView === 'discover' &&
    (selectedGenre === 'Anime' || selectedGenre === 'Mystery/Thriller');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 4000);
  };

  const syncAllData = async () => {
    if (!supabaseService.isConfigured()) return;
    setIsBooksLoading(true);
    try {
      await supabaseService.checkOverdueBorrowings();
      const [remoteBooks, remoteExchanges, remoteNotifs] = await Promise.all([
        supabaseService.fetchBooks(),
        supabaseService.fetchExchanges(),
        supabaseService.fetchNotifications(),
      ]);
      if (remoteBooks !== null) setBooks(remoteBooks);
      if (remoteExchanges !== null) setExchanges(remoteExchanges);
      if (remoteNotifs !== null) setNotifications(remoteNotifs);
    } finally {
      setIsBooksLoading(false);
    }
  };

  // Restore session & subscribe to Supabase Auth state changes
  useEffect(() => {
    let active = true;

    async function hydrate() {
      const sessionUser = await authService.resolveAuthenticatedSession();
      if (!active) return;

      if (sessionUser) {
        setCurrentUser(sessionUser);
        if (sessionUser.role === 'admin') {
          setCurrentView((prev) =>
            prev === 'welcome' || prev === 'admin-login' || prev === 'student-login'
              ? 'admin'
              : prev
          );
          const roster = await authService.adminListStudents();
          if (active && roster) setDbStudents(roster);
        } else {
          setCurrentView((prev) =>
            prev === 'welcome' || prev === 'student-login' || prev === 'admin-login'
              ? 'home'
              : prev
          );
        }
      }
      setIsAuthChecking(false);
    }

    hydrate();

    const client = getSupabaseClient();
    const sub = client?.auth.onAuthStateChange(async (event) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setCurrentView('student-login');
        return;
      }
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setBooks([]);
        setExchanges([]);
        setNotifications([]);
        setDbStudents([]);
        setCurrentView('welcome');
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        const sessionUser = await authService.resolveAuthenticatedSession();
        if (!active || !sessionUser) return;
        setCurrentUser(sessionUser);
        if (sessionUser.role === 'admin') {
          const roster = await authService.adminListStudents();
          if (active && roster) setDbStudents(roster);
        }
      }
    });

    return () => {
      active = false;
      sub?.data.subscription.unsubscribe();
    };
  }, []);

  // Role-based view protection
  useEffect(() => {
    if (isAuthChecking) return;
    const isPublic = ['welcome', 'student-login', 'admin-login'].includes(currentView);
    if (!currentUser && !isPublic) {
      setCurrentView('welcome');
    } else if (currentUser?.role === 'student' && currentView === 'admin') {
      setCurrentView('home');
    } else if (currentUser?.role === 'admin' && currentView !== 'admin') {
      setCurrentView('admin');
    }
  }, [currentUser, currentView, isAuthChecking]);

  // Live Supabase sync + Realtime subscriptions
  useEffect(() => {
    if (!currentUser) return;
    syncAllData();

    const client = getSupabaseClient();
    const channel = client
      ?.channel(`almanak-realtime-${currentUser.role}-${currentUser.email}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'books' }, () => {
        syncAllData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exchanges' }, () => {
        syncAllData();
      })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'campus_notifications' },
        (payload) => {
          syncAllData();
          const row = payload.new as any;
          const target = String(row?.target_email || '').toLowerCase();
          if (
            (currentUser.role === 'admin' && row?.target_email === 'ADMIN') ||
            (currentUser.role === 'student' &&
              (target === currentUser.email.toLowerCase() || row?.target_email === 'ALL'))
          ) {
            if (row?.title) showToast(row.title);
          }
        }
      )
      .subscribe();

    return () => {
      if (channel && client) client.removeChannel(channel);
    };
  }, [currentUser?.email, currentUser?.role]);

  const handleLogout = async () => {
    await authService.signOut();
    setCurrentUser(null);
    setCurrentView('welcome');
    setIsMobileMenuOpen(false);
    showToast('Signed out of ALMANAK');
  };

  const unreadNotificationCount = currentUser
    ? notifications.filter((n) => {
        if (n.read) return false;
        if (currentUser.role === 'admin') return n.targetEmail === 'ADMIN';
        return (
          n.targetEmail.toLowerCase() === currentUser.email.toLowerCase() ||
          n.targetEmail === 'ALL'
        );
      }).length
    : 0;

  const markVisibleNotificationsRead = async () => {
    if (!currentUser) return;
    const ids = notifications
      .filter((n) => {
        if (n.read) return false;
        if (currentUser.role === 'admin') return n.targetEmail === 'ADMIN';
        return (
          n.targetEmail.toLowerCase() === currentUser.email.toLowerCase() ||
          n.targetEmail === 'ALL'
        );
      })
      .map((n) => n.id);
    if (ids.length === 0) return;
    setNotifications((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    await supabaseService.markNotificationsRead(ids);
  };

  const handleOpenStudentNotification = async (n: CampusNotification) => {
    if (!n.read) {
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
      await supabaseService.markNotificationsRead([n.id]);
    }
    const lv = n.linkView;
    if (lv === 'my-borrowings' || n.type === 'handover') {
      setCurrentView('my-borrowings');
    } else if (lv === 'my-books' || n.type === 'approval') {
      setCurrentView('my-books');
    } else if (lv === 'discover') {
      setCurrentView('discover');
    } else {
      setCurrentView('my-requests');
    }
  };

  const studentNavItems: Array<{ id: StudentNavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'discover', label: 'Discover Books', icon: Compass },
    { id: 'my-books', label: 'My Books', icon: BookMarked },
    { id: 'my-requests', label: 'My Requests', icon: ClipboardList },
    { id: 'my-borrowings', label: 'My Borrowings', icon: BookOpen },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        isDarkTheme
          ? selectedGenre === 'Anime'
            ? 'bg-[#17121E] text-[#F5F2EC]'
            : 'bg-[#141417] text-[#F5F2EC]'
          : 'bg-[#FAF6ED] text-[#1E1410]'
      }`}
    >
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm bg-[#3E2723] text-[#F5F2EC] border border-[#C19A6B] px-4 py-3 rounded-2xl shadow-2xl text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#C19A6B] shrink-0" />
          <span className="break-words">{toastMessage}</span>
        </div>
      )}

      {/* Header (visible when signed in) */}
      {currentUser && (
        <header
          className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
            isDarkTheme
              ? 'bg-[#141417]/90 border-white/15 text-white'
              : 'bg-[#FAF6ED]/95 border-[#D8CEBC] text-[#1E1410]'
          }`}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setCurrentView(currentUser.role === 'admin' ? 'admin' : 'home');
              }}
              className="flex items-center gap-2.5 text-left min-w-0"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#3E2723] text-[#F5F2EC] flex items-center justify-center border border-[#8C6D53]/40 shrink-0">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#C19A6B]" />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-2xl font-serif font-extrabold tracking-wider truncate leading-none">
                  ALMANAK
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-75 truncate mt-0.5">
                  {currentUser.role === 'admin' ? 'Admin Supervision' : 'Campus Book Borrowing'}
                </div>
              </div>
            </button>

            {/* Desktop Student Navigation (7 essential items) */}
            {currentUser.role === 'student' ? (
              <nav className="hidden xl:flex items-center gap-1 p-1 rounded-full bg-[#EFE8DC] border border-[#C8BCAB] text-[#1E1410]">
                {studentNavItems.map((tab) => {
                  const Icon = tab.icon;
                  const active = currentView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCurrentView(tab.id)}
                      className={`px-3 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                        active ? 'bg-[#3E2723] text-[#F5F2EC] shadow-sm' : 'hover:bg-white/60'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-[#C19A6B]" />
                      <span>{tab.label}</span>
                      {tab.id === 'notifications' && unreadNotificationCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-amber-700 text-white text-[10px]">
                          {unreadNotificationCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            ) : (
              <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full bg-[#3E2723] text-[#F5F2EC] text-xs font-bold">
                <ShieldCheck className="w-4 h-4 text-[#C19A6B]" />
                <span>Admin Supervision Portal</span>
              </div>
            )}

            {/* Right Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {currentUser.role === 'student' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setCurrentView('notifications');
                  }}
                  className="xl:hidden relative p-2.5 rounded-xl bg-[#EFE8DC] text-[#3E2723] border border-[#8C6D53]/40 min-h-[40px] min-w-[40px] flex items-center justify-center"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-700 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="hidden xl:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/10 text-red-900 hover:bg-red-950/20 border border-red-900/25 text-xs font-bold min-h-[38px]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((p) => !p)}
                className="xl:hidden p-2.5 rounded-xl bg-[#EFE8DC] text-[#3E2723] border border-[#8C6D53]/40 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Toggle Menu"
              >
                {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Slide-Down Drawer */}
          {isMobileMenuOpen && (
            <div className="xl:hidden border-t border-[#8C6D53]/25 bg-[#FAF6ED] text-[#1E1410] px-4 py-3 space-y-2">
              {currentUser.role === 'student' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {studentNavItems.map((tab) => {
                    const Icon = tab.icon;
                    const active = currentView === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setCurrentView(tab.id);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border min-h-[44px] ${
                          active
                            ? 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                            : 'bg-white text-[#1E1410] border-[#8C6D53]/30'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#C19A6B] shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-[#8C6D53]/20">
                <span className="text-xs font-bold truncate pr-2">{currentUser.name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-2 rounded-xl bg-red-900 text-white text-xs font-bold flex items-center gap-1.5 min-h-[38px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
        {isAuthChecking && (
          <div className="py-24 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-[#8C6D53]" />
            <p className="text-xs font-bold uppercase tracking-widest text-[#3E2723]">
              Verifying Campus Session...
            </p>
          </div>
        )}

        {!isAuthChecking && currentView === 'welcome' && (
          <WelcomeView
            onSelectStudentLogin={() => setCurrentView('student-login')}
            onSelectAdminLogin={() => setCurrentView('admin-login')}
          />
        )}

        {!isAuthChecking && currentView === 'student-login' && (
          <StudentLoginView
            initialRecoveryMode={isPasswordRecovery}
            onClearRecovery={() => setIsPasswordRecovery(false)}
            onLoginSuccess={async (user) => {
              setCurrentUser(user);
              setCurrentView('home');
              showToast(`Welcome to ALMANAK, ${user.name}!`);
            }}
            onBack={() => {
              setIsPasswordRecovery(false);
              setCurrentView('welcome');
            }}
          />
        )}

        {!isAuthChecking && currentView === 'admin-login' && (
          <AdminLoginView
            onLoginSuccess={async (user) => {
              setCurrentUser(user);
              setCurrentView('admin');
              const roster = await authService.adminListStudents();
              if (roster) setDbStudents(roster);
              showToast(`Signed in as ${user.name}`);
            }}
            onBack={() => setCurrentView('welcome')}
          />
        )}

        {!isAuthChecking && currentUser?.role === 'student' && (
          <>
            {currentView === 'home' && (
              <StudentHomeView
                currentUser={currentUser}
                books={books}
                exchanges={exchanges}
                notifications={notifications}
                onNavigate={(tab) => setCurrentView(tab)}
                onInspectBook={(b) => setInspectBook(b)}
                onOpenNotification={handleOpenStudentNotification}
              />
            )}

            {currentView === 'discover' && (
              <DiscoverBooksView
                books={books}
                currentUser={currentUser}
                selectedGenre={selectedGenre}
                setSelectedGenre={setSelectedGenre}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                isLoading={isBooksLoading}
                onInspectBook={(b) => setInspectBook(b)}
              />
            )}

            {currentView === 'my-books' && (
              <MyBooksView
                currentUser={currentUser}
                books={books}
                onBookUploaded={async () => {
                  await syncAllData();
                  showToast('Book uploaded and sent to Admin for approval!');
                }}
                onUpdateMyBook={async (bookId, updates) => {
                  const res = await supabaseService.ownerUpdateBook(bookId, updates);
                  if (res.ok) {
                    await syncAllData();
                    showToast('Book listing updated.');
                  }
                  return { ok: res.ok, error: res.error };
                }}
                onRemoveMyBook={async (bookId) => {
                  const res = await supabaseService.ownerRemoveBook(bookId);
                  if (res.ok) {
                    await syncAllData();
                    showToast('Book removed from your listings.');
                  }
                  return { ok: res.ok, error: res.error };
                }}
              />
            )}

            {currentView === 'my-requests' && (
              <MyRequestsView
                currentUser={currentUser}
                exchanges={exchanges}
                onProcessRequest={async (params) => {
                  const res = await supabaseService.processBorrowRequest(params);
                  if (res.ok) {
                    await syncAllData();
                    showToast(
                      params.action === 'accept'
                        ? 'Request accepted & meetup details sent to borrower!'
                        : 'Request rejected. Next eligible requester can now be processed.'
                    );
                  }
                  return { ok: res.ok, error: res.error };
                }}
                onCancelRequest={async (requestId) => {
                  const res = await supabaseService.cancelBorrowRequest(requestId);
                  if (res.ok) {
                    await syncAllData();
                    showToast('Borrow request cancelled.');
                  }
                  return { ok: res.ok, error: res.error };
                }}
                onConfirmHandover={async (requestId) => {
                  const res = await supabaseService.confirmBookHandover(requestId);
                  if (res.ok) {
                    await syncAllData();
                    showToast('Physical handover confirmed! Borrowing is now Active.');
                  }
                  return { ok: res.ok, error: res.error };
                }}
                onConfirmReturn={async (requestId) => {
                  const res = await supabaseService.confirmBookReturn(requestId);
                  if (res.ok) {
                    await syncAllData();
                    showToast('Return confirmed! Book is Available again.');
                  }
                  return { ok: res.ok, error: res.error };
                }}
              />
            )}

            {currentView === 'my-borrowings' && (
              <MyBorrowingsView currentUser={currentUser} exchanges={exchanges} />
            )}

            {currentView === 'notifications' && (
              <NotificationsView
                currentUser={currentUser}
                notifications={notifications}
                onMarkAllRead={markVisibleNotificationsRead}
                onOpenNotification={handleOpenStudentNotification}
              />
            )}

            {currentView === 'profile' && (
              <MyProfileView
                currentUser={currentUser}
                books={books}
                exchanges={exchanges}
                onSignOut={handleLogout}
              />
            )}
          </>
        )}

        {!isAuthChecking && currentUser?.role === 'admin' && currentView === 'admin' && (
          <AdminDashboardView
            currentUser={currentUser}
            books={books}
            exchanges={exchanges}
            dbStudents={dbStudents}
            notifications={notifications}
            onRefresh={async () => {
              const [roster] = await Promise.all([authService.adminListStudents(), syncAllData()]);
              if (roster) setDbStudents(roster);
              showToast('Synced live records from Supabase.');
            }}
            onReviewBook={async (id, decision, notes) => {
              const res = await supabaseService.adminReviewBook(id, decision, notes);
              if (res.ok) {
                await syncAllData();
                showToast(`Book marked ${decision}.`);
              } else {
                showToast(res.error || 'Could not update listing.');
              }
            }}
            onDeleteBook={async (id) => {
              const ok = await supabaseService.deleteBook(id);
              if (ok) {
                await syncAllData();
                showToast('Book deleted from platform.');
              }
            }}
            onInspectBook={(b) => setAdminInspectBook(b)}
            onToggleStudentAccess={async (email, nextActive) => {
              const ok = await authService.adminSetStudentAccess(email, nextActive);
              if (ok) {
                const roster = await authService.adminListStudents();
                if (roster) setDbStudents(roster);
                showToast(`${email} access ${nextActive ? 'activated' : 'suspended'}.`);
              }
            }}
            onMarkAllNotificationsRead={markVisibleNotificationsRead}
            onCheckOverdueAlerts={async () => {
              const count = await supabaseService.checkOverdueBorrowings();
              await syncAllData();
              showToast(
                count > 0
                  ? `Generated overdue alerts for ${count} active loan(s).`
                  : 'Overdue check complete — no unnotified overdue loans.'
              );
            }}
          />
        )}
      </main>

      {/* Footer */}
      <footer
        className={`border-t py-6 px-4 text-center text-xs space-y-1 font-sans ${
          isDarkTheme ? 'bg-black/30 border-white/15' : 'bg-[#EFE8DC] border-[#C8BCAB]'
        }`}
      >
        <div className="font-serif font-extrabold tracking-widest">
          ALMANAK • STUDENT-TO-STUDENT BOOK BORROWING
        </div>
        <p className="opacity-75">
          Share books you own, borrow directly from peers, and return on schedule.
        </p>
      </footer>

      {/* Modals */}
      {inspectBook && currentUser && (
        <BookDetailModal
          book={inspectBook}
          currentUser={currentUser}
          exchanges={exchanges}
          onClose={() => setInspectBook(null)}
          onSubmitBorrowRequest={async (bookId, note) => {
            const res = await supabaseService.submitBorrowRequest(bookId, note);
            if (res.ok) {
              await syncAllData();
              showToast('Borrow request sent directly to the book owner!');
            }
            return { ok: res.ok, error: res.error };
          }}
        />
      )}

      {adminInspectBook && (
        <AdminOriginalModal
          book={adminInspectBook}
          onClose={() => setAdminInspectBook(null)}
          onDecision={async (id, decision, notes) => {
            const res = await supabaseService.adminReviewBook(id, decision, notes);
            if (res.ok) {
              await syncAllData();
              showToast(`Book marked ${decision}.`);
            } else {
              showToast(res.error || 'Could not update listing.');
            }
            setAdminInspectBook(null);
          }}
        />
      )}
    </div>
  );
}

/* =========================================================
   WELCOME VIEW
   ========================================================= */
function WelcomeView({
  onSelectStudentLogin,
  onSelectAdminLogin,
}: {
  onSelectStudentLogin: () => void;
  onSelectAdminLogin: () => void;
}) {
  return (
    <div className="max-w-4xl mx-auto py-8 sm:py-14 space-y-10 font-sans text-[#1E1410]">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#3E2723] text-[#F5F2EC] rounded-3xl mx-auto flex items-center justify-center shadow-xl border-2 border-[#8C6D53]">
          <BookOpen className="w-8 h-8 sm:w-10 sm:h-10 text-[#C19A6B]" />
        </div>
        <span className="inline-block px-4 py-1.5 bg-[#8C6D53]/20 text-[#2C1810] rounded-full text-xs font-bold uppercase tracking-[0.18em] border border-[#8C6D53]/40">
          Student-to-Student Campus Book Borrowing
        </span>
        <h1 className="text-[clamp(2.5rem,8vw,4.25rem)] font-serif font-extrabold tracking-tight leading-none">
          ALMANAK
        </h1>
        <p className="text-lg sm:text-xl font-serif font-bold text-[#2C1810] max-w-2xl mx-auto">
          Borrow books directly from fellow students on campus.
        </p>
        <p className="text-sm sm:text-base text-[#4A3B31] max-w-xl mx-auto">
          Upload books you own, discover peer listings approved for campus sharing, coordinate
          meetups directly with owners, and track return deadlines cleanly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl mx-auto">
        <button
          type="button"
          onClick={onSelectStudentLogin}
          className="text-center border-2 border-[#8C6D53]/50 hover:border-[#3E2723] bg-[#EFE8DC] p-6 sm:p-8 rounded-3xl transition-all space-y-3 shadow-lg group hover:-translate-y-0.5"
        >
          <div className="w-14 h-14 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center mx-auto shadow-md">
            <User className="w-7 h-7" />
          </div>
          <h3 className="text-2xl font-serif font-bold">Student Portal</h3>
          <p className="text-sm text-[#4A3B31]">
            Sign in with your registered campus account to upload books, request borrows from owners,
            arrange meetups, and manage active borrowings.
          </p>
          <div className="text-sm font-bold text-[#2C1810] flex items-center justify-center gap-1.5 pt-1">
            <span>Student Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={onSelectAdminLogin}
          className="text-center border-2 border-[#8C6D53]/50 hover:border-[#3E2723] bg-[#EFE8DC] p-6 sm:p-8 rounded-3xl transition-all space-y-3 shadow-lg group hover:-translate-y-0.5"
        >
          <div className="w-14 h-14 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center mx-auto shadow-md">
            <Shield className="w-7 h-7" />
          </div>
          <h3 className="text-2xl font-serif font-bold">Admin Portal</h3>
          <p className="text-sm text-[#4A3B31]">
            Approve student-uploaded book listings, supervise borrowing records, monitor overdue
            returns, and manage registered student access.
          </p>
          <div className="text-sm font-bold text-[#2C1810] flex items-center justify-center gap-1.5 pt-1">
            <span>Admin Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   STUDENT LOGIN VIEW (Registered Students Only — No Public Signup)
   ========================================================= */
function StudentLoginView({
  initialRecoveryMode,
  onClearRecovery,
  onLoginSuccess,
  onBack,
}: {
  initialRecoveryMode: boolean;
  onClearRecovery: () => void;
  onLoginSuccess: (user: UserSession) => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>(
    initialRecoveryMode ? 'reset' : 'login'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (initialRecoveryMode) {
      setMode('reset');
      setInfoMsg('Enter a strong new password for your registered student account.');
    }
  }, [initialRecoveryMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (mode === 'login') {
      setLoading(true);
      const res = await authService.signInStudent(email, password);
      setLoading(false);
      if (res.ok && res.data) {
        onLoginSuccess(res.data);
      } else {
        setErrorMsg(res.message || 'Unable to sign in.');
      }
      return;
    }

    if (mode === 'forgot') {
      setLoading(true);
      const res = await authService.sendPasswordReset(email);
      setLoading(false);
      setInfoMsg(res.message || 'If eligible, a password reset link has been sent.');
      return;
    }

    if (mode === 'reset') {
      const strengthErr = validatePasswordStrength(password);
      if (strengthErr) {
        setErrorMsg(strengthErr);
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setLoading(true);
      const res = await authService.updatePassword(password);
      setLoading(false);
      if (res.ok) {
        onClearRecovery();
        const sessionUser = await authService.resolveAuthenticatedSession();
        if (sessionUser) onLoginSuccess(sessionUser);
      } else {
        setErrorMsg(res.message || 'Could not update password.');
      }
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setDemoLoading(true);
    const res = await authService.signInDemoStudent();
    setDemoLoading(false);
    if (res.ok && res.data) {
      onLoginSuccess({
        ...res.data,
        department: res.data.department || 'Computer Science & Engineering',
      });
    } else {
      setErrorMsg(res.message || 'Demo login unavailable.');
    }
  };

  return (
    <div className="max-w-md mx-auto py-6 sm:py-12 font-sans text-[#1E1410]">
      <div className="border-2 border-[#8C6D53]/50 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5 bg-[#EFE8DC]">
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-bold text-[#2C1810] hover:underline"
        >
          ← Back to Portals
        </button>

        <div className="space-y-1.5">
          <div className="w-12 h-12 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center">
            <User className="w-6 h-6" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">
            {mode === 'login'
              ? 'Registered Student Sign In'
              : mode === 'forgot'
              ? 'Reset Password'
              : 'Set New Password'}
          </h2>
          <p className="text-sm text-[#4A3B31]">
            Access is restricted to existing registered campus student accounts.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-950/10 border border-red-900/30 text-sm text-red-950 font-semibold flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-red-800 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/10 border border-emerald-900/30 text-sm text-emerald-950 font-semibold">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider">
                Registered Student Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 opacity-60" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@campus.edu"
                  className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-10 pr-4 py-3 text-sm sm:text-base"
                />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider">
                {mode === 'reset' ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <Key className="absolute left-3.5 top-3.5 w-4 h-4 opacity-60" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-10 pr-10 py-3 text-sm sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3.5 top-3.5 opacity-60"
                  aria-label="Toggle password"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl px-4 py-3 text-sm sm:text-base"
              />
            </div>
          )}

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-xs sm:text-sm font-bold hover:underline"
              >
                Forgot password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || demoLoading}
            className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-60 text-[#F5F2EC] font-bold py-3.5 rounded-2xl text-sm uppercase tracking-wider flex items-center justify-center gap-2 min-h-[46px]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-[#C19A6B]" />}
            <span>
              {mode === 'login'
                ? loading
                  ? 'Signing In...'
                  : 'Sign In'
                : mode === 'forgot'
                ? 'Send Reset Link'
                : 'Save Password'}
            </span>
          </button>

          {mode !== 'login' && (
            <button
              type="button"
              onClick={() => {
                onClearRecovery();
                setMode('login');
              }}
              className="w-full text-sm font-bold hover:underline"
            >
              ← Back to Sign In
            </button>
          )}
        </form>

        {mode === 'login' && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#8C6D53]/30" />
              <span className="text-xs font-bold uppercase text-[#4A3B31]">or</span>
              <div className="h-px flex-1 bg-[#8C6D53]/30" />
            </div>
            <button
              type="button"
              disabled={loading || demoLoading}
              onClick={handleDemoLogin}
              className="w-full bg-white hover:bg-[#FAF6ED] disabled:opacity-60 text-[#2C1810] font-bold py-3.5 rounded-2xl text-sm uppercase tracking-wider border-2 border-[#8C6D53]/45 flex items-center justify-center gap-2 min-h-[46px]"
            >
              {demoLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#8C6D53]" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#8C6D53]" />
              )}
              <span>{demoLoading ? 'Signing In...' : 'Demo Student Login'}</span>
            </button>
            <p className="text-[11px] text-center text-[#4A3B31]">
              Uses the registered demo student account (Alex Chen • 1KS23CS014). Unknown email
              self-registration is disabled.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   ADMIN LOGIN VIEW
   ========================================================= */
function AdminLoginView({
  onLoginSuccess,
  onBack,
}: {
  onLoginSuccess: (user: UserSession) => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (mode === 'login') {
      setLoading(true);
      const res = await authService.signInAdmin(email, password);
      setLoading(false);
      if (res.ok && res.data) {
        onLoginSuccess(res.data);
      } else {
        setError(res.message || 'Access denied.');
      }
      return;
    }

    setLoading(true);
    const res = await authService.sendPasswordReset(email);
    setLoading(false);
    setInfoMsg(res.message || 'If eligible, a password reset link has been sent.');
  };

  return (
    <div className="max-w-md mx-auto py-6 sm:py-12 font-sans text-[#1E1410]">
      <div className="border-2 border-[#8C6D53]/50 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5 bg-[#EFE8DC]">
        <button
          type="button"
          onClick={onBack}
          className="text-sm font-bold text-[#2C1810] hover:underline"
        >
          ← Back to Portals
        </button>

        <div className="space-y-1.5">
          <div className="w-12 h-12 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">
            {mode === 'login' ? 'Admin Portal Sign In' : 'Admin Password Reset'}
          </h2>
          <p className="text-sm text-[#4A3B31]">
            Restricted strictly to authorized ALMANAK platform administrators.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-2xl bg-red-950/15 border border-red-900/30 text-sm text-red-900 font-bold">
              {error}
            </div>
          )}
          {infoMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-950/10 border border-emerald-900/30 text-sm text-emerald-950 font-semibold">
              {infoMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider">
              Authorized Admin Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 opacity-60" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gmail.com"
                className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-10 pr-4 py-3 text-sm sm:text-base"
              />
            </div>
          </div>

          {mode === 'login' && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider">
                Password
              </label>
              <div className="relative">
                <Key className="absolute left-3.5 top-3.5 w-4 h-4 opacity-60" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-10 pr-10 py-3 text-sm sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3.5 top-3.5 opacity-60"
                  aria-label="Toggle password"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-xs sm:text-sm font-bold hover:underline"
              >
                Forgot password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-60 text-[#F5F2EC] font-bold py-3.5 rounded-2xl text-sm uppercase tracking-wider flex items-center justify-center gap-2 min-h-[46px]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-[#C19A6B]" />}
            <span>{mode === 'login' ? 'Enter Admin Portal' : 'Send Reset Link'}</span>
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-sm font-bold hover:underline"
            >
              ← Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

export default App;
