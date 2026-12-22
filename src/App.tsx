import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookCopy,
  BookMarked,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronRight,
  Compass,
  Cpu,
  Eye,
  EyeOff,
  Flame,
  Globe,
  GraduationCap,
  Grid,
  Heart,
  Key,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  PlusCircle,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
  User,
  UserPlus,
} from 'lucide-react';
import { AdminDashboardView } from '@/components/campus/AdminDashboardView';
import {
  AdminOriginalModal,
  BookConciergeModal,
  BookDetailModal,
} from '@/components/campus/Modals';
import {
  CAMPUS_PICKUP_ZONES,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BOOKS,
  INITIAL_BOUNTIES,
  INITIAL_EXCHANGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SALON_POSTS,
  INITIAL_SCHOLARS,
} from '@/data/campusSeed';
import { authService, validatePasswordStrength } from '@/services/authService';
import { RealBookLookupResult, searchPublishedBooks } from '@/services/bookMetadataService';
import { getSupabaseClient, supabaseService } from '@/services/supabaseService';
import {
  BookBounty,
  BookItem,
  CampusAnnouncement,
  CampusNotification,
  DbStudentAdminRecord,
  ExchangeRequest,
  LendingMode,
  SalonPost,
  ScholarProfile,
  UserSession,
} from '@/types/campus';

export type { BookItem };

const GENRES = [
  { id: 'All', label: 'All Genres', icon: Globe },
  { id: 'Mystery/Thriller', label: 'Mystery / Thriller', icon: Flame },
  { id: 'Anime', label: 'Anime', icon: Tv },
  { id: 'Manga', label: 'Manga', icon: BookCopy },
  { id: 'Academic', label: 'Academic', icon: GraduationCap },
  { id: 'Novel', label: 'Novel', icon: BookOpen },
];

const STORAGE_KEYS = {
  books: 'almanak_books_v5',
  legacyBooks: 'almanak_books_v4',
  exchanges: 'almanak_exchanges_v4',
  scholars: 'almanak_scholars_v4',
  bounties: 'almanak_bounties_v4',
  posts: 'almanak_salon_v4',
  announcements: 'almanak_announcements_v4',
  notifications: 'almanak_notifications_v4',
  wishlist: 'almanak_wishlist_v4',
  readingProgress: 'almanak_reading_progress_v4',
};

const LEGACY_PLACEHOLDER_IDS = new Set(
  Array.from({ length: 13 }, (_, idx) => `ALM-2026-${String(idx + 1).padStart(3, '0')}`)
);

function readStoredBooks(fallback: BookItem[]): BookItem[] {
  try {
    const rawV5 = localStorage.getItem(STORAGE_KEYS.books);
    if (rawV5) {
      const parsed = JSON.parse(rawV5) as BookItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const rawLegacy = localStorage.getItem(STORAGE_KEYS.legacyBooks);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy) as BookItem[];
      if (Array.isArray(parsedLegacy)) {
        // Preserve any user-submitted books while replacing fictional/Unsplash placeholders
        const userSubmitted = parsedLegacy.filter((b) => !LEGACY_PLACEHOLDER_IDS.has(b.id));
        if (userSubmitted.length > 0) return [...userSubmitted, ...fallback];
      }
    }
  } catch {
    // ignore storage parse error
  }
  return fallback;
}

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage parse error
  }
  return fallback;
}

export function App() {
  const [currentView, setCurrentView] = useState<
    | 'welcome'
    | 'student-login'
    | 'admin-login'
    | 'home'
    | 'explore'
    | 'shelf'
    | 'share'
    | 'salon'
    | 'admin'
  >('welcome');
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);

  const [books, setBooks] = useState<BookItem[]>(() => readStoredBooks(INITIAL_BOOKS));
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>(() =>
    readStored(STORAGE_KEYS.exchanges, INITIAL_EXCHANGES)
  );
  const [scholars, setScholars] = useState<ScholarProfile[]>(() =>
    readStored(STORAGE_KEYS.scholars, INITIAL_SCHOLARS)
  );
  const [bounties, setBounties] = useState<BookBounty[]>(() =>
    readStored(STORAGE_KEYS.bounties, INITIAL_BOUNTIES)
  );
  const [salonPosts, setSalonPosts] = useState<SalonPost[]>(() =>
    readStored(STORAGE_KEYS.posts, INITIAL_SALON_POSTS)
  );
  const [announcements, setAnnouncements] = useState<CampusAnnouncement[]>(() =>
    readStored(STORAGE_KEYS.announcements, INITIAL_ANNOUNCEMENTS)
  );
  const [notifications, setNotifications] = useState<CampusNotification[]>(() =>
    readStored(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStored(STORAGE_KEYS.wishlist, ['ALM-CAT-130', 'ALM-CAT-063'])
  );
  const [readingProgress, setReadingProgress] = useState<Record<string, number>>(() =>
    readStored(STORAGE_KEYS.readingProgress, { 'ALM-CAT-086': 65 })
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [prefillBounty, setPrefillBounty] = useState<BookBounty | null>(null);

  // Modals, Auth & Popovers
  const [inspectBook, setInspectBook] = useState<BookItem | null>(null);
  const [adminInspectBook, setAdminInspectBook] = useState<BookItem | null>(null);
  const [isConciergeOpen, setIsConciergeOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [dbStudents, setDbStudents] = useState<DbStudentAdminRecord[]>([]);
  const [isBooksLoading, setIsBooksLoading] = useState(false);
  const [booksError, setBooksError] = useState<string | null>(null);

  // Restore persistent Supabase Auth session & listen for auth / recovery events
  useEffect(() => {
    let active = true;

    async function hydrateAuth() {
      const userSession = await authService.resolveAuthenticatedSession();
      if (!active) return;

      if (userSession) {
        setCurrentUser(userSession);
        if (userSession.role === 'admin') {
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

    hydrateAuth();

    const client = getSupabaseClient();
    const authSubscription = client?.auth.onAuthStateChange(async (event) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setCurrentView('student-login');
        return;
      }
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setDbStudents([]);
        setCurrentView('welcome');
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        const userSession = await authService.resolveAuthenticatedSession();
        if (!active) return;
        if (userSession) {
          setCurrentUser(userSession);
          if (userSession.role === 'admin') {
            const roster = await authService.adminListStudents();
            if (active && roster) setDbStudents(roster);
          }
        }
      }
    });

    return () => {
      active = false;
      authSubscription?.data.subscription.unsubscribe();
    };
  }, []);

  // Route protection: keep unauthenticated users out of private dashboards
  useEffect(() => {
    if (isAuthChecking) return;
    const isPrivateView = !['welcome', 'student-login', 'admin-login'].includes(currentView);
    if (!currentUser && isPrivateView) {
      setCurrentView('welcome');
    } else if (currentUser?.role === 'student' && currentView === 'admin') {
      setCurrentView('home');
    } else if (currentUser?.role === 'admin' && currentView !== 'admin') {
      setCurrentView('admin');
    }
  }, [currentUser, currentView, isAuthChecking]);

  const syncBooksFromDatabase = async (genre?: string, search?: string) => {
    if (!supabaseService.isConfigured()) return;
    setIsBooksLoading(true);
    setBooksError(null);
    try {
      const remote = await supabaseService.fetchBooks({ genre, search });
      if (remote && remote.length > 0) {
        setBooks((prev) => {
          const remoteIds = new Set(remote.map((r) => r.id));
          const remoteIsbns = new Set(
            remote.map((r) => r.isbn13 || r.isbn10 || r.isbn).filter(Boolean)
          );
          const localOnly = prev.filter((b) => {
            if (remoteIds.has(b.id)) return false;
            const bIsbn = b.isbn13 || b.isbn10 || b.isbn;
            if (bIsbn && remoteIsbns.has(bIsbn)) return false;
            // Keep pending user submissions or local seed items when filtering
            return Boolean(genre && genre !== 'All') || Boolean(search) || b.status === 'Pending Review';
          });
          return [...remote, ...localOnly];
        });
      }
    } catch {
      setBooksError('Unable to reach live Supabase catalogue; showing verified local archive.');
    } finally {
      setIsBooksLoading(false);
    }
  };

  // Sync verified catalogue from Supabase on load
  useEffect(() => {
    syncBooksFromDatabase();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(books));
  }, [books]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.exchanges, JSON.stringify(exchanges));
  }, [exchanges]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.scholars, JSON.stringify(scholars));
  }, [scholars]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bounties, JSON.stringify(bounties));
  }, [bounties]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(salonPosts));
  }, [salonPosts]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.announcements, JSON.stringify(announcements));
  }, [announcements]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
  }, [notifications]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
  }, [wishlist]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.readingProgress, JSON.stringify(readingProgress));
  }, [readingProgress]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const pushNotification = (notif: Omit<CampusNotification, 'id' | 'time' | 'read'>) => {
    const newNotif: CampusNotification = {
      ...notif,
      id: `NTF-${Date.now()}`,
      time: 'Just now',
      read: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  const userNotifications = currentUser
    ? notifications.filter((n) =>
        currentUser.role === 'admin'
          ? n.targetEmail === 'ADMIN' || n.targetEmail === 'ALL'
          : n.targetEmail === currentUser.email || n.targetEmail === 'ALL'
      )
    : [];
  const unreadCount = userNotifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    if (!currentUser) return;
    setNotifications((prev) =>
      prev.map((n) => {
        const matches =
          currentUser.role === 'admin'
            ? n.targetEmail === 'ADMIN' || n.targetEmail === 'ALL'
            : n.targetEmail === currentUser.email || n.targetEmail === 'ALL';
        return matches ? { ...n, read: true } : n;
      })
    );
  };

  const toggleWishlist = (bookId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (wishlist.includes(bookId)) {
      setWishlist((prev) => prev.filter((id) => id !== bookId));
      showToast('Removed from wishlist');
    } else {
      setWishlist((prev) => [...prev, bookId]);
      showToast('Saved to wishlist');
    }
  };

  const handleLogout = async () => {
    await authService.signOut();
    setCurrentUser(null);
    setDbStudents([]);
    setIsNotifOpen(false);
    setIsPasswordRecovery(false);
    setCurrentView('welcome');
    showToast('Signed out of ALMANAK');
  };

  // Book status update (Admin)
  const handleUpdateBookStatus = async (
    id: string,
    status: 'Approved' | 'Rejected',
    notes?: string
  ) => {
    const targetBook = books.find((b) => b.id === id);
    setBooks((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              status,
              adminNotes: notes || b.adminNotes,
              reviewedBy: currentUser?.name || 'Campus Librarian',
            }
          : b
      )
    );
    if (targetBook?.studentEmail) {
      pushNotification({
        targetEmail: targetBook.studentEmail,
        title: `Submission ${status}: ${targetBook.title}`,
        message:
          status === 'Approved'
            ? 'Your volume passed librarian audit and is now live in the campus catalogue!'
            : `Audit remark: ${notes || 'Please re-upload a clearer cover photo.'}`,
        type: 'approval',
      });
    }
    showToast(`Volume marked as ${status}`);
    supabaseService.updateBookStatus(id, status, notes).catch(() => {});
  };

  // Student submits a borrow / swap request
  const handleCreateExchangeRequest = (payload: {
    book: BookItem;
    pickupZone: string;
    preferredSlot: string;
    exchangeType: 'Borrow' | 'Book Swap';
    note: string;
  }) => {
    if (!currentUser) return;
    const req: ExchangeRequest = {
      id: `REQ-${Math.floor(100 + Math.random() * 900)}`,
      bookId: payload.book.id,
      bookTitle: payload.book.title,
      bookAuthor: payload.book.author,
      bookImage: payload.book.processedImage,
      ownerName: payload.book.student,
      ownerEmail: payload.book.studentEmail || 'owner@campus.edu',
      requesterName: currentUser.name,
      requesterEmail: currentUser.email,
      pickupZone: payload.pickupZone,
      preferredSlot: payload.preferredSlot,
      exchangeType: payload.exchangeType,
      note: payload.note,
      status: 'Pending',
      createdAt: new Date().toISOString().split('T')[0],
    };

    setExchanges((prev) => [req, ...prev]);
    pushNotification({
      targetEmail: req.ownerEmail,
      title: `New Request for "${req.bookTitle}"`,
      message: `${currentUser.name} requested a ${req.exchangeType} at ${req.pickupZone}.`,
      type: 'exchange',
    });
    pushNotification({
      targetEmail: 'ADMIN',
      title: `Handover Request ${req.id}`,
      message: `${currentUser.name} requested "${req.bookTitle}". Ready for PIN issuance.`,
      type: 'exchange',
    });
    showToast('Request sent to scholar & librarian desk!');
  };

  // Issue 4-digit Pickup PIN (Owner or Admin)
  const handleApprovePickup = (requestId: string) => {
    const req = exchanges.find((r) => r.id === requestId);
    if (!req) return;
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    setExchanges((prev) =>
      prev.map((r) =>
        r.id === requestId ? { ...r, status: 'Approved for Pickup', pickupPin: pin } : r
      )
    );
    setBooks((prev) =>
      prev.map((b) => (b.id === req.bookId ? { ...b, availability: 'Reserved' } : b))
    );
    pushNotification({
      targetEmail: req.requesterEmail,
      title: `Pickup PIN #${pin} Issued!`,
      message: `Collect "${req.bookTitle}" at ${req.pickupZone} (${req.preferredSlot}).`,
      type: 'exchange',
    });
    showToast(`Pickup PIN #${pin} issued for ${req.bookTitle}`);
  };

  // Complete Handover with PIN check
  const handleCompleteHandover = (requestId: string, enteredPin?: string) => {
    const req = exchanges.find((r) => r.id === requestId);
    if (!req) return;
    if (enteredPin && enteredPin.trim() !== '' && enteredPin.trim() !== req.pickupPin) {
      showToast('PIN does not match! Check the student’s 4-digit handover PIN.');
      return;
    }

    setExchanges((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'Completed',
              completedAt: new Date().toISOString().split('T')[0],
            }
          : r
      )
    );
    setBooks((prev) =>
      prev.map((b) => (b.id === req.bookId ? { ...b, availability: 'Exchanged' } : b))
    );
    setScholars((prev) =>
      prev.map((s) =>
        s.email === req.requesterEmail
          ? { ...s, booksBorrowed: s.booksBorrowed + 1 }
          : s
      )
    );
    setReadingProgress((prev) => ({ ...prev, [req.bookId]: 10 }));
    pushNotification({
      targetEmail: req.requesterEmail,
      title: `Handover Completed: ${req.bookTitle}`,
      message: 'Volume added to your "Currently Reading" shelf. Enjoy reading!',
      type: 'exchange',
    });
    showToast(`Handover completed for ${req.bookTitle}!`);
  };

  const handleDeclineRequest = (requestId: string) => {
    const req = exchanges.find((r) => r.id === requestId);
    setExchanges((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Declined' } : r))
    );
    if (req) {
      setBooks((prev) =>
        prev.map((b) =>
          b.id === req.bookId && b.availability === 'Reserved'
            ? { ...b, availability: 'Available' }
            : b
        )
      );
      pushNotification({
        targetEmail: req.requesterEmail,
        title: `Request Declined: ${req.bookTitle}`,
        message: 'Check Explore or post a Campus Bounty for another copy.',
        type: 'exchange',
      });
    }
    showToast('Request declined');
  };

  const isDarkTheme =
    currentUser?.role === 'student' &&
    currentView === 'home' &&
    (selectedGenre === 'Anime' ||
      selectedGenre === 'Mystery/Thriller' ||
      selectedGenre === 'Manga');

  const getPageBackground = () => {
    if (currentUser?.role === 'student' && currentView === 'home') {
      if (selectedGenre === 'Anime') return 'bg-[#1A1025] text-[#F3E8FF]';
      if (selectedGenre === 'Mystery/Thriller') return 'bg-[#121215] text-[#E0E0E8]';
      if (selectedGenre === 'Manga') return 'bg-[#111113] text-[#F4F4F5]';
    }
    return 'bg-[#FAF6ED] text-[#221814]';
  };

  const activeScholar = scholars.find((s) => s.email === currentUser?.email);

  return (
    <div
      className={`min-h-screen transition-colors duration-700 font-sans antialiased selection:bg-[#3E2723] selection:text-[#EFEBE9] flex flex-col ${getPageBackground()}`}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#2C221E] text-[#F5F2EC] border border-[#5C4033] px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-sans font-semibold tracking-wide flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-[#C19A6B]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation */}
      {currentUser && (
        <header
          className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors ${
            isDarkTheme
              ? selectedGenre === 'Anime'
                ? 'bg-[#1A1025]/90 border-[#3B2859]'
                : selectedGenre === 'Mystery/Thriller'
                ? 'bg-[#121215]/90 border-[#2A2A35]'
                : 'bg-[#111113]/90 border-[#27272A]'
              : 'bg-[#FAF6ED]/95 border-[#D8CEBC]'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
            {/* Brand Logo */}
            <div
              className="flex items-center space-x-3 cursor-pointer shrink-0"
              onClick={() =>
                setCurrentView(currentUser.role === 'admin' ? 'admin' : 'home')
              }
            >
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg border border-[#8C6D53]/40 bg-[#3E2723] text-[#F5F2EC]">
                <BookOpen className="w-5 h-5 text-[#C19A6B]" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-serif font-extrabold tracking-wider">ALMANAK</h1>
                <p className="text-xs font-sans tracking-[0.14em] uppercase font-bold text-[#4A3B31]">
                  {currentUser.role === 'admin'
                    ? 'Librarian Archive Desk'
                    : 'Keeping Stories in Circulation.'}
                </p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav
              className={`hidden lg:flex items-center space-x-1 p-1.5 rounded-full border ${
                isDarkTheme
                  ? 'bg-white/5 border-white/15'
                  : 'bg-[#EFE8DC] border-[#C8BCAB]'
              }`}
            >
              {currentUser.role === 'student' ? (
                <>
                  {[
                    { id: 'home', label: 'Catalogue', icon: Grid },
                    { id: 'explore', label: 'Explore & Bounties', icon: Compass },
                    { id: 'shelf', label: 'My Shelf', icon: BookMarked },
                    { id: 'salon', label: 'Reading Salon', icon: MessageSquare },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setCurrentView(tab.id as any)}
                        className={`px-4 py-2 rounded-full text-sm font-sans font-bold transition-all flex items-center space-x-1.5 ${
                          currentView === tab.id
                            ? 'bg-[#3E2723] text-[#F5F2EC] shadow-md'
                            : 'opacity-85 hover:opacity-100 font-semibold'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#C19A6B]" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </>
              ) : (
                <button className="px-5 py-2.5 rounded-full text-sm font-sans font-bold bg-[#3E2723] text-[#F5F2EC] shadow-md flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-[#C19A6B]" />
                  <span>Admin Archive & Handover Desk</span>
                </button>
              )}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center space-x-2.5">
              {currentUser.role === 'student' && (
                <>
                  <button
                    onClick={() => setIsConciergeOpen(true)}
                    className={`p-2.5 rounded-2xl transition-all border flex items-center space-x-1.5 text-sm font-sans font-bold ${
                      isDarkTheme
                        ? 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                        : 'bg-amber-950/10 text-[#3E2723] border-[#8C6D53]/40 hover:bg-amber-950/20'
                    }`}
                    title="Campus Book Concierge"
                  >
                    <Sparkles className="w-4 h-4 text-[#C19A6B]" />
                    <span className="hidden xl:inline">Concierge</span>
                  </button>

                  <button
                    onClick={() => {
                      setPrefillBounty(null);
                      setCurrentView('share');
                    }}
                    className="px-4 py-2.5 rounded-2xl text-sm font-sans font-bold shadow-md hover:shadow-lg transition-all flex items-center space-x-1.5 bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC]"
                  >
                    <PlusCircle className="w-4 h-4 text-[#C19A6B]" />
                    <span className="hidden sm:inline">Share a Book</span>
                  </button>
                </>
              )}

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  onClick={() => {
                    setIsNotifOpen((prev) => !prev);
                    if (!isNotifOpen) markAllRead();
                  }}
                  className={`p-2.5 rounded-2xl relative transition-all border ${
                    isDarkTheme
                      ? 'bg-white/10 text-white border-white/20'
                      : 'bg-[#EFE8DC] text-[#3E2723] border-[#8C6D53]/40'
                  }`}
                  title="Campus Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-700 text-white rounded-full text-[11px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {isNotifOpen && (
                  <div className="absolute right-0 mt-3 w-80 bg-white text-[#1E1410] border-2 border-[#8C6D53]/50 rounded-3xl shadow-2xl p-4 space-y-3 z-50 font-sans">
                    <div className="flex items-center justify-between pb-2 border-b border-[#8C6D53]/25">
                      <span className="text-sm font-extrabold uppercase tracking-wider">
                        Campus Alerts
                      </span>
                      <button
                        onClick={() => setIsNotifOpen(false)}
                        className="text-sm font-semibold text-[#4A3B31] hover:text-[#1E1410]"
                      >
                        Close
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {userNotifications.length === 0 ? (
                        <p className="text-sm text-[#4A3B31] py-4 text-center">
                          All caught up on campus alerts.
                        </p>
                      ) : (
                        userNotifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className="p-3 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/25 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold">{n.title}</span>
                              <span className="text-xs text-[#4A3B31] shrink-0">{n.time}</span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#221814] leading-snug">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile & Logout */}
              <div className="flex items-center space-x-2.5 pl-2.5 border-l border-current/20">
                <div className="text-right hidden sm:block">
                  <div className="text-sm font-sans font-bold flex items-center justify-end space-x-1">
                    <span>{currentUser.name}</span>
                    {activeScholar?.verified && (
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <div className="text-xs text-[#4A3B31] uppercase font-mono tracking-wider font-bold">
                    {currentUser.role === 'admin'
                      ? 'Librarian'
                      : activeScholar?.studentId || currentUser.studentId || 'Scholar'}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2.5 rounded-2xl bg-red-950/10 text-red-900 hover:bg-red-950/20 transition-all border border-red-900/30"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 lg:pb-8">
        {isAuthChecking && (
          <div className="py-24 flex flex-col items-center justify-center space-y-3 font-sans text-[#3E2723]">
            <Loader2 className="w-8 h-8 animate-spin text-[#8C6D53]" />
            <p className="text-sm font-bold uppercase tracking-widest">
              Verifying Campus Session...
            </p>
          </div>
        )}

        {!isAuthChecking && currentView === 'welcome' && (
          <WelcomeView
            onSelectStudentLogin={() => setCurrentView('student-login')}
            onSelectAdminLogin={() => setCurrentView('admin-login')}
            liveStats={{
              approvedBooks: books.filter((b) => b.status === 'Approved').length,
              verifiedScholars: scholars.filter((s) => s.verified).length,
              completedExchanges: books.filter((b) => b.availability === 'Exchanged').length,
            }}
          />
        )}

        {!isAuthChecking && currentView === 'student-login' && (
          <StudentLoginView
            initialRecoveryMode={isPasswordRecovery}
            onClearRecovery={() => setIsPasswordRecovery(false)}
            onLoginSuccess={(user) => {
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
              showToast(`Authenticated as ${user.name}`);
            }}
            onBack={() => setCurrentView('welcome')}
          />
        )}

        {!isAuthChecking && currentView === 'home' && currentUser?.role === 'student' && (
          <HomeView
            currentUser={currentUser}
            books={books}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            selectedGenre={selectedGenre}
            setSelectedGenre={setSelectedGenre}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
            onInspectBook={(book) => setInspectBook(book)}
            onNavigateShare={() => {
              setPrefillBounty(null);
              setCurrentView('share');
            }}
            isDarkTheme={isDarkTheme}
            isLoading={isBooksLoading}
            loadError={booksError}
            onQueryDatabase={syncBooksFromDatabase}
          />
        )}

        {currentView === 'explore' && currentUser?.role === 'student' && (
          <ExploreView
            books={books}
            bounties={bounties}
            currentUser={currentUser}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
            onInspectBook={(book) => setInspectBook(book)}
            onCreateBounty={(bounty) => {
              const newBounty: BookBounty = {
                ...bounty,
                id: `BNT-${Date.now()}`,
                requestedBy: currentUser.name,
                requesterEmail: currentUser.email,
                createdAt: new Date().toISOString().split('T')[0],
                status: 'Open',
              };
              setBounties((prev) => [newBounty, ...prev]);
              pushNotification({
                targetEmail: 'ALL',
                title: `Campus Bounty: ${newBounty.title}`,
                message: `${currentUser.name} is looking for this volume (${newBounty.semesterOrDept}).`,
                type: 'bounty',
              });
              showToast('Book Bounty posted to Campus Wanted Board!');
            }}
            onFulfillBounty={(bounty) => {
              setPrefillBounty(bounty);
              setCurrentView('share');
            }}
          />
        )}

        {currentView === 'shelf' && currentUser?.role === 'student' && (
          <MyShelfView
            currentUser={currentUser}
            books={books}
            exchanges={exchanges}
            wishlist={wishlist}
            readingProgress={readingProgress}
            toggleWishlist={toggleWishlist}
            onInspectBook={(book) => setInspectBook(book)}
            onApproveIncoming={handleApprovePickup}
            onDeclineIncoming={handleDeclineRequest}
            onDeleteMyBook={(bookId) => {
              setBooks((prev) => prev.filter((b) => b.id !== bookId));
              showToast('Listing removed from your shelf');
            }}
            onUpdateProgress={(bookId, pct) =>
              setReadingProgress((prev) => ({ ...prev, [bookId]: pct }))
            }
            onReturnToPool={(bookId) => {
              setBooks((prev) =>
                prev.map((b) => (b.id === bookId ? { ...b, availability: 'Available' } : b))
              );
              showToast('Marked finished & available for the next scholar!');
            }}
          />
        )}

        {currentView === 'salon' && currentUser?.role === 'student' && (
          <ReadingSalonView
            currentUser={currentUser}
            posts={salonPosts}
            announcements={announcements}
            onAddPost={(post) => {
              setSalonPosts((prev) => [post, ...prev]);
              showToast('Published to Reading Salon');
            }}
            onToggleLike={(postId) => {
              setSalonPosts((prev) =>
                prev.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        likedByMe: !p.likedByMe,
                        likes: p.likedByMe ? p.likes - 1 : p.likes + 1,
                      }
                    : p
                )
              );
            }}
            onAddComment={(postId, text) => {
              setSalonPosts((prev) =>
                prev.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        comments: [
                          ...p.comments,
                          {
                            id: `C-${Date.now()}`,
                            author: currentUser.name,
                            text,
                            time: 'Just now',
                          },
                        ],
                      }
                    : p
                )
              );
              showToast('Reply added');
            }}
            onToggleRsvp={(postId) => {
              setSalonPosts((prev) =>
                prev.map((p) =>
                  p.id === postId
                    ? {
                        ...p,
                        rsvpedByMe: !p.rsvpedByMe,
                        rsvpCount: (p.rsvpCount || 0) + (p.rsvpedByMe ? -1 : 1),
                      }
                    : p
                )
              );
              showToast('Study Circle RSVP updated!');
            }}
          />
        )}

        {currentView === 'share' && currentUser?.role === 'student' && (
          <ShareBookView
            currentUser={currentUser}
            selectedGenre={selectedGenre}
            prefillBounty={prefillBounty}
            defaultPickupZone={activeScholar?.favoriteNook || CAMPUS_PICKUP_ZONES[0]}
            onBookSubmitted={(newBook, fulfilledBountyId) => {
              setBooks((prev) => [newBook, ...prev]);
              setScholars((prev) =>
                prev.map((s) =>
                  s.email === currentUser.email
                    ? { ...s, booksShared: s.booksShared + 1 }
                    : s
                )
              );
              if (fulfilledBountyId) {
                setBounties((prev) =>
                  prev.map((b) =>
                    b.id === fulfilledBountyId
                      ? { ...b, status: 'Fulfilled', fulfilledBookId: newBook.id }
                      : b
                  )
                );
              }
              pushNotification({
                targetEmail: 'ADMIN',
                title: `New Submission: ${newBook.title}`,
                message: `${currentUser.name} uploaded a cover for condition audit.`,
                type: 'approval',
              });
              setPrefillBounty(null);
              setCurrentView('shelf');
              showToast('Submitted! Your book is now in Pending Review on My Shelf.');
            }}
          />
        )}

        {!isAuthChecking && currentView === 'admin' && currentUser?.role === 'admin' && (
          <AdminDashboardView
            books={books}
            exchanges={exchanges}
            scholars={scholars}
            dbStudents={dbStudents}
            announcements={announcements}
            bounties={bounties}
            onUpdateBookStatus={handleUpdateBookStatus}
            onInspectOriginal={(book) => setAdminInspectBook(book)}
            onApprovePickup={handleApprovePickup}
            onCompleteHandover={handleCompleteHandover}
            onDeclineRequest={handleDeclineRequest}
            onToggleVerifyScholar={(scholarId) => {
              setScholars((prev) =>
                prev.map((s) =>
                  s.id === scholarId ? { ...s, verified: !s.verified } : s
                )
              );
              showToast('Scholar campus verification updated');
            }}
            onToggleDbStudentAccess={async (email, nextActive) => {
              const ok = await authService.adminSetStudentAccess(email, nextActive);
              if (ok) {
                setDbStudents((prev) =>
                  prev.map((s) =>
                    s.email === email ? { ...s, is_account_active: nextActive } : s
                  )
                );
                showToast(
                  nextActive
                    ? `Student access restored for ${email}`
                    : `Student access revoked for ${email}`
                );
              } else {
                showToast('Could not update student access. Check admin authorization.');
              }
            }}
            onAddScholar={(scholar) => {
              setScholars((prev) => [
                {
                  ...scholar,
                  id: `SCH-${Date.now()}`,
                  booksShared: 0,
                  booksBorrowed: 0,
                  joinedAt: new Date().toISOString().split('T')[0],
                },
                ...prev,
              ]);
              showToast(`${scholar.name} added to Campus Registry`);
            }}
            onPublishAnnouncement={(ann) => {
              const newAnn: CampusAnnouncement = {
                ...ann,
                id: `ANN-${Date.now()}`,
                publishedAt: new Date().toISOString().split('T')[0],
                publishedBy: currentUser.name,
              };
              setAnnouncements((prev) => [newAnn, ...prev]);
              pushNotification({
                targetEmail: 'ALL',
                title: newAnn.title,
                message: `${newAnn.category} at ${newAnn.location}`,
                type: 'announcement',
              });
              showToast('Campus notice published live to students!');
            }}
            onTogglePinAnnouncement={(id) =>
              setAnnouncements((prev) =>
                prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a))
              )
            }
            onDeleteAnnouncement={(id) => {
              setAnnouncements((prev) => prev.filter((a) => a.id !== id));
              showToast('Notice removed');
            }}
            onDeleteBounty={(id) => {
              setBounties((prev) => prev.filter((b) => b.id !== id));
              showToast('Bounty removed');
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation for Students */}
      {currentUser?.role === 'student' && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF6ED]/95 backdrop-blur-md border-t border-[#C8BCAB] px-2 py-2 flex items-center justify-around font-sans text-[#1E1410]">
          {[
            { id: 'home', label: 'Catalogue', icon: Grid },
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'shelf', label: 'Shelf', icon: BookMarked },
            { id: 'salon', label: 'Salon', icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = currentView === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setCurrentView(tab.id as any)}
                className={`flex flex-col items-center px-3 py-1.5 rounded-xl text-xs font-bold ${
                  active ? 'bg-[#3E2723] text-[#F5F2EC]' : 'text-[#3E2723]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Footer */}
      <footer
        className={`border-t py-10 mt-12 text-center text-sm space-y-2.5 font-sans transition-colors ${
          isDarkTheme
            ? 'bg-black/30 border-white/15'
            : 'bg-[#EFE8DC] border-[#C8BCAB]'
        }`}
      >
        <div className="flex items-center justify-center space-x-2 font-serif text-base font-extrabold tracking-widest">
          <BookOpen className="w-4 h-4 text-[#8C6D53]" />
          <span>ALMANAK CAMPUS LITERARY ARCHIVE</span>
        </div>
        <p className="italic font-medium text-[#4A3B31]">
          Every Book Deserves Another Reader. Keeping Stories in Circulation across Campus.
        </p>
        <p className="text-xs text-[#4A3B31] font-mono font-bold">
          © 2026 ALMANAK • Physical condition audited by campus librarians
        </p>
      </footer>

      {/* Modals */}
      {inspectBook && currentUser && (
        <BookDetailModal
          book={inspectBook}
          books={books}
          currentUser={currentUser}
          exchanges={exchanges}
          wishlist={wishlist}
          toggleWishlist={toggleWishlist}
          onClose={() => setInspectBook(null)}
          onSelectBook={(b) => setInspectBook(b)}
          onSubmitRequest={handleCreateExchangeRequest}
        />
      )}

      {adminInspectBook && (
        <AdminOriginalModal
          book={adminInspectBook}
          onClose={() => setAdminInspectBook(null)}
          onDecision={(id, status, notes) => {
            handleUpdateBookStatus(id, status, notes);
            setAdminInspectBook(null);
          }}
        />
      )}

      {isConciergeOpen && (
        <BookConciergeModal
          books={books}
          onSelectBook={(b) => setInspectBook(b)}
          onClose={() => setIsConciergeOpen(false)}
        />
      )}
    </div>
  );
}

/* =========================================================
   1. WELCOME & LANDING VIEW (Exact Dark Academia Aesthetic)
   ========================================================= */
function WelcomeView({
  onSelectStudentLogin,
  onSelectAdminLogin,
  liveStats,
}: {
  onSelectStudentLogin: () => void;
  onSelectAdminLogin: () => void;
  liveStats: { approvedBooks: number; verifiedScholars: number; completedExchanges: number };
}) {
  return (
    <div className="max-w-4xl mx-auto py-12 md:py-16 text-center space-y-12 font-sans">
      <div className="space-y-4">
        <div className="w-24 h-24 bg-[#3E2723] text-[#F5F2EC] rounded-3xl mx-auto flex items-center justify-center shadow-2xl border-2 border-[#8C6D53]">
          <BookOpen className="w-12 h-12 text-[#C19A6B]" />
        </div>
        <div>
          <span className="inline-block px-4 py-1.5 bg-[#8C6D53]/20 text-[#2C1810] rounded-full text-xs sm:text-sm font-bold uppercase tracking-[0.2em] border border-[#8C6D53]/40">
            Dark Academia Campus Library
          </span>
        </div>
        <h1 className="text-5xl md:text-7xl font-serif font-extrabold tracking-tight text-[#1E1410]">
          ALMANAK
        </h1>
        <p className="text-lg sm:text-xl text-[#31261E] font-editorial italic max-w-xl mx-auto leading-relaxed">
          “Keeping Stories in Circulation.” Share rare volumes, textbooks, and novels within our verified scholarly community.
        </p>
      </div>

      {/* Portal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
        <div
          onClick={onSelectStudentLogin}
          className="border-2 border-[#8C6D53]/50 hover:border-[#3E2723] bg-[#EFE8DC] p-8 rounded-[2.5rem] cursor-pointer transition-all space-y-4 shadow-xl group hover:-translate-y-1"
        >
          <div className="w-14 h-14 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-md">
            <User className="w-7 h-7" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#1E1410]">Student Portal</h3>
          <p className="text-sm sm:text-base text-[#31261E] leading-relaxed font-medium">
            Browse genres, post book bounties, share editions, and exchange verified volumes with classmates.
          </p>
          <div className="text-sm font-bold text-[#2C1810] flex items-center justify-center space-x-1.5 pt-2">
            <span>Enter as Student</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        <div
          onClick={onSelectAdminLogin}
          className="border-2 border-[#8C6D53]/50 hover:border-[#3E2723] bg-[#EFE8DC] p-8 rounded-[2.5rem] cursor-pointer transition-all space-y-4 shadow-xl group hover:-translate-y-1"
        >
          <div className="w-14 h-14 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-md">
            <Shield className="w-7 h-7" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#1E1410]">Admin Portal</h3>
          <p className="text-sm sm:text-base text-[#31261E] leading-relaxed font-medium">
            Audit uploaded covers, verify handover PINs at the library desk, publish campus notices, and verify scholars.
          </p>
          <div className="text-sm font-bold text-[#2C1810] flex items-center justify-center space-x-1.5 pt-2">
            <span>Enter as Librarian</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Live Campus Pulse */}
      <div className="inline-flex flex-wrap items-center justify-center gap-4 px-6 py-3 rounded-full bg-[#EFE8DC]/80 border border-[#8C6D53]/35 text-sm font-bold text-[#2C1810]">
        <span>{liveStats.approvedBooks} Verified Volumes</span>
        <span className="opacity-40">•</span>
        <span>{liveStats.verifiedScholars} Verified Scholars</span>
        <span className="opacity-40">•</span>
        <span>{liveStats.completedExchanges} Completed Handovers</span>
      </div>
    </div>
  );
}

/* =========================================================
   2. STUDENT AUTHENTICATION (Sign In, Whitelisted Create Account,
      Forgot Password, Reset Password & Email Verification)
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
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(
    initialRecoveryMode ? 'reset' : 'login'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('');

  useEffect(() => {
    if (initialRecoveryMode) {
      setMode('reset');
      setErrorMsg('');
      setInfoMsg('Enter a strong new password for your verified student account.');
    }
  }, [initialRecoveryMode]);

  const switchMode = (next: 'login' | 'register' | 'forgot' | 'reset') => {
    setMode(next);
    setErrorMsg('');
    setInfoMsg('');
    setPendingVerificationEmail('');
    setPassword('');
    setConfirmPassword('');
  };

  const passwordStrengthError = password ? validatePasswordStrength(password) : null;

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
        if (res.needsEmailVerification) {
          setPendingVerificationEmail(email.trim().toLowerCase());
        }
      }
      return;
    }

    if (mode === 'register') {
      if (passwordStrengthError) {
        setErrorMsg(passwordStrengthError);
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }

      setLoading(true);
      const res = await authService.signUpStudent(email, password);
      setLoading(false);
      if (res.ok) {
        setPendingVerificationEmail(email.trim().toLowerCase());
        setInfoMsg(
          res.message ||
            'Check your institutional email inbox and click the verification link before signing in.'
        );
        setPassword('');
        setConfirmPassword('');
      } else {
        setErrorMsg(res.message || 'Unable to create account.');
      }
      return;
    }

    if (mode === 'forgot') {
      setLoading(true);
      const res = await authService.sendPasswordReset(email);
      setLoading(false);
      if (res.ok) {
        setInfoMsg(res.message || 'Password reset link sent if eligible.');
      } else {
        setErrorMsg(res.message || 'Could not process request.');
      }
      return;
    }

    if (mode === 'reset') {
      if (passwordStrengthError) {
        setErrorMsg(passwordStrengthError);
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
        if (sessionUser) {
          onLoginSuccess(sessionUser);
        } else {
          switchMode('login');
          setInfoMsg('Password updated! Sign in with your new password.');
        }
      } else {
        setErrorMsg(res.message || 'Unable to update password.');
      }
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail) return;
    setLoading(true);
    const res = await authService.resendVerificationEmail(pendingVerificationEmail);
    setLoading(false);
    setInfoMsg(res.message || 'Verification link resent.');
  };

  return (
    <div className="max-w-md mx-auto py-8 font-sans">
      <div className="border-2 border-[#8C6D53]/50 rounded-[2.5rem] p-7 sm:p-10 shadow-2xl space-y-6 bg-[#EFE8DC] text-[#1E1410]">
        <button
          onClick={onBack}
          className="text-sm font-bold text-[#2C1810] hover:underline flex items-center space-x-1"
        >
          <span>← Return to Portals</span>
        </button>

        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-3xl font-serif font-extrabold">
              {mode === 'login' && 'Student Sign In'}
              {mode === 'register' && 'Create Account'}
              {mode === 'forgot' && 'Forgot Password'}
              {mode === 'reset' && 'Reset Password'}
            </h2>
            <p className="text-sm text-[#4A3B31] font-medium">
              {mode === 'login' &&
                'Sign in with your verified campus email and password.'}
              {mode === 'register' &&
                'Only active enrolled students in the campus whitelist may register.'}
              {mode === 'forgot' &&
                'Enter your campus email to receive a secure password reset link.'}
              {mode === 'reset' && 'Set a new strong password for your student account.'}
            </p>
          </div>
          <div className="w-12 h-12 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center shadow-md shrink-0">
            {mode === 'register' ? <UserPlus className="w-6 h-6" /> : <User className="w-6 h-6" />}
          </div>
        </div>

        {/* Sign In / Create Account Tabs */}
        {(mode === 'login' || mode === 'register') && (
          <div className="grid grid-cols-2 gap-1.5 bg-white/60 p-1 rounded-2xl border border-[#8C6D53]/30">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'login' ? 'bg-[#3E2723] text-[#F5F2EC]' : 'text-[#2C1810]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'register' ? 'bg-[#3E2723] text-[#F5F2EC]' : 'text-[#2C1810]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-950/10 border border-red-900/30 text-sm text-red-950 font-semibold flex items-start space-x-2">
            <ShieldAlert className="w-4 h-4 text-red-800 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-4 rounded-2xl bg-emerald-950/10 border border-emerald-900/30 text-sm text-emerald-950 font-semibold space-y-2">
            <div className="flex items-start space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
            {pendingVerificationEmail && (
              <button
                type="button"
                disabled={loading}
                onClick={handleResendVerification}
                className="text-xs font-extrabold text-[#2C1810] underline hover:opacity-80"
              >
                Resend Verification Email →
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider text-[#2C1810]">
                Student Email ID
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-4 h-4 opacity-60" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="yourname@campus.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-11 pr-4 py-3 text-base font-medium focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider text-[#2C1810]">
                {mode === 'reset' ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <Key className="absolute left-4 top-3.5 w-4 h-4 opacity-60" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-11 pr-11 py-3 text-base font-medium focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-3.5 opacity-60 hover:opacity-100"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {(mode === 'register' || mode === 'reset') && (
                <p
                  className={`text-xs mt-1.5 font-semibold ${
                    password && passwordStrengthError
                      ? 'text-red-900'
                      : password && !passwordStrengthError
                      ? 'text-emerald-900'
                      : 'text-[#4A3B31]'
                  }`}
                >
                  {password
                    ? passwordStrengthError || 'Strong password ✓'
                    : 'Use 8+ chars with uppercase, lowercase, number, and symbol.'}
                </p>
              )}
            </div>
          )}

          {(mode === 'register' || mode === 'reset') && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider text-[#2C1810]">
                Confirm Password
              </label>
              <div className="relative">
                <Key className="absolute left-4 top-3.5 w-4 h-4 opacity-60" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-11 pr-11 py-3 text-base font-medium focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3.5 top-3.5 opacity-60 hover:opacity-100"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-xs text-red-900 font-semibold mt-1.5">
                  Passwords do not match.
                </p>
              )}
            </div>
          )}

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-sm font-bold text-[#2C1810] hover:underline"
              >
                Forgot password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-60 text-[#F5F2EC] font-bold py-3.5 rounded-2xl shadow-xl transition-all text-sm tracking-wider uppercase border border-[#8C6D53]/50 flex items-center justify-center space-x-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-[#C19A6B]" />}
            <span>
              {mode === 'login' && (loading ? 'Signing In...' : 'Enter Student Portal')}
              {mode === 'register' && (loading ? 'Validating Eligibility...' : 'Create Account')}
              {mode === 'forgot' && (loading ? 'Sending Link...' : 'Send Reset Link')}
              {mode === 'reset' && (loading ? 'Updating Password...' : 'Save New Password')}
            </span>
          </button>

          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => {
                onClearRecovery();
                switchMode('login');
              }}
              className="w-full text-sm font-bold text-[#2C1810] hover:underline pt-1"
            >
              ← Back to Sign In
            </button>
          )}
        </form>

        {mode === 'login' && (
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#8C6D53]/30" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A3B31]">or</span>
              <div className="h-px flex-1 bg-[#8C6D53]/30" />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                onLoginSuccess({
                  name: "Alex Chen (CS '27)",
                  email: 'alex.chen@campus.edu',
                  role: 'student',
                  studentId: '1KS23CS014',
                  department: 'Computer Science & Engineering',
                  year: '3rd Year',
                  semester: '6',
                  arrears: '0',
                  verified: true,
                })
              }
              className="w-full bg-white hover:bg-[#FAF6ED] disabled:opacity-60 text-[#2C1810] font-bold py-3.5 rounded-2xl shadow-sm transition-all text-sm tracking-wider uppercase border-2 border-[#8C6D53]/50 flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4 text-[#8C6D53]" />
              <span>Demo Login (Instant Access)</span>
            </button>
          </div>
        )}

        {mode === 'register' && (
          <div className="p-3.5 rounded-2xl bg-white/70 border border-[#8C6D53]/35 text-xs sm:text-sm leading-relaxed text-[#2C1810] font-medium">
            Your name, USN, and academic details are populated automatically from the college student registry after you verify your email.
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   3. ADMIN LOGIN VIEW (Strictly Restricted to Approved Admins)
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

  const switchMode = (next: 'login' | 'forgot') => {
    setMode(next);
    setError('');
    setInfoMsg('');
    setPassword('');
  };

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

    if (mode === 'forgot') {
      setLoading(true);
      const res = await authService.sendPasswordReset(email);
      setLoading(false);
      setInfoMsg(res.message || 'If eligible, a password reset link has been sent.');
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 font-sans">
      <div className="border-2 border-[#8C6D53]/50 rounded-[2.5rem] p-8 md:p-10 shadow-2xl space-y-6 bg-[#EFE8DC] text-[#1E1410]">
        <button
          onClick={onBack}
          className="text-sm font-bold text-[#2C1810] hover:underline flex items-center space-x-1"
        >
          <span>← Return to Portals</span>
        </button>

        <div className="space-y-2">
          <div className="w-12 h-12 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center shadow-md">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-3xl font-serif font-extrabold">
            {mode === 'login' ? 'Admin Archive Login' : 'Admin Password Reset'}
          </h2>
          <p className="text-sm text-[#4A3B31] font-medium">
            Restricted strictly to authorized campus administrators.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-950/15 border border-red-900/30 text-sm text-red-900 font-bold">
              {error}
            </div>
          )}
          {infoMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-950/10 border border-emerald-900/30 text-sm text-emerald-950 font-semibold">
              {infoMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider text-[#2C1810]">
              Authorized Admin Email
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 w-4 h-4 opacity-60" />
              <input
                type="email"
                required
                placeholder="admin@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-11 pr-4 py-3 text-base font-medium focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
              />
            </div>
          </div>

          {mode === 'login' && (
            <div>
              <label className="block text-xs font-bold uppercase mb-1.5 tracking-wider text-[#2C1810]">
                Password
              </label>
              <div className="relative">
                <Key className="absolute left-4 top-3.5 w-4 h-4 opacity-60" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white border-2 border-[#8C6D53]/40 rounded-xl pl-11 pr-11 py-3 text-base font-medium focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-3.5 opacity-60 hover:opacity-100"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                onClick={() => switchMode('forgot')}
                className="text-sm font-bold text-[#2C1810] hover:underline"
              >
                Forgot password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-60 text-[#F5F2EC] font-bold py-3.5 rounded-2xl shadow-xl transition-all text-sm tracking-wider uppercase border border-[#8C6D53]/50 flex items-center justify-center space-x-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-[#C19A6B]" />}
            <span>
              {mode === 'login'
                ? loading
                  ? 'Authenticating...'
                  : 'Enter Admin Portal'
                : loading
                ? 'Sending...'
                : 'Send Reset Link'}
            </span>
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-sm font-bold text-[#2C1810] hover:underline"
            >
              ← Back to Admin Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

/* =========================================================
   4. HOME VIEW & GENRE-THEMED MASONRY CATALOGUE
   ========================================================= */
const COVER_FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="533" viewBox="0 0 400 533"><rect width="400" height="533" fill="#EFE8DC"/><rect x="24" y="24" width="352" height="485" rx="18" fill="#FAF6ED" stroke="#8C6D53" stroke-width="3"/><text x="200" y="245" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="bold" fill="#2C1810">ALMANAK</text><text x="200" y="280" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#4A3B31">Cover Unavailable</text></svg>'
  );

function matchesBookQuery(book: BookItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    book.title,
    book.author,
    book.genre,
    book.isbn,
    book.isbn10,
    book.isbn13,
    book.publisher,
    book.publishedDate,
    book.semesterTag,
    book.pickupZone,
    ...(book.subjects || []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return hay.includes(q);
}

function HomeView({
  currentUser,
  books,
  searchQuery,
  setSearchQuery,
  selectedGenre,
  setSelectedGenre,
  wishlist,
  toggleWishlist,
  onInspectBook,
  onNavigateShare,
  isDarkTheme,
  isLoading,
  loadError,
  onQueryDatabase,
}: {
  currentUser: UserSession;
  books: BookItem[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedGenre: string;
  setSelectedGenre: (g: string) => void;
  wishlist: string[];
  toggleWishlist: (id: string, e?: React.MouseEvent) => void;
  onInspectBook: (book: BookItem) => void;
  onNavigateShare: () => void;
  isDarkTheme: boolean;
  isLoading?: boolean;
  loadError?: string | null;
  onQueryDatabase?: (genre?: string, search?: string) => void;
}) {
  useEffect(() => {
    if (!onQueryDatabase) return;
    const timer = setTimeout(() => {
      onQueryDatabase(selectedGenre, searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedGenre, searchQuery]);

  const approvedBooks = books.filter((b) => b.status === 'Approved');

  const filteredBooks = approvedBooks.filter((book) => {
    const matchesSearch = matchesBookQuery(book, searchQuery);
    const matchesGenre = selectedGenre === 'All' || book.genre === selectedGenre;
    return matchesSearch && matchesGenre;
  });

  const getBannerStyle = () => {
    switch (selectedGenre) {
      case 'Mystery/Thriller':
        return 'bg-gradient-to-r from-[#1A1A22] via-[#2D1B2D] to-[#1A1A22] border border-red-500/30 text-white';
      case 'Anime':
        return 'bg-gradient-to-r from-[#2A1B3D] via-[#4A1D71] to-[#2A1B3D] border border-purple-500/30 text-white';
      case 'Manga':
        return 'bg-gradient-to-r from-[#18181B] via-[#3F1D38] to-[#18181B] border border-pink-500/30 text-white';
      default:
        return 'bg-gradient-to-r from-[#2A231F] via-[#3E2723] to-[#2A231F] border border-[#8C6D53]/40 text-[#F5F2EC]';
    }
  };

  return (
    <div className="space-y-10 font-sans">
      {/* Banner */}
      <div
        className={`${getBannerStyle()} rounded-[2.5rem] p-8 md:p-14 shadow-2xl relative overflow-hidden transition-all duration-700`}
      >
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 opacity-10 pointer-events-none">
          <BookOpen className="w-[26rem] h-[26rem]" />
        </div>
        <div className="max-w-2xl relative z-10 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full text-xs font-bold bg-white/15 backdrop-blur-md border border-white/30 text-white">
              <Sparkles className="w-3.5 h-3.5 text-[#C19A6B]" />
              <span>
                Welcome, {currentUser.name.split(' (')[0]} •{' '}
                {selectedGenre === 'All' ? 'All Genres' : selectedGenre}
              </span>
            </span>
            {currentUser.studentId && (
              <span className="px-3 py-1.5 rounded-full text-[11px] font-mono font-bold bg-[#C19A6B]/20 border border-[#C19A6B]/40 text-[#F5F2EC]">
                {currentUser.studentId}
                {currentUser.department ? ` • ${currentUser.department}` : ''}
                {currentUser.semester ? ` • Sem ${currentUser.semester}` : ''}
              </span>
            )}
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.15]">
            {selectedGenre === 'Mystery/Thriller'
              ? 'Unravel chilling secrets and gripping suspense.'
              : selectedGenre === 'Anime'
              ? 'Immerse yourself in legendary animation worlds.'
              : selectedGenre === 'Manga'
              ? 'Experience authentic tankobon stories.'
              : selectedGenre === 'Academic'
              ? 'Master your semester with verified coursework.'
              : 'Give your books a second chapter on campus.'}
          </h2>
          <p className="text-sm md:text-base leading-relaxed opacity-95 italic font-medium">
            Every volume is inspected by campus librarians and staged at verified KSIT pickup zones for peer-to-peer borrowing and swapping.
          </p>
          <div className="pt-1">
            <button
              onClick={onNavigateShare}
              className="bg-[#C19A6B] hover:bg-[#B38A5C] text-[#221814] px-6 py-3.5 rounded-2xl text-xs font-bold shadow-lg transition-all flex items-center space-x-2 uppercase tracking-wider"
            >
              <span>Share Your Book</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Search & Genre Switcher */}
      <div className="space-y-5">
        <div className="relative max-w-2xl mx-auto">
          <Search className="absolute left-5 top-4 w-5 h-5 opacity-60 text-[#3E2723]" />
          <input
            type="text"
            placeholder="Search by title, author, genre, ISBN, subject, or pickup zone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full border-2 rounded-3xl pl-14 pr-6 py-3.5 text-sm font-semibold focus:outline-none focus:ring-2 shadow-md transition-all ${
              isDarkTheme
                ? 'bg-white/10 border-white/25 text-white placeholder-white/60'
                : 'bg-white border-[#8C6D53] text-[#221814] placeholder-[#5C4A3E]'
            }`}
          />
        </div>

        {/* Genre Chips */}
        <div className="flex items-center space-x-2.5 overflow-x-auto pb-2 pt-1 justify-start md:justify-center">
          {GENRES.map((genreItem) => {
            const Icon = genreItem.icon;
            const isSelected = selectedGenre === genreItem.id;
            return (
              <button
                key={genreItem.id}
                onClick={() => setSelectedGenre(genreItem.id)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 shadow-sm shrink-0 border ${
                  isSelected
                    ? genreItem.id === 'Anime'
                      ? 'bg-purple-800 text-white border-purple-500'
                      : genreItem.id === 'Mystery/Thriller'
                      ? 'bg-red-900 text-white border-red-600'
                      : genreItem.id === 'Manga'
                      ? 'bg-pink-900 text-white border-pink-600'
                      : 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                    : isDarkTheme
                    ? 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    : 'bg-white text-[#221814] border-[#8C6D53]/50 hover:bg-[#EFE8DC]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#C19A6B] shrink-0" />
                <span>{genreItem.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Masonry Book Grid */}
      <div
        className={`p-6 md:p-8 rounded-[2.5rem] transition-all duration-500 border-2 ${
          isDarkTheme
            ? 'bg-white/5 border-white/15 text-white'
            : 'bg-[#EFE8DC]/80 border-[#8C6D53]/40 text-[#221814]'
        }`}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-extrabold tracking-tight">
              {selectedGenre === 'All' ? 'Campus Catalogue' : `${selectedGenre} Collection`}
            </h3>
            <p className="text-xs opacity-80 italic font-semibold">
              Librarian-verified volumes ready for on-campus pickup.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {isLoading && (
              <span className="text-xs px-3 py-1.5 rounded-full bg-white/80 text-[#2C1810] font-bold flex items-center space-x-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Syncing DB...</span>
              </span>
            )}
            <span className="text-xs sm:text-sm px-4 py-1.5 rounded-full bg-[#3E2723] text-[#F5F2EC] font-bold shadow-sm">
              {filteredBooks.length} Books
            </span>
          </div>
        </div>

        {loadError && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-950/15 border border-amber-900/30 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
            <span>{loadError}</span>
            {onQueryDatabase && (
              <button
                type="button"
                onClick={() => onQueryDatabase(selectedGenre, searchQuery)}
                className="px-3 py-1 rounded-xl bg-[#3E2723] text-[#F5F2EC] text-xs font-bold shrink-0"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {filteredBooks.length === 0 ? (
          <div className="border-2 border-dashed border-[#8C6D53]/50 rounded-3xl p-16 text-center space-y-3 opacity-90 bg-white/10">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto bg-[#3E2723] text-[#C19A6B]">
              <BookOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold">No volumes match that filter</h3>
            <p className="text-xs italic font-semibold opacity-80">
              Try another search term, or post a Book Bounty in Explore!
            </p>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
            {filteredBooks.map((book) => {
              const isWishlisted = wishlist.includes(book.id);
              return (
                <div
                  key={book.id}
                  onClick={() => onInspectBook(book)}
                  className={`break-inside-avoid rounded-[2rem] overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer group flex flex-col relative border-2 ${
                    isDarkTheme
                      ? 'bg-[#1D1824] border-white/20 text-white'
                      : 'bg-white border-[#8C6D53]/50 text-[#221814]'
                  }`}
                >
                  <div
                    className={`w-full ${
                      book.aspectRatio || 'aspect-[3/4]'
                    } overflow-hidden relative flex items-center justify-center bg-[#2C221E]/10`}
                  >
                    <img
                      src={book.processedImage}
                      alt={book.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = '1';
                          img.src = COVER_FALLBACK_SVG;
                        }
                      }}
                    />
                    <div className="absolute top-3 left-3 bg-[#221814]/90 backdrop-blur-md text-[#F5F2EC] text-[10px] font-extrabold px-2.5 py-1 rounded-xl border border-[#8C6D53]/40 shadow-md">
                      {book.availability}
                    </div>
                    <button
                      onClick={(e) => toggleWishlist(book.id, e)}
                      className="absolute top-3 right-3 p-2 rounded-xl bg-white/95 text-black shadow-md transition-all"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted ? 'text-[#C19A6B] fill-[#C19A6B]' : 'text-gray-700'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                      <span>{book.lendingMode || 'Semester Loan'}</span>
                      <span className="text-[#C19A6B]">{book.genre}</span>
                    </div>
                    <div>
                      <h3 className="text-base font-black group-hover:text-[#C19A6B] transition-colors line-clamp-1">
                        {book.title}
                      </h3>
                      <p className="text-xs sm:text-sm line-clamp-1 font-medium opacity-85">
                        by {book.author}
                      </p>
                      {(book.publishedDate || book.isbn) && (
                        <p className="text-[11px] opacity-70 truncate mt-0.5 font-mono">
                          {[book.publishedDate, book.isbn ? `ISBN ${book.isbn}` : null]
                            .filter(Boolean)
                            .join(' • ')}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-current/15 flex items-center justify-between text-[11px]">
                      <span
                        className="px-2 py-0.5 rounded-lg truncate max-w-[140px] font-bold bg-[#C19A6B]/15 text-[10px]"
                        title={book.condition}
                      >
                        {book.condition}
                      </span>
                      <span className="font-extrabold flex items-center space-x-0.5">
                        <span>Inspect</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   5. EXPLORE & CAMPUS BOOK BOUNTIES VIEW
   ========================================================= */
function ExploreView({
  books,
  bounties,
  currentUser,
  wishlist,
  toggleWishlist,
  onInspectBook,
  onCreateBounty,
  onFulfillBounty,
}: {
  books: BookItem[];
  bounties: BookBounty[];
  currentUser: UserSession;
  wishlist: string[];
  toggleWishlist: (id: string, e?: React.MouseEvent) => void;
  onInspectBook: (b: BookItem) => void;
  onCreateBounty: (b: Omit<BookBounty, 'id' | 'requestedBy' | 'requesterEmail' | 'createdAt' | 'status'>) => void;
  onFulfillBounty: (b: BookBounty) => void;
}) {
  const [subTab, setSubTab] = useState<'catalog' | 'bounties'>('catalog');
  const [q, setQ] = useState('');
  const [genreFilter, setGenreFilter] = useState('All');
  const [availFilter, setAvailFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'title'>('newest');

  // Bounty form
  const [bTitle, setBTitle] = useState('');
  const [bAuthor, setBAuthor] = useState('');
  const [bGenre, setBGenre] = useState('Academic');
  const [bSem, setBSem] = useState('4th Sem CSE');
  const [bOffer, setBOffer] = useState('');
  const [bUrgent, setBUrgent] = useState(true);

  const approvedBooks = books
    .filter((b) => b.status === 'Approved')
    .filter((b) => {
      if (q && !matchesBookQuery(b, q)) return false;
      if (genreFilter !== 'All' && b.genre !== genreFilter) return false;
      if (availFilter !== 'All' && b.availability !== availFilter) return false;
      return true;
    })
    .sort((a, b) =>
      sortBy === 'title'
        ? a.title.localeCompare(b.title)
        : b.uploadDate.localeCompare(a.uploadDate)
    );

  const handlePostBounty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    onCreateBounty({
      title: bTitle.trim(),
      authorOrSubject: bAuthor.trim() || 'Any Campus Edition',
      genre: bGenre,
      semesterOrDept: bSem.trim() || 'Campus Wide',
      rewardOffer: bOffer.trim() || 'Happy to return after semester exams',
      urgent: bUrgent,
    });
    setBTitle('');
    setBAuthor('');
    setBOffer('');
  };

  return (
    <div className="space-y-8 font-sans text-[#1E1410]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E2723]">
            Campus Discovery & Peer Requests
          </span>
          <h2 className="text-4xl font-extrabold">Explore & Book Bounties</h2>
          <p className="text-sm opacity-85 italic font-medium">
            Filter every verified volume on campus or request a textbook you need for upcoming classes.
          </p>
        </div>

        <div className="flex items-center space-x-1.5 bg-[#EFE8DC] p-1.5 rounded-2xl border border-[#8C6D53]/40 w-fit">
          <button
            onClick={() => setSubTab('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === 'catalog' ? 'bg-[#3E2723] text-[#F5F2EC] shadow' : 'opacity-75'
            }`}
          >
            Full Archive ({approvedBooks.length})
          </button>
          <button
            onClick={() => setSubTab('bounties')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === 'bounties' ? 'bg-[#3E2723] text-[#F5F2EC] shadow' : 'opacity-75'
            }`}
          >
            Wanted Bounties ({bounties.filter((b) => b.status === 'Open').length})
          </button>
        </div>
      </div>

      {subTab === 'catalog' ? (
        <>
          {/* Filter Bar */}
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-sm">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 w-4 h-4 opacity-55" />
              <input
                type="text"
                placeholder="Search title, author, ISBN, subject, zone..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl pl-10 pr-3 py-2 text-xs font-semibold"
              />
            </div>
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
            >
              {GENRES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
            <select
              value={availFilter}
              onChange={(e) => setAvailFilter(e.target.value)}
              className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
            >
              <option value="All">All Availability</option>
              <option value="Available">Available Now</option>
              <option value="Reserved">Reserved</option>
              <option value="Exchanged">Exchanged</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'title')}
              className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
            >
              <option value="newest">Sort: Newest Added</option>
              <option value="title">Sort: Title (A–Z)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {approvedBooks.map((book) => {
              const isWishlisted = wishlist.includes(book.id);
              return (
                <div
                  key={book.id}
                  onClick={() => onInspectBook(book)}
                  className="bg-white border-2 border-[#8C6D53]/40 rounded-[2rem] overflow-hidden shadow-md hover:shadow-xl transition-all cursor-pointer group flex flex-col"
                >
                  <div className="w-full aspect-[3/4] relative overflow-hidden bg-[#2C221E]/10">
                    <img
                      src={book.processedImage}
                      alt={book.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = '1';
                          img.src = COVER_FALLBACK_SVG;
                        }
                      }}
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-[#221814]/85 text-[#F5F2EC] text-[10px] font-bold">
                      {book.availability}
                    </span>
                    <button
                      onClick={(e) => toggleWishlist(book.id, e)}
                      className="absolute top-3 right-3 p-2 rounded-xl bg-white/95 text-black shadow-md"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted ? 'text-[#C19A6B] fill-[#C19A6B]' : 'text-gray-700'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="p-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#3E2723]">
                      {book.genre} • {book.lendingMode || 'Loan'}
                    </span>
                    <h3 className="text-sm font-extrabold line-clamp-1">{book.title}</h3>
                    <p className="text-xs opacity-80 italic font-medium">by {book.author}</p>
                    <p className="text-[11px] opacity-65 truncate pt-1">
                      Pickup: {book.pickupZone || 'Central Library'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Post a Bounty */}
          <form
            onSubmit={handlePostBounty}
            className="bg-white border-2 border-[#8C6D53]/45 rounded-[2rem] p-6 shadow-xl space-y-4 h-fit"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#3E2723]">
                Campus Request Board
              </span>
              <h3 className="text-xl font-extrabold">Post a Book Bounty</h3>
              <p className="text-xs opacity-80 italic">
                Can’t find a textbook or manga? Ask the 100+ scholars on campus!
              </p>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase mb-1">Book Title</label>
              <input
                type="text"
                required
                placeholder="E.g., Computer Networks - Tanenbaum"
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase mb-1">
                Author / Edition
              </label>
              <input
                type="text"
                placeholder="E.g., 5th Edition"
                value={bAuthor}
                onChange={(e) => setBAuthor(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase mb-1">Genre</label>
                <select
                  value={bGenre}
                  onChange={(e) => setBGenre(e.target.value)}
                  className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
                >
                  {GENRES.filter((g) => g.id !== 'All').map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase mb-1">
                  Semester / Club
                </label>
                <input
                  type="text"
                  value={bSem}
                  onChange={(e) => setBSem(e.target.value)}
                  className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase mb-1">
                Swap Offer / Thank You
              </label>
              <input
                type="text"
                placeholder="E.g., Swap with DBMS book or Canteen coffee"
                value={bOffer}
                onChange={(e) => setBOffer(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-xs font-semibold"
              />
            </div>
            <label className="flex items-center space-x-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={bUrgent}
                onChange={(e) => setBUrgent(e.target.checked)}
              />
              <span>Mark as Urgent (Exam / Lab Prep)</span>
            </label>
            <button
              type="submit"
              className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-3 rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md"
            >
              Broadcast Campus Bounty
            </button>
          </form>

          {/* Active Bounties List */}
          <div className="lg:col-span-2 space-y-4">
            {bounties.map((bounty) => (
              <div
                key={bounty.id}
                className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EFE8DC] text-[#3E2723]">
                      {bounty.genre}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF6ED] border border-[#8C6D53]/30">
                      {bounty.semesterOrDept}
                    </span>
                    {bounty.urgent && bounty.status === 'Open' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-950/15 text-red-900">
                        Urgent Need
                      </span>
                    )}
                    {bounty.status === 'Fulfilled' && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/15 text-emerald-900">
                        Fulfilled ✓
                      </span>
                    )}
                  </div>
                  <h4 className="text-lg font-extrabold">{bounty.title}</h4>
                  <p className="text-xs italic opacity-80">{bounty.authorOrSubject}</p>
                  <p className="text-xs font-semibold text-[#3E2723]">
                    Offer: "{bounty.rewardOffer}" • Requested by {bounty.requestedBy}
                  </p>
                </div>

                {bounty.status === 'Open' && bounty.requesterEmail !== currentUser.email && (
                  <button
                    onClick={() => onFulfillBounty(bounty)}
                    className="bg-[#C19A6B] hover:bg-[#B38A5C] text-[#221814] px-5 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider shadow-md shrink-0 flex items-center space-x-1.5"
                  >
                    <span>I Have This Copy</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   6. MY SHELF VIEW (Shared, Requests + PINs, Wishlist, Reading)
   ========================================================= */
function MyShelfView({
  currentUser,
  books,
  exchanges,
  wishlist,
  readingProgress,
  toggleWishlist,
  onInspectBook,
  onApproveIncoming,
  onDeclineIncoming,
  onDeleteMyBook,
  onUpdateProgress,
  onReturnToPool,
}: {
  currentUser: UserSession;
  books: BookItem[];
  exchanges: ExchangeRequest[];
  wishlist: string[];
  readingProgress: Record<string, number>;
  toggleWishlist: (id: string, e?: React.MouseEvent) => void;
  onInspectBook: (b: BookItem) => void;
  onApproveIncoming: (reqId: string) => void;
  onDeclineIncoming: (reqId: string) => void;
  onDeleteMyBook: (bookId: string) => void;
  onUpdateProgress: (bookId: string, pct: number) => void;
  onReturnToPool: (bookId: string) => void;
}) {
  const [shelfTab, setShelfTab] = useState<'shared' | 'requests' | 'wishlist' | 'reading'>(
    'shared'
  );

  const myShared = books.filter(
    (b) => b.studentEmail === currentUser.email || b.student === currentUser.name
  );
  const myOutgoing = exchanges.filter((e) => e.requesterEmail === currentUser.email);
  const myIncoming = exchanges.filter((e) => e.ownerEmail === currentUser.email);
  const wishlistBooks = books.filter((b) => wishlist.includes(b.id));
  const currentlyReading = exchanges.filter(
    (e) => e.requesterEmail === currentUser.email && e.status === 'Completed'
  );

  return (
    <div className="space-y-8 font-sans text-[#1E1410]">
      <div className="border-2 border-[#8C6D53]/40 rounded-[2.5rem] p-7 md:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E2723]">
            Personal Campus Study
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold">My Shelf & Handovers</h2>
          <p className="text-sm opacity-85 italic font-medium">
            Track librarian review feedback, pickup PINs, incoming borrow requests, and reading progress.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-bold">
            <span className="px-3 py-1 rounded-full bg-[#EFE8DC] text-[#3E2723] border border-[#8C6D53]/30">
              {currentUser.name}
            </span>
            {currentUser.studentId && (
              <span className="px-3 py-1 rounded-full bg-[#FAF6ED] font-mono border border-[#8C6D53]/30">
                USN: {currentUser.studentId}
              </span>
            )}
            {currentUser.department && (
              <span className="px-3 py-1 rounded-full bg-[#FAF6ED] border border-[#8C6D53]/30">
                {currentUser.department}
              </span>
            )}
            {currentUser.semester && (
              <span className="px-3 py-1 rounded-full bg-[#FAF6ED] border border-[#8C6D53]/30">
                Sem {currentUser.semester}
              </span>
            )}
            {currentUser.arrears !== undefined && (
              <span className="px-3 py-1 rounded-full bg-[#FAF6ED] border border-[#8C6D53]/30">
                Arrears: {currentUser.arrears}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border-2 border-[#8C6D53]/40 bg-[#FAF6ED]">
          {[
            { id: 'shared', label: 'My Shared', count: myShared.length },
            {
              id: 'requests',
              label: 'Requests & PINs',
              count: myOutgoing.length + myIncoming.length,
            },
            { id: 'wishlist', label: 'Wishlist', count: wishlistBooks.length },
            { id: 'reading', label: 'Reading', count: currentlyReading.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setShelfTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                shelfTab === tab.id
                  ? 'bg-[#3E2723] text-[#F5F2EC] shadow-md font-extrabold'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {shelfTab === 'shared' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myShared.length === 0 ? (
            <div className="col-span-full bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-12 text-center opacity-80 italic">
              You haven’t shared a book yet. Click "Share a Book" to list your first volume!
            </div>
          ) : (
            myShared.map((book) => (
              <div
                key={book.id}
                onClick={() => onInspectBook(book)}
                className="border-2 border-[#8C6D53]/40 rounded-[2rem] p-5 shadow-md space-y-4 cursor-pointer hover:shadow-xl transition-all bg-white flex flex-col justify-between"
              >
                <div className="flex items-start space-x-4">
                  <img
                    src={book.processedImage}
                    alt=""
                    className="w-16 h-22 object-cover rounded-xl border border-[#8C6D53]/40 shrink-0"
                  />
                  <div className="space-y-1 flex-1 min-w-0">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        book.status === 'Approved'
                          ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                          : book.status === 'Rejected'
                          ? 'bg-red-950/15 text-red-900 border-red-900/30'
                          : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                      }`}
                    >
                      {book.status}
                    </span>
                    <h3 className="text-sm font-extrabold line-clamp-1">{book.title}</h3>
                    <p className="text-xs opacity-75 italic">{book.author}</p>
                    {book.adminNotes && (
                      <p className="text-[11px] bg-[#FAF6ED] p-2 rounded-xl border border-[#8C6D53]/25 italic mt-1">
                        Librarian Note: "{book.adminNotes}"
                      </p>
                    )}
                  </div>
                </div>
                <div className="pt-3 border-t border-[#8C6D53]/25 flex items-center justify-between text-xs font-semibold">
                  <span className="font-extrabold text-[#3E2723]">{book.availability}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteMyBook(book.id);
                    }}
                    className="p-1.5 rounded-lg text-red-900 hover:bg-red-950/10"
                    title="Remove listing"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {shelfTab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Outgoing Requests */}
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-4 shadow-md">
            <h3 className="text-lg font-extrabold">My Borrow Requests & Pickup PINs</h3>
            {myOutgoing.length === 0 ? (
              <p className="text-xs italic opacity-75 py-6 text-center">
                No outgoing requests yet. Open any book in the Catalogue to request it!
              </p>
            ) : (
              myOutgoing.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm">{req.bookTitle}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        req.status === 'Completed' || req.status === 'Approved for Pickup'
                          ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                          : req.status === 'Declined'
                          ? 'bg-red-950/15 text-red-900 border-red-900/30'
                          : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs opacity-80">
                    Owner: {req.ownerName} • {req.pickupZone}
                  </p>
                  {req.pickupPin && req.status === 'Approved for Pickup' && (
                    <div className="bg-[#3E2723] text-[#F5F2EC] rounded-xl p-3 flex items-center justify-between text-xs">
                      <span className="flex items-center space-x-1.5 font-bold">
                        <KeyRound className="w-4 h-4 text-[#C19A6B]" />
                        <span>Present this Handover PIN at Desk:</span>
                      </span>
                      <span className="font-mono text-base font-extrabold tracking-widest text-[#C19A6B]">
                        #{req.pickupPin}
                      </span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Incoming Requests for Owner */}
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-4 shadow-md">
            <h3 className="text-lg font-extrabold">Incoming Requests for My Books</h3>
            {myIncoming.length === 0 ? (
              <p className="text-xs italic opacity-75 py-6 text-center">
                No classmates have requested your books yet.
              </p>
            ) : (
              myIncoming.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm">{req.bookTitle}</div>
                      <div className="text-xs opacity-80">
                        Requested by <strong>{req.requesterName}</strong> ({req.exchangeType})
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#8C6D53]/30">
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs italic opacity-80">"{req.note}"</p>
                  <div className="text-[11px] opacity-75">
                    Spot: {req.pickupZone} • {req.preferredSlot}
                  </div>

                  {req.status === 'Pending' && (
                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        onClick={() => onApproveIncoming(req.id)}
                        className="flex-1 bg-[#3E2723] text-[#F5F2EC] py-2 rounded-xl text-xs font-bold"
                      >
                        Accept & Generate Pickup PIN
                      </button>
                      <button
                        onClick={() => onDeclineIncoming(req.id)}
                        className="px-3 py-2 rounded-xl border border-red-900/35 text-red-900 text-xs font-bold"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {shelfTab === 'wishlist' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {wishlistBooks.length === 0 ? (
            <div className="col-span-full bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-12 text-center opacity-80 italic">
              Your wishlist is empty. Tap the heart icon on any volume to bookmark it.
            </div>
          ) : (
            wishlistBooks.map((book) => (
              <div
                key={book.id}
                onClick={() => onInspectBook(book)}
                className="border-2 border-[#8C6D53]/40 rounded-[2rem] p-5 shadow-md space-y-4 cursor-pointer hover:shadow-xl transition-all bg-white"
              >
                <div className="flex items-center space-x-4">
                  <img
                    src={book.processedImage}
                    alt=""
                    className="w-16 h-20 object-cover rounded-xl border border-[#8C6D53]/40"
                  />
                  <div className="space-y-1 flex-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase text-[#3E2723]">
                      {book.genre}
                    </span>
                    <h3 className="text-sm font-extrabold line-clamp-1">{book.title}</h3>
                    <p className="text-xs opacity-75 italic">{book.author}</p>
                  </div>
                  <button
                    onClick={(e) => toggleWishlist(book.id, e)}
                    className="p-2 text-[#C19A6B]"
                  >
                    <Heart className="w-5 h-5 fill-[#C19A6B]" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {shelfTab === 'reading' && (
        <div className="space-y-4">
          {currentlyReading.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-12 text-center opacity-80 italic">
              Books you pick up from a campus handover appear here with reading progress tracking.
            </div>
          ) : (
            currentlyReading.map((item) => {
              const pct = readingProgress[item.bookId] ?? 25;
              return (
                <div
                  key={item.id}
                  className="border-2 border-[#8C6D53]/40 rounded-[2rem] p-6 bg-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex items-center space-x-5">
                    <img
                      src={item.bookImage}
                      alt=""
                      className="w-20 h-28 object-cover rounded-2xl border border-[#8C6D53]/40"
                    />
                    <div className="space-y-1.5">
                      <span className="px-3 py-0.5 bg-emerald-950/15 text-emerald-900 rounded-full text-[10px] font-bold border border-emerald-900/25">
                        Active Borrow • {item.pickupZone}
                      </span>
                      <h3 className="text-xl font-extrabold">{item.bookTitle}</h3>
                      <p className="text-xs opacity-80 italic">
                        by {item.bookAuthor} • Owner: {item.ownerName}
                      </p>
                      <div className="pt-2 flex items-center space-x-3">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={pct}
                          onChange={(e) =>
                            onUpdateProgress(item.bookId, Number(e.target.value))
                          }
                          className="w-40 accent-[#3E2723]"
                        />
                        <span className="text-xs font-extrabold">{pct}% read</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onReturnToPool(item.bookId)}
                    className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-5 py-3 rounded-2xl text-xs font-bold shrink-0"
                  >
                    Mark Finished & Pass On
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   7. READING SALON & LIBRARIAN NOTICEBOARD
   ========================================================= */
function ReadingSalonView({
  currentUser,
  posts,
  announcements,
  onAddPost,
  onToggleLike,
  onAddComment,
  onToggleRsvp,
}: {
  currentUser: UserSession;
  posts: SalonPost[];
  announcements: CampusAnnouncement[];
  onAddPost: (p: SalonPost) => void;
  onToggleLike: (id: number) => void;
  onAddComment: (id: number, text: string) => void;
  onToggleRsvp: (id: number) => void;
}) {
  const [newPost, setNewPost] = useState('');
  const [postTag, setPostTag] = useState<SalonPost['tag']>('Review');
  const [eventSpot, setEventSpot] = useState('');
  const [expandedPost, setExpandedPost] = useState<number | null>(1);
  const [replyInputs, setReplyInputs] = useState<Record<number, string>>({});

  const sortedAnnouncements = [...announcements].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned)
  );

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.trim()) return;
    onAddPost({
      id: Date.now(),
      author: currentUser.name,
      avatar:
        'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200',
      time: 'Just now',
      tag: postTag,
      content: newPost.trim(),
      likes: 1,
      likedByMe: true,
      comments: [],
      eventSpot: postTag === 'Study Circle' ? eventSpot || CAMPUS_PICKUP_ZONES[0] : undefined,
      rsvpCount: postTag === 'Study Circle' ? 1 : undefined,
      rsvpedByMe: postTag === 'Study Circle' ? true : undefined,
    });
    setNewPost('');
    setEventSpot('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 font-sans text-[#1E1410]">
      {/* Official Librarian Notices */}
      {sortedAnnouncements.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center space-x-2 text-xs font-extrabold uppercase tracking-[0.2em] text-[#3E2723]">
            <Megaphone className="w-4 h-4 text-[#8C6D53]" />
            <span>Official Campus Bulletins</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className={`rounded-3xl p-5 border-2 shadow-md space-y-2 ${
                  ann.pinned
                    ? 'bg-[#3E2723] text-[#F5F2EC] border-[#8C6D53]'
                    : 'bg-[#EFE8DC] text-[#221814] border-[#8C6D53]/45'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                  <span
                    className={`px-2.5 py-0.5 rounded-full ${
                      ann.pinned ? 'bg-[#C19A6B] text-[#221814]' : 'bg-white text-[#3E2723]'
                    }`}
                  >
                    {ann.category}
                  </span>
                  <span className="opacity-75">{ann.publishedAt}</span>
                </div>
                <h4 className="font-extrabold text-base">{ann.title}</h4>
                <p className="text-xs opacity-90 leading-relaxed">{ann.message}</p>
                <div className="text-[11px] opacity-80 flex items-center space-x-1 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#C19A6B]" />
                  <span>{ann.location}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleCreatePost}
        className="border-2 border-[#8C6D53]/40 rounded-[2rem] p-6 bg-white shadow-xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xl font-extrabold">The Reading Salon</h3>
          <div className="flex flex-wrap gap-1.5">
            {(['Review', 'Study Circle', 'Exam Prep', 'Book Swap'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPostTag(t)}
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  postTag === t
                    ? 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                    : 'bg-[#FAF6ED] border-[#8C6D53]/35'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          placeholder="Share a book review, host a study circle at the library, or propose a swap..."
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
          className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-2xl p-4 text-sm font-semibold focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
        />

        {postTag === 'Study Circle' && (
          <input
            type="text"
            placeholder="Meetup Spot & Time (e.g., Central Library Desk • Sat 11 AM)"
            value={eventSpot}
            onChange={(e) => setEventSpot(e.target.value)}
            className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-4 py-2 text-xs font-semibold"
          />
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md"
          >
            Publish to Salon
          </button>
        </div>
      </form>

      {/* Posts Feed */}
      <div className="space-y-5">
        {posts.map((post) => {
          const isExpanded = expandedPost === post.id;
          return (
            <div
              key={post.id}
              className="border-2 border-[#8C6D53]/40 rounded-[2rem] p-6 bg-white shadow-lg space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center space-x-3">
                  <img
                    src={post.avatar}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover border-2 border-[#8C6D53]/50"
                  />
                  <div>
                    <div className="font-extrabold text-sm">{post.author}</div>
                    <div className="text-[10px] opacity-70 italic">{post.time}</div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EFE8DC] text-xs font-bold text-[#3E2723]">
                  {post.tag}
                </span>
              </div>

              <p className="text-sm leading-relaxed font-medium">{post.content}</p>

              {post.eventSpot && (
                <div className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-bold flex items-center space-x-1.5">
                    <MapPin className="w-4 h-4 text-[#8C6D53]" />
                    <span>{post.eventSpot}</span>
                  </span>
                  <button
                    onClick={() => onToggleRsvp(post.id)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold transition-all ${
                      post.rsvpedByMe
                        ? 'bg-emerald-800 text-white'
                        : 'bg-[#3E2723] text-[#F5F2EC]'
                    }`}
                  >
                    {post.rsvpedByMe
                      ? `Going (${post.rsvpCount || 1}) ✓`
                      : `Join Circle (${post.rsvpCount || 0})`}
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-[#8C6D53]/25 flex items-center space-x-6 text-xs font-bold">
                <button
                  onClick={() => onToggleLike(post.id)}
                  className="flex items-center space-x-1.5 hover:text-[#3E2723]"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      post.likedByMe ? 'text-[#C19A6B] fill-[#C19A6B]' : 'text-[#8C6D53]'
                    }`}
                  />
                  <span>{post.likes} Likes</span>
                </button>
                <button
                  onClick={() => setExpandedPost(isExpanded ? null : post.id)}
                  className="flex items-center space-x-1.5 hover:text-[#3E2723]"
                >
                  <MessageSquare className="w-4 h-4 text-[#8C6D53]" />
                  <span>{post.comments.length} Replies</span>
                </button>
              </div>

              {isExpanded && (
                <div className="pt-3 space-y-3 border-t border-[#8C6D53]/20">
                  {post.comments.map((c) => (
                    <div
                      key={c.id}
                      className="bg-[#FAF6ED] rounded-2xl p-3 text-xs space-y-0.5 border border-[#8C6D53]/25"
                    >
                      <div className="flex justify-between">
                        <span className="font-extrabold">{c.author}</span>
                        <span className="text-[10px] opacity-65">{c.time}</span>
                      </div>
                      <p className="opacity-90">{c.text}</p>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = replyInputs[post.id]?.trim();
                      if (!val) return;
                      onAddComment(post.id, val);
                      setReplyInputs((prev) => ({ ...prev, [post.id]: '' }));
                    }}
                    className="flex items-center space-x-2"
                  >
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyInputs[post.id] || ''}
                      onChange={(e) =>
                        setReplyInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      className="flex-1 bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2 text-xs font-semibold"
                    />
                    <button
                      type="submit"
                      className="bg-[#3E2723] text-[#F5F2EC] px-4 py-2 rounded-xl text-xs font-bold"
                    >
                      Reply
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================
   8. SHARE A BOOK & AI COVER PIPELINE VIEW
   ========================================================= */
function ShareBookView({
  currentUser,
  selectedGenre,
  prefillBounty,
  defaultPickupZone,
  onBookSubmitted,
}: {
  currentUser: UserSession;
  selectedGenre: string;
  prefillBounty: BookBounty | null;
  defaultPickupZone: string;
  onBookSubmitted: (b: BookItem, fulfilledBountyId?: string) => void;
}) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState(prefillBounty?.title || '');
  const [author, setAuthor] = useState(prefillBounty?.authorOrSubject || '');
  const [genre, setGenre] = useState(
    prefillBounty?.genre || (selectedGenre === 'All' ? 'Novel' : selectedGenre)
  );
  const [condition, setCondition] = useState('Good (Minor wear)');
  const [pickupZone, setPickupZone] = useState(defaultPickupZone);
  const [lendingMode, setLendingMode] = useState<LendingMode>('Semester Loan');
  const [semesterTag, setSemesterTag] = useState(prefillBounty?.semesterOrDept || '');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isbn, setIsbn] = useState('');
  const [isbn10, setIsbn10] = useState<string | undefined>(undefined);
  const [isbn13, setIsbn13] = useState<string | undefined>(undefined);
  const [publisher, setPublisher] = useState<string | undefined>(undefined);
  const [publishedDate, setPublishedDate] = useState<string | undefined>(undefined);
  const [pageCount, setPageCount] = useState<number | undefined>(undefined);
  const [language, setLanguage] = useState<string | undefined>(undefined);
  const [subjects, setSubjects] = useState<string[] | undefined>(undefined);
  const [source, setSource] = useState<string | undefined>(undefined);
  const [externalId, setExternalId] = useState<string | undefined>(undefined);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<RealBookLookupResult[]>([]);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleBookLookup = async () => {
    const q = lookupQuery.trim() || title.trim();
    if (!q) return;
    setIsLookingUp(true);
    setLookupError(null);
    const { results, error } = await searchPublishedBooks(q);
    setIsLookingUp(false);
    if (error) {
      setLookupError(error);
      setLookupResults([]);
    } else if (results.length === 0) {
      setLookupError('No matching published books found. You can still enter details manually.');
      setLookupResults([]);
    } else {
      setLookupResults(results);
    }
  };

  const applyLookupResult = (r: RealBookLookupResult) => {
    setTitle(r.title);
    setAuthor(r.author);
    if (r.suggestedGenre) setGenre(r.suggestedGenre);
    if (r.description && !description.trim()) setDescription(r.description);
    setIsbn(r.isbn || '');
    setIsbn10(r.isbn10);
    setIsbn13(r.isbn13);
    setPublisher(r.publisher);
    setPublishedDate(r.publishedDate);
    setPageCount(r.pageCount);
    setLanguage(r.language);
    setSubjects(r.subjects);
    setSource(r.source);
    setExternalId(r.externalId);
    setLookupResults([]);
  };

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState(0);

  const pipelineSteps = [
    'Preserving raw student photo for librarian audit...',
    'Detecting book edges & isolating desk background...',
    'Straightening perspective & framing portrait card...',
    'Balancing exposure while preserving physical wear...',
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const simulatePipelineAndNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1 && !previewUrl) return;
    if (step === 2) {
      if (!title.trim() || !author.trim()) return;
      setIsProcessing(true);
      setProcessingStage(0);
      let current = 0;
      const interval = setInterval(() => {
        current++;
        if (current < pipelineSteps.length) {
          setProcessingStage(current);
        } else {
          clearInterval(interval);
          setIsProcessing(false);
          setStep(3);
        }
      }, 500);
      return;
    }
    if (step < 3) setStep(step + 1);
  };

  const finalSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    let finalImageUrl = previewUrl || COVER_FALLBACK_SVG;

    if (selectedFile && supabaseService.isConfigured()) {
      try {
        finalImageUrl = await supabaseService.uploadBookCover(selectedFile);
      } catch {
        // fallback to local preview URL
      }
    }

    const newBook: BookItem = {
      id: `ALM-2026-${Math.floor(Math.random() * 9000) + 1000}`,
      title: title.trim(),
      author: author.trim(),
      category: genre,
      genre,
      condition,
      availability: 'Available',
      originalImage: finalImageUrl,
      processedImage: finalImageUrl,
      status: 'Pending Review',
      uploadDate: new Date().toISOString().split('T')[0],
      student: currentUser.name,
      studentEmail: currentUser.email,
      pickupZone,
      lendingMode,
      semesterTag: semesterTag.trim() || undefined,
      description:
        description.trim() ||
        'Shared via ALMANAK campus circulation. Ready for desk pickup.',
      isbn: isbn.trim() || isbn13 || isbn10 || undefined,
      isbn10,
      isbn13,
      publisher,
      publishedDate,
      pageCount,
      language,
      subjects,
      source: source || 'Student Upload',
      externalId,
      processingLog: {
        detected: true,
        backgroundRemoved: true,
        perspectiveCorrected: true,
        cropped: true,
        enhanced: true,
        damagePreserved: true,
        confidence: '98.1%',
      },
      aspectRatio: 'aspect-[3/4]',
    };

    if (supabaseService.isConfigured()) {
      const insertRes = await supabaseService.insertBook(newBook);
      if (insertRes.duplicate) {
        setIsSubmitting(false);
        setSubmitError(insertRes.message || 'This ISBN already exists in the catalogue.');
        return;
      }
    }
    setIsSubmitting(false);
    onBookSubmitted(newBook, prefillBounty?.id);
  };

  return (
    <div className="max-w-2xl mx-auto border-2 border-[#8C6D53]/50 rounded-[2.5rem] p-8 md:p-12 shadow-2xl space-y-8 bg-white font-sans text-[#1E1410]">
      {prefillBounty && (
        <div className="bg-emerald-950/10 border border-emerald-900/30 rounded-2xl p-3.5 text-xs font-bold text-emerald-900">
          Fulfilling Campus Bounty for {prefillBounty.requestedBy}: "{prefillBounty.title}"
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.2em] opacity-80">
          <span>Step {step} of 3</span>
          <span className="text-[#3E2723] font-extrabold">Cover Standardization Active</span>
        </div>
        <h2 className="text-3xl font-extrabold">
          {step === 1 && 'Upload Book Cover Photo'}
          {step === 2 && 'Book Details & Campus Pickup Zone'}
          {step === 3 && 'Preview & Submit for Librarian Audit'}
        </h2>
        <div className="w-full bg-[#3E2723]/10 h-2.5 rounded-full overflow-hidden mt-3">
          <div
            className="bg-[#3E2723] h-full rounded-full transition-all duration-500"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      {isProcessing && (
        <div className="py-12 text-center space-y-6 border-2 border-[#8C6D53]/40 rounded-3xl p-8 bg-[#FAF6ED]">
          <div className="w-16 h-16 bg-[#3E2723] text-[#C19A6B] rounded-3xl flex items-center justify-center mx-auto shadow-xl animate-pulse">
            <Cpu className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold">Preparing Standardized Catalogue Card</h3>
            <p className="text-xs font-bold text-[#3E2723]">{pipelineSteps[processingStage]}</p>
          </div>
        </div>
      )}

      {!isProcessing && step === 1 && (
        <form onSubmit={simulatePipelineAndNext} className="space-y-6">
          <div className="border-2 border-dashed border-[#8C6D53]/60 rounded-3xl p-8 text-center hover:border-[#3E2723] transition-colors relative bg-[#FAF6ED]">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
              required
            />
            {previewUrl ? (
              <div className="flex flex-col items-center space-y-3">
                <img
                  src={previewUrl}
                  alt="Upload preview"
                  className="w-32 h-44 object-cover rounded-2xl shadow-lg border border-[#8C6D53]/40"
                />
                <span className="text-xs font-bold text-[#3E2723]">
                  Photo loaded (Click to replace)
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#3E2723] text-[#C19A6B] flex items-center justify-center shadow-md">
                  <Camera className="w-7 h-7" />
                </div>
                <p className="text-sm font-extrabold">Drag & drop book photo or click to browse</p>
                <p className="text-xs opacity-75 italic">
                  Raw photo is inspected by the librarian before publishing.
                </p>
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={!previewUrl}
            className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-50 text-[#F5F2EC] font-bold py-3.5 rounded-2xl shadow-xl text-xs uppercase tracking-wider"
          >
            Continue to Book Details →
          </button>
        </form>
      )}

      {!isProcessing && step === 2 && (
        <form onSubmit={simulatePipelineAndNext} className="space-y-4">
          <div className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-2xl p-4 space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810]">
              Auto-Fill Verified Details (Google Books / Open Library)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter ISBN-13, ISBN-10, or Book Title..."
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                className="flex-1 bg-white border border-[#8C6D53]/40 rounded-xl px-3.5 py-2 text-sm font-medium"
              />
              <button
                type="button"
                disabled={isLookingUp}
                onClick={handleBookLookup}
                className="px-4 py-2 rounded-xl bg-[#3E2723] text-[#F5F2EC] text-xs font-bold uppercase tracking-wider disabled:opacity-60"
              >
                {isLookingUp ? 'Searching...' : 'Lookup'}
              </button>
            </div>
            {lookupError && <p className="text-xs font-semibold text-amber-900">{lookupError}</p>}
            {lookupResults.length > 0 && (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
                {lookupResults.map((r) => (
                  <button
                    key={`${r.source}-${r.externalId}`}
                    type="button"
                    onClick={() => applyLookupResult(r)}
                    className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-[#EFE8DC] border border-[#8C6D53]/30 flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{r.title}</div>
                      <div className="text-xs text-[#4A3B31] truncate">
                        {r.author} {r.publishedDate ? `• ${r.publishedDate}` : ''}{' '}
                        {r.isbn ? `• ISBN ${r.isbn}` : ''}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#3E2723] shrink-0">Use →</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Book Title</label>
              <input
                type="text"
                required
                placeholder="E.g., The Secret History"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Author</label>
              <input
                type="text"
                required
                placeholder="E.g., Donna Tartt"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Genre</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                {GENRES.filter((g) => g.id !== 'All').map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                <option value="Like New">Like New</option>
                <option value="Good (Minor wear)">Good (Minor wear)</option>
                <option value="Acceptable (Highlighted pages)">
                  Acceptable (Highlighted pages)
                </option>
                <option value="Heavily Used">Heavily Used</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1">
                Campus Pickup Zone
              </label>
              <select
                value={pickupZone}
                onChange={(e) => setPickupZone(e.target.value)}
                className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-xs font-bold"
              >
                {CAMPUS_PICKUP_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Sharing Mode</label>
              <select
                value={lendingMode}
                onChange={(e) => setLendingMode(e.target.value as LendingMode)}
                className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-xs font-bold"
              >
                <option value="Semester Loan">Semester Loan</option>
                <option value="Permanent Swap">Permanent Swap</option>
                <option value="Study Circle Share">Study Circle Share</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">
              Semester / Subject Tag (Optional)
            </label>
            <input
              type="text"
              placeholder="E.g., 4th Sem CSE / GATE Prep"
              value={semesterTag}
              onChange={(e) => setSemesterTag(e.target.value)}
              className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">Notes for Borrowers</label>
            <textarea
              rows={3}
              placeholder="Edition details, sticky notes, or wear notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-xs font-semibold"
            />
          </div>

          {submitError && (
            <div className="p-3.5 rounded-2xl bg-red-950/15 border border-red-900/30 text-sm font-bold text-red-900">
              {submitError}
            </div>
          )}

          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-6 py-3 rounded-2xl bg-[#3E2723]/10 font-bold text-xs"
            >
              ← Back
            </button>
            <button
              type="submit"
              className="flex-1 bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] font-bold py-3.5 rounded-2xl shadow-xl text-xs uppercase tracking-wider"
            >
              Preview Catalogue Card →
            </button>
          </div>
        </form>
      )}

      {!isProcessing && step === 3 && (
        <div className="space-y-6">
          <div className="border border-[#8C6D53]/40 rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6 bg-[#FAF6ED]">
            <img
              src={previewUrl!}
              alt="Processed preview"
              className="w-28 h-36 object-cover rounded-2xl shadow-lg border border-[#8C6D53]/40"
            />
            <div className="space-y-1.5 text-left flex-1">
              <span className="px-3 py-1 bg-emerald-950/15 text-emerald-900 rounded-full text-[10px] font-extrabold border border-emerald-900/25">
                {lendingMode}
              </span>
              <h3 className="text-xl font-extrabold">{title}</h3>
              <p className="text-xs italic font-medium">
                by {author} • <strong className="text-[#3E2723]">{genre}</strong>
              </p>
              <p className="text-xs font-semibold">Condition: {condition}</p>
              <p className="text-xs opacity-80">Pickup Zone: {pickupZone}</p>
            </div>
          </div>

          <div className="bg-amber-950/15 border-2 border-amber-900/30 rounded-2xl p-4 text-xs text-amber-900 flex items-start space-x-3 font-semibold">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <p className="font-extrabold">Librarian Review Gate</p>
              <p className="mt-0.5 opacity-95">
                Your book enters <strong>Pending Review</strong> and stays hidden from the public catalogue until a campus librarian audits the uploaded cover photo.
              </p>
            </div>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-2xl bg-red-950/15 border border-red-900/30 text-sm font-bold text-red-900">
              {submitError}
            </div>
          )}

          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={isSubmitting}
              className="px-6 py-3 rounded-2xl bg-[#3E2723]/10 font-bold text-xs"
            >
              ← Edit Details
            </button>
            <button
              type="button"
              onClick={finalSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-[#C19A6B] hover:bg-[#B38A5C] text-[#221814] font-extrabold py-3.5 rounded-2xl shadow-xl text-xs uppercase tracking-wider flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <span>Submitting...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit for Librarian Review</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
