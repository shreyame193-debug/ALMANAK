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
  Clock,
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
  Menu,
  MessageSquare,
  Pencil,
  PlusCircle,
  RefreshCw,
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
  X,
  XCircle,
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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
      setBooksError('Unable to reach live Supabase listings; showing cached student listings.');
    } finally {
      setIsBooksLoading(false);
    }
  };

  // Sync verified catalogue, requests, and admin/student notifications from Supabase
  const syncExchangesAndNotifications = async () => {
    if (!supabaseService.isConfigured()) return;
    const [remoteExchanges, remoteNotifications] = await Promise.all([
      supabaseService.fetchExchanges(),
      supabaseService.fetchNotifications(),
    ]);

    if (remoteExchanges) {
      setExchanges((prev) => {
        const remoteMap = new Map(remoteExchanges.map((r) => [r.id, r]));
        const localOnly = prev.filter((r) => !remoteMap.has(r.id));
        return [...remoteExchanges, ...localOnly];
      });
    }

    if (remoteNotifications) {
      setNotifications((prev) => {
        const remoteMap = new Map(remoteNotifications.map((n) => [n.id, n]));
        const localOnly = prev.filter((n) => !remoteMap.has(n.id));
        return [...remoteNotifications, ...localOnly].slice(0, 120);
      });
    }
  };

  // Sync verified catalogue & requests from Supabase on load
  useEffect(() => {
    syncBooksFromDatabase();
    syncExchangesAndNotifications();
  }, []);

  // Re-sync live updates whenever currentUser changes, across browser tabs, and via Supabase Realtime
  useEffect(() => {
    if (!currentUser) return;
    syncExchangesAndNotifications();

    const handleStorageSync = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEYS.exchanges) {
          const parsed = JSON.parse(e.newValue) as ExchangeRequest[];
          if (Array.isArray(parsed)) setExchanges(parsed);
        } else if (e.key === STORAGE_KEYS.notifications) {
          const parsed = JSON.parse(e.newValue) as CampusNotification[];
          if (Array.isArray(parsed)) setNotifications(parsed);
        } else if (e.key === STORAGE_KEYS.books) {
          const parsed = JSON.parse(e.newValue) as BookItem[];
          if (Array.isArray(parsed)) setBooks(parsed);
        }
      } catch {
        // ignore cross-tab parse error
      }
    };
    window.addEventListener('storage', handleStorageSync);

    const client = getSupabaseClient();
    const channel = client
      ?.channel(`almanak-live-${currentUser.role}-${currentUser.email}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'exchanges' },
        () => {
          syncExchangesAndNotifications();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'campus_notifications' },
        (payload) => {
          syncExchangesAndNotifications();
          const row = payload.new as any;
          if (currentUser.role === 'admin' && row?.target_email === 'ADMIN' && row?.title) {
            showToast(`New update: ${row.title}`);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'books' },
        () => {
          syncBooksFromDatabase();
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener('storage', handleStorageSync);
      if (channel && client) {
        client.removeChannel(channel);
      }
    };
  }, [currentUser?.email, currentUser?.role]);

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

  const pushNotification = (
    notif: Omit<CampusNotification, 'id' | 'time' | 'read'>
  ) => {
    const newNotif: CampusNotification = {
      ...notif,
      id: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: 'Just now',
      read: false,
      actorName: notif.actorName || currentUser?.name,
      actorEmail: notif.actorEmail || currentUser?.email,
    };
    setNotifications((prev) => [newNotif, ...prev]);
    supabaseService
      .insertNotification(newNotif, newNotif.actorEmail, newNotif.actorName)
      .catch(() => {});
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
    const idsToMark: string[] = [];
    setNotifications((prev) =>
      prev.map((n) => {
        const matches =
          currentUser.role === 'admin'
            ? n.targetEmail === 'ADMIN' || n.targetEmail === 'ALL'
            : n.targetEmail === currentUser.email || n.targetEmail === 'ALL';
        if (matches && !n.read) idsToMark.push(n.id);
        return matches ? { ...n, read: true } : n;
      })
    );
    supabaseService.markNotificationsRead(idsToMark).catch(() => {});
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

  // Book listing review status update (Admin supervision)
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
              reviewedBy: currentUser?.name || 'ALMANAK Admin',
            }
          : b
      )
    );
    if (targetBook?.studentEmail) {
      pushNotification({
        targetEmail: targetBook.studentEmail,
        title: `Listing ${status}: ${targetBook.title}`,
        message:
          status === 'Approved'
            ? 'Your book listing was approved by an admin and is now visible to fellow students on campus!'
            : `Admin review note: ${notes || 'Please upload a clearer cover photo and verify details.'}`,
        type: 'approval',
      });
    }
    showToast(`Listing marked as ${status}`);
    supabaseService.updateBookStatus(id, status, notes).catch(() => {});
  };

  // Remove a book listing (Owner or Admin)
  const handleDeleteBook = (id: string) => {
    setBooks((prev) => prev.filter((b) => b.id !== id));
    supabaseService.deleteBook(id).catch(() => {});
    showToast('Book listing removed');
  };

  // Edit a student's own book listing
  const handleUpdateMyBook = (
    id: string,
    updates: Partial<Pick<BookItem, 'title' | 'author' | 'genre' | 'condition' | 'availability' | 'pickupZone' | 'lendingMode' | 'description'>>
  ) => {
    setBooks((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              ...updates,
              category: updates.genre || b.category,
              borrowAvailable:
                updates.lendingMode !== undefined
                  ? updates.lendingMode !== 'Exchange Only' && updates.lendingMode !== 'Permanent Swap'
                  : b.borrowAvailable,
              exchangeAvailable:
                updates.lendingMode !== undefined
                  ? updates.lendingMode !== 'Borrow Only'
                  : b.exchangeAvailable,
            }
          : b
      )
    );
    supabaseService.updateBookListing(id, updates).catch(() => {});
    showToast('Book listing updated');
  };

  // Student submits a borrow / exchange request
  const handleCreateExchangeRequest = (payload: {
    book: BookItem;
    pickupZone: string;
    preferredSlot: string;
    exchangeType: 'Borrow' | 'Book Swap';
    offeredBookTitle?: string;
    note: string;
  }) => {
    if (!currentUser) return;
    const today = new Date().toISOString().split('T')[0];
    const due = new Date();
    due.setDate(due.getDate() + 14);
    const req: ExchangeRequest = {
      id: `REQ-${Date.now().toString().slice(-5)}-${Math.random()
        .toString(36)
        .slice(2, 4)
        .toUpperCase()}`,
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
      offeredBookTitle: payload.offeredBookTitle,
      note: payload.note,
      status: 'Pending',
      dueDate: payload.exchangeType === 'Borrow' ? due.toISOString().split('T')[0] : undefined,
      createdAt: today,
    };

    setExchanges((prev) => [req, ...prev]);
    supabaseService.insertExchange(req).catch(() => {});
    pushNotification({
      targetEmail: req.ownerEmail,
      title: `New ${req.exchangeType === 'Borrow' ? 'Borrowing' : 'Exchange'} Request: "${req.bookTitle}"`,
      message: `${currentUser.name} sent a ${
        req.exchangeType === 'Borrow' ? 'borrowing request' : 'book exchange proposal'
      } for ${req.pickupZone}.`,
      type: 'exchange',
      relatedRequestId: req.id,
    });
    pushNotification({
      targetEmail: 'ADMIN',
      title: `New ${req.exchangeType === 'Borrow' ? 'Borrow Request' : 'Exchange Request'} (${req.id})`,
      message: `${currentUser.name} requested to ${
        req.exchangeType === 'Borrow' ? 'borrow' : 'exchange for'
      } "${req.bookTitle}" from ${req.ownerName} at ${req.pickupZone}.`,
      type: 'exchange',
      relatedRequestId: req.id,
    });
    showToast('Request sent! Admin Portal and the book owner have been notified.');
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
    supabaseService
      .updateExchange(requestId, { status: 'Approved for Pickup', pickupPin: pin })
      .catch(() => {});
    if (currentUser?.role === 'admin') {
      supabaseService.updateBookListing(req.bookId, { availability: 'Reserved' }).catch(() => {});
    }
    pushNotification({
      targetEmail: req.requesterEmail,
      title: `Request Approved — PIN #${pin}`,
      message: `Meet ${req.ownerName} at ${req.pickupZone} (${req.preferredSlot}) to complete your ${
        req.exchangeType === 'Borrow' ? 'borrowing' : 'exchange'
      }.`,
      type: 'exchange',
      relatedRequestId: req.id,
    });
    if (currentUser?.role !== 'admin') {
      pushNotification({
        targetEmail: 'ADMIN',
        title: `Owner Approved Pickup (${req.id})`,
        message: `${req.ownerName} approved ${req.requesterName}'s request for "${req.bookTitle}" with PIN #${pin}.`,
        type: 'exchange',
        relatedRequestId: req.id,
      });
    }
    showToast(`Approved with handover PIN #${pin}`);
  };

  // Complete Handover with PIN check
  const handleCompleteHandover = (requestId: string, enteredPin?: string) => {
    const req = exchanges.find((r) => r.id === requestId);
    if (!req) return;
    if (enteredPin && enteredPin.trim() !== '' && enteredPin.trim() !== req.pickupPin) {
      showToast('PIN does not match. Please verify the 4-digit handover PIN.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    setExchanges((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'Completed',
              completedAt: today,
            }
          : r
      )
    );
    setBooks((prev) =>
      prev.map((b) => (b.id === req.bookId ? { ...b, availability: 'Exchanged' } : b))
    );
    supabaseService
      .updateExchange(requestId, {
        status: 'Completed',
        completedAt: new Date().toISOString(),
      })
      .catch(() => {});
    if (currentUser?.role === 'admin') {
      supabaseService.updateBookListing(req.bookId, { availability: 'Exchanged' }).catch(() => {});
    }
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
      title: `Handover Confirmed: ${req.bookTitle}`,
      message:
        req.exchangeType === 'Borrow'
          ? 'Enjoy reading! Submit a return request in My Activity when you are ready to return this book.'
          : 'Your book exchange is complete. Added to My Activity!',
      type: 'exchange',
      relatedRequestId: req.id,
    });
    showToast(`Handover completed for ${req.bookTitle}`);
  };

  // Student submits a Return Request (updates Admin Portal & Book Owner)
  const handleRequestReturn = (requestId: string, returnNote?: string) => {
    const req = exchanges.find((r) => r.id === requestId);
    if (!req) return;
    const today = new Date().toISOString().split('T')[0];
    const cleanNote = returnNote?.trim() || 'Ready to return the book at the campus meetup spot.';
    setExchanges((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: 'Return Requested',
              returnRequestedAt: today,
              returnNote: cleanNote,
            }
          : r
      )
    );
    supabaseService
      .updateExchange(requestId, {
        status: 'Return Requested',
        returnRequestedAt: new Date().toISOString(),
        returnNote: cleanNote,
      })
      .catch(() => {});
    pushNotification({
      targetEmail: req.ownerEmail,
      title: `Return Request: "${req.bookTitle}"`,
      message: `${req.requesterName} wants to return your book (${req.pickupZone}). Note: "${cleanNote}"`,
      type: 'return',
      relatedRequestId: req.id,
    });
    pushNotification({
      targetEmail: 'ADMIN',
      title: `Return Request (${req.id}): "${req.bookTitle}"`,
      message: `${req.requesterName} requested to return "${req.bookTitle}" to ${req.ownerName} at ${req.pickupZone}.`,
      type: 'return',
      relatedRequestId: req.id,
    });
    showToast('Return request sent! Admin Portal and the book owner have been updated.');
  };

  // Confirm return completed (Admin or Book Owner) & restore book availability
  const handleMarkBorrowReturned = (requestId: string) => {
    const req = exchanges.find((r) => r.id === requestId);
    if (!req) return;
    const today = new Date().toISOString().split('T')[0];
    setExchanges((prev) =>
      prev.map((r) =>
        r.id === requestId ? { ...r, status: 'Returned', returnedAt: today } : r
      )
    );
    setBooks((prev) =>
      prev.map((b) => (b.id === req.bookId ? { ...b, availability: 'Available' } : b))
    );
    supabaseService
      .updateExchange(requestId, {
        status: 'Returned',
        returnedAt: new Date().toISOString(),
      })
      .catch(() => {});
    if (currentUser?.role === 'admin') {
      supabaseService.updateBookListing(req.bookId, { availability: 'Available' }).catch(() => {});
    }
    pushNotification({
      targetEmail: req.ownerEmail,
      title: `Book Returned: ${req.bookTitle}`,
      message: `${req.requesterName}'s return is confirmed. Your listing is marked Available again.`,
      type: 'return',
      relatedRequestId: req.id,
    });
    pushNotification({
      targetEmail: req.requesterEmail,
      title: `Return Confirmed: ${req.bookTitle}`,
      message: `Your return of "${req.bookTitle}" to ${req.ownerName} is completed.`,
      type: 'return',
      relatedRequestId: req.id,
    });
    if (currentUser?.role !== 'admin') {
      pushNotification({
        targetEmail: 'ADMIN',
        title: `Return Confirmed (${req.id}): "${req.bookTitle}"`,
        message: `${req.ownerName} confirmed receiving "${req.bookTitle}" back from ${req.requesterName}.`,
        type: 'return',
        relatedRequestId: req.id,
      });
    }
    showToast('Return confirmed and book listing restored to Available');
  };

  const handleDeclineRequest = (requestId: string) => {
    const req = exchanges.find((r) => r.id === requestId);
    setExchanges((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Declined' } : r))
    );
    supabaseService.updateExchange(requestId, { status: 'Declined' }).catch(() => {});
    if (req) {
      setBooks((prev) =>
        prev.map((b) =>
          b.id === req.bookId && b.availability === 'Reserved'
            ? { ...b, availability: 'Available' }
            : b
        )
      );
      if (currentUser?.role === 'admin') {
        supabaseService.updateBookListing(req.bookId, { availability: 'Available' }).catch(() => {});
      }
      pushNotification({
        targetEmail: req.requesterEmail,
        title: `Request Declined: ${req.bookTitle}`,
        message: 'Check Discover Books for other student-listed copies or post a wanted book request.',
        type: 'exchange',
        relatedRequestId: req.id,
      });
      if (currentUser?.role !== 'admin') {
        pushNotification({
          targetEmail: 'ADMIN',
          title: `Request Declined (${req.id})`,
          message: `${req.ownerName} declined ${req.requesterName}'s request for "${req.bookTitle}".`,
          type: 'exchange',
          relatedRequestId: req.id,
        });
      }
    }
    showToast('Request rejected');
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
        <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-6 left-3 right-3 sm:left-auto sm:right-6 z-50 bg-[#2C221E] text-[#F5F2EC] border border-[#5C4033] px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl shadow-2xl text-xs sm:text-sm font-sans font-semibold tracking-wide flex items-center space-x-2 max-w-md sm:max-w-sm">
          <Sparkles className="w-4 h-4 text-[#C19A6B] shrink-0" />
          <span className="min-w-0 break-words">{toastMessage}</span>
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
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[4rem] sm:h-20 py-2 flex items-center justify-between gap-2 sm:gap-3">
            {/* Brand Logo */}
            <div
              className="flex items-center space-x-2 sm:space-x-3 cursor-pointer min-w-0"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setCurrentView(currentUser.role === 'admin' ? 'admin' : 'home');
              }}
            >
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg border border-[#8C6D53]/40 bg-[#3E2723] text-[#F5F2EC] shrink-0">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#C19A6B]" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-3xl font-serif font-extrabold tracking-wider truncate">
                  ALMANAK
                </h1>
                <p className="hidden min-[380px]:block text-[10px] sm:text-xs font-sans tracking-[0.1em] sm:tracking-[0.14em] uppercase font-bold opacity-75 truncate">
                  {currentUser.role === 'admin'
                    ? 'Platform Admin Supervision'
                    : 'Campus Book Exchange'}
                </p>
              </div>
            </div>

            {/* Desktop Navigation Tabs */}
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
                    { id: 'home', label: 'Discover', icon: Grid },
                    { id: 'explore', label: 'Browse & Requests', icon: Compass },
                    { id: 'shelf', label: 'My Books & Requests', icon: BookMarked },
                    { id: 'salon', label: 'Community', icon: MessageSquare },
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
                  <span>Admin Supervision Console</span>
                </button>
              )}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
              {currentUser.role === 'student' && (
                <>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsConciergeOpen(true);
                    }}
                    className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl transition-all border flex items-center space-x-1.5 text-sm font-sans font-bold min-h-[40px] min-w-[40px] justify-center ${
                      isDarkTheme
                        ? 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                        : 'bg-amber-950/10 text-[#3E2723] border-[#8C6D53]/40 hover:bg-amber-950/20'
                    }`}
                    title="Campus Book Finder"
                    aria-label="Open Campus Book Finder"
                  >
                    <Sparkles className="w-4 h-4 text-[#C19A6B]" />
                    <span className="hidden xl:inline">Book Finder</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setPrefillBounty(null);
                      setCurrentView('share');
                    }}
                    className="hidden sm:flex px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-sm font-sans font-bold shadow-md hover:shadow-lg transition-all items-center space-x-1.5 bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] min-h-[40px]"
                  >
                    <PlusCircle className="w-4 h-4 text-[#C19A6B]" />
                    <span>List a Book</span>
                  </button>
                </>
              )}

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsNotifOpen((prev) => !prev);
                    if (!isNotifOpen) markAllRead();
                  }}
                  className={`p-2 sm:p-2.5 rounded-xl sm:rounded-2xl relative transition-all border min-h-[40px] min-w-[40px] flex items-center justify-center ${
                    isDarkTheme
                      ? 'bg-white/10 text-white border-white/20'
                      : 'bg-[#EFE8DC] text-[#3E2723] border-[#8C6D53]/40'
                  }`}
                  title="Campus Notifications"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-700 text-white rounded-full text-[11px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {isNotifOpen && (
                  <div className="fixed inset-x-3 top-[4.5rem] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-3 sm:w-80 bg-white text-[#1E1410] border-2 border-[#8C6D53]/50 rounded-3xl shadow-2xl p-4 space-y-3 z-50 font-sans">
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
                              <span className="text-sm font-bold min-w-0 break-words">{n.title}</span>
                              <span className="text-xs text-[#4A3B31] shrink-0">{n.time}</span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#221814] leading-snug break-words">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile Menu Toggle (< lg) */}
              <button
                type="button"
                onClick={() => {
                  setIsNotifOpen(false);
                  setIsMobileMenuOpen((prev) => !prev);
                }}
                className={`lg:hidden p-2 rounded-xl border min-h-[40px] min-w-[40px] flex items-center justify-center ${
                  isDarkTheme
                    ? 'bg-white/10 text-white border-white/20'
                    : 'bg-[#EFE8DC] text-[#3E2723] border-[#8C6D53]/40'
                }`}
                aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>

              {/* User Profile & Logout (desktop/tablet) */}
              <div className="hidden lg:flex items-center space-x-2.5 pl-2.5 border-l border-current/20">
                <div className="text-right">
                  <div className="text-sm font-sans font-bold flex items-center justify-end space-x-1">
                    <span>{currentUser.name}</span>
                    {activeScholar?.verified && (
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>
                  <div className="text-xs opacity-75 uppercase font-mono tracking-wider font-bold">
                    {currentUser.role === 'admin'
                      ? 'Platform Admin'
                      : activeScholar?.studentId || currentUser.studentId || 'Student'}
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

          {/* Mobile Slide-Down Drawer */}
          {isMobileMenuOpen && (
            <div className="lg:hidden border-t border-[#8C6D53]/30 bg-[#FAF6ED] text-[#1E1410] px-4 py-4 space-y-3 shadow-xl font-sans">
              <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#EFE8DC] border border-[#8C6D53]/35">
                <div className="min-w-0">
                  <div className="text-sm font-extrabold truncate flex items-center space-x-1.5">
                    <span className="truncate">{currentUser.name}</span>
                    {activeScholar?.verified && (
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs font-mono text-[#4A3B31] truncate">
                    {currentUser.role === 'admin'
                      ? `Platform Admin • ${currentUser.email}`
                      : `${activeScholar?.studentId || currentUser.studentId || 'Student'} • ${currentUser.email}`}
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="px-3 py-2 rounded-xl bg-red-950/15 text-red-900 border border-red-900/30 text-xs font-bold flex items-center space-x-1 shrink-0 min-h-[40px]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {currentUser.role === 'student' && (
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'home', label: 'Discover Books', icon: Grid },
                    { id: 'explore', label: 'Browse & Requests', icon: Compass },
                    { id: 'shelf', label: 'My Books & Activity', icon: BookMarked },
                    { id: 'salon', label: 'Community', icon: MessageSquare },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setCurrentView(tab.id as any);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`p-3 rounded-2xl text-xs font-bold flex items-center space-x-2 border min-h-[44px] ${
                          currentView === tab.id
                            ? 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                            : 'bg-white text-[#1E1410] border-[#8C6D53]/35'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#C19A6B] shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => {
                      setPrefillBounty(null);
                      setCurrentView('share');
                      setIsMobileMenuOpen(false);
                    }}
                    className="col-span-2 p-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider bg-[#C19A6B] text-[#221814] flex items-center justify-center space-x-2 min-h-[44px]"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>List a Book You Own</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </header>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 ${
          currentUser?.role === 'student' ? 'main-mobile-pad lg:pb-8' : 'pb-10'
        }`}
      >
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
                title: `Wanted Book Request: ${newBounty.title}`,
                message: `${currentUser.name} is looking for a student copy (${newBounty.semesterOrDept}).`,
                type: 'bounty',
              });
              showToast('Wanted book request posted to the campus community!');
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
            onNavigateShare={() => {
              setPrefillBounty(null);
              setCurrentView('share');
            }}
            onApproveIncoming={handleApprovePickup}
            onDeclineIncoming={handleDeclineRequest}
            onUpdateMyBook={handleUpdateMyBook}
            onDeleteMyBook={handleDeleteBook}
            onUpdateProgress={(bookId, pct) =>
              setReadingProgress((prev) => ({ ...prev, [bookId]: pct }))
            }
            onRequestReturn={handleRequestReturn}
            onMarkReturned={handleMarkBorrowReturned}
          />
        )}

        {currentView === 'salon' && currentUser?.role === 'student' && (
          <ReadingSalonView
            currentUser={currentUser}
            posts={salonPosts}
            announcements={announcements}
            onAddPost={(post) => {
              setSalonPosts((prev) => [post, ...prev]);
              showToast('Posted to Campus Community');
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
              showToast('Meetup RSVP updated');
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
                title: `New Listing: ${newBook.title}`,
                message: `${currentUser.name} listed a book for admin review.`,
                type: 'approval',
              });
              setPrefillBounty(null);
              setCurrentView('shelf');
              showToast('Submitted! Track your listing status in My Books.');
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
            notifications={notifications}
            bounties={bounties}
            onRefreshUpdates={() => {
              syncBooksFromDatabase();
              syncExchangesAndNotifications();
              showToast('Synced latest student borrow & return updates');
            }}
            onUpdateBookStatus={handleUpdateBookStatus}
            onDeleteBook={handleDeleteBook}
            onInspectOriginal={(book) => setAdminInspectBook(book)}
            onApprovePickup={handleApprovePickup}
            onCompleteHandover={handleCompleteHandover}
            onMarkBorrowReturned={handleMarkBorrowReturned}
            onDeclineRequest={handleDeclineRequest}
            onToggleVerifyScholar={(scholarId) => {
              setScholars((prev) =>
                prev.map((s) =>
                  s.id === scholarId ? { ...s, verified: !s.verified } : s
                )
              );
              showToast('Student verification status updated');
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
                    ? `Platform access restored for ${email}`
                    : `Platform access revoked for ${email}`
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
              showToast(`${scholar.name} added to Student Management`);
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
              showToast('Campus community update published!');
            }}
            onTogglePinAnnouncement={(id) =>
              setAnnouncements((prev) =>
                prev.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a))
              )
            }
            onDeleteAnnouncement={(id) => {
              setAnnouncements((prev) => prev.filter((a) => a.id !== id));
              showToast('Update removed');
            }}
            onDeleteBounty={(id) => {
              setBounties((prev) => prev.filter((b) => b.id !== id));
              showToast('Wanted request removed');
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation for Students */}
      {currentUser?.role === 'student' && (
        <nav
          className={`lg:hidden fixed bottom-0 inset-x-0 z-40 backdrop-blur-md border-t px-1.5 pt-1.5 pb-safe-bottom flex items-center justify-around font-sans ${
            isDarkTheme
              ? 'bg-[#17121E]/95 border-white/15 text-white'
              : 'bg-[#FAF6ED]/95 border-[#C8BCAB] text-[#1E1410]'
          }`}
        >
          {[
            { id: 'home', label: 'Discover', icon: Grid },
            { id: 'explore', label: 'Browse', icon: Compass },
            { id: 'share', label: 'List', icon: PlusCircle },
            { id: 'shelf', label: 'My Books', icon: BookMarked },
            { id: 'salon', label: 'Feed', icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = currentView === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (tab.id === 'share') setPrefillBounty(null);
                  setCurrentView(tab.id as any);
                }}
                className={`flex flex-col items-center justify-center px-2 py-1.5 rounded-xl text-[11px] font-bold min-h-[44px] flex-1 max-w-[76px] transition-colors ${
                  active
                    ? 'bg-[#3E2723] text-[#F5F2EC]'
                    : isDarkTheme
                    ? 'text-white/85'
                    : 'text-[#3E2723]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5 shrink-0" />
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Footer */}
      <footer
        className={`border-t py-8 sm:py-10 px-4 mt-8 sm:mt-12 text-center text-xs sm:text-sm space-y-2.5 font-sans transition-colors ${
          currentUser?.role === 'student' ? 'pb-24 lg:pb-10' : ''
        } ${
          isDarkTheme
            ? 'bg-black/30 border-white/15'
            : 'bg-[#EFE8DC] border-[#C8BCAB]'
        }`}
      >
        <div className="flex items-center justify-center space-x-2 font-serif text-base font-extrabold tracking-widest">
          <BookOpen className="w-4 h-4 text-[#8C6D53]" />
          <span>ALMANAK • CAMPUS BOOK EXCHANGE</span>
        </div>
        <p className="italic font-medium text-[#4A3B31]">
          Read. Share. Exchange. Repeat. Student-to-student book borrowing and exchange across campus.
        </p>
        <p className="text-xs text-[#4A3B31] font-mono font-bold">
          © 2026 ALMANAK • Peer-to-Peer Campus Book Exchange • Supervised by Platform Admin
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
    <div className="max-w-5xl mx-auto py-4 sm:py-10 md:py-14 space-y-8 sm:space-y-14 font-sans">
      <div className="text-center space-y-4 sm:space-y-5">
        <div className="w-16 h-16 sm:w-24 sm:h-24 bg-[#3E2723] text-[#F5F2EC] rounded-2xl sm:rounded-3xl mx-auto flex items-center justify-center shadow-2xl border-2 border-[#8C6D53]">
          <BookOpen className="w-8 h-8 sm:w-12 sm:h-12 text-[#C19A6B]" />
        </div>
        <div>
          <span className="inline-block px-3 sm:px-4 py-1.5 bg-[#8C6D53]/20 text-[#2C1810] rounded-full text-[11px] sm:text-sm font-bold uppercase tracking-[0.12em] sm:tracking-[0.2em] border border-[#8C6D53]/40">
            Campus Book Exchange • Read. Share. Exchange. Repeat.
          </span>
        </div>
        <h1 className="text-[clamp(2.25rem,8vw,4.5rem)] font-serif font-extrabold tracking-tight text-[#1E1410] leading-none">
          ALMANAK
        </h1>
        <p className="text-[clamp(1.15rem,3.6vw,1.5rem)] font-serif font-bold text-[#2C1810] max-w-2xl mx-auto px-1">
          Your next favourite book might be sitting on another student&apos;s shelf.
        </p>
        <p className="text-sm sm:text-lg text-[#31261E] max-w-2xl mx-auto leading-relaxed px-1">
          Discover books shared by your campus community. Borrow, exchange and pass on stories, knowledge and ideas.
        </p>
      </div>

      {/* Portal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 max-w-3xl mx-auto">
        <div
          onClick={onSelectStudentLogin}
          className="border-2 border-[#8C6D53]/50 hover:border-[#3E2723] bg-[#EFE8DC] p-5 sm:p-8 rounded-3xl sm:rounded-[2.5rem] cursor-pointer transition-all space-y-3 sm:space-y-4 shadow-xl group hover:-translate-y-1 text-center"
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-md">
            <User className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#1E1410]">Student Portal</h3>
          <p className="text-sm sm:text-base text-[#31261E] leading-relaxed font-medium">
            Discover books listed by fellow students, share books you own, request to borrow, or propose book-for-book exchanges.
          </p>
          <div className="text-sm font-bold text-[#2C1810] flex items-center justify-center space-x-1.5 pt-2 min-h-[44px]">
            <span>Enter Student Portal</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        <div
          onClick={onSelectAdminLogin}
          className="border-2 border-[#8C6D53]/50 hover:border-[#3E2723] bg-[#EFE8DC] p-5 sm:p-8 rounded-3xl sm:rounded-[2.5rem] cursor-pointer transition-all space-y-3 sm:space-y-4 shadow-xl group hover:-translate-y-1 text-center"
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#3E2723] text-[#C19A6B] rounded-2xl flex items-center justify-center mx-auto group-hover:scale-110 transition-transform shadow-md">
            <Shield className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-serif font-bold text-[#1E1410]">Admin Portal</h3>
          <p className="text-sm sm:text-base text-[#31261E] leading-relaxed font-medium">
            Supervise student listings, review and process borrowing and exchange requests, monitor active handovers, and manage student access.
          </p>
          <div className="text-sm font-bold text-[#2C1810] flex items-center justify-center space-x-1.5 pt-2 min-h-[44px]">
            <span>Enter Admin Console</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Live Campus Pulse */}
      <div className="text-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:gap-4 px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl sm:rounded-full bg-[#EFE8DC]/80 border border-[#8C6D53]/35 text-xs sm:text-sm font-bold text-[#2C1810] max-w-full">
          <span>{liveStats.approvedBooks} Books Shared on Campus</span>
          <span className="opacity-40 hidden sm:inline">•</span>
          <span>{liveStats.verifiedScholars} Registered Students</span>
          <span className="opacity-40 hidden sm:inline">•</span>
          <span>{liveStats.completedExchanges} Completed Exchanges</span>
        </div>
      </div>

      {/* How Peer-to-Peer Book Exchange Works */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-left">
        {[
          {
            title: 'Discover Around Campus',
            body: 'Browse textbooks, novels, manga, and light novels listed directly by students in your college.',
          },
          {
            title: 'Share Books You Own',
            body: 'List books sitting on your shelf with real photos, condition notes, and your preferred meetup spot.',
          },
          {
            title: 'Borrow From Peers',
            body: 'Submit a borrowing request, get approval, and coordinate return directly with the book owner.',
          },
          {
            title: 'Exchange With Readers',
            body: 'Propose a book-for-book swap with another student and complete the handover with a 4-digit PIN.',
          },
          {
            title: 'Campus Reading Community',
            body: 'Post wanted book requests, share reviews, and organize reading circles with fellow students.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="bg-white border-2 border-[#8C6D53]/35 rounded-3xl p-5 shadow-sm space-y-2"
          >
            <h4 className="font-serif text-lg font-extrabold text-[#1E1410]">{item.title}</h4>
            <p className="text-xs sm:text-sm text-[#4A3B31] leading-relaxed font-medium">
              {item.body}
            </p>
          </div>
        ))}
      </div>

      {/* About, FAQs & Community Guidelines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 text-left">
        <div className="bg-white border-2 border-[#8C6D53]/35 rounded-3xl p-5 sm:p-7 space-y-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3E2723]">
            About &amp; Frequently Asked Questions
          </span>
          <h3 className="text-2xl font-serif font-extrabold text-[#1E1410]">
            How ALMANAK Works
          </h3>
          <div className="space-y-3 text-sm text-[#31261E]">
            <div>
              <p className="font-bold text-[#1E1410]">What is the difference between borrowing and exchanging?</p>
              <p className="text-[#4A3B31]">
                <strong>Borrowing</strong> lets you read another student&apos;s book for an agreed period and coordinate its return with the owner. <strong>Exchanging</strong> lets two students swap books they own permanently or for the semester.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#1E1410]">Who approves requests and listings?</p>
              <p className="text-[#4A3B31]">
                Book owners can accept incoming requests for their books, and platform admins supervise listings and process requests to keep campus handovers safe and transparent.
              </p>
            </div>
            <div>
              <p className="font-bold text-[#1E1410]">Where do students meet for pickup and return?</p>
              <p className="text-[#4A3B31]">
                Every listing specifies a campus meetup spot (such as Block A Courtyard or Main Academic Block Atrium) and uses a 4-digit handover PIN once approved.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-[#EFE8DC] border-2 border-[#8C6D53]/40 rounded-3xl p-5 sm:p-7 space-y-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3E2723]">
            Community Guidelines
          </span>
          <h3 className="text-2xl font-serif font-extrabold text-[#1E1410]">
            Student Exchange Expectations
          </h3>
          <ul className="space-y-2.5 text-sm text-[#31261E] font-medium">
            <li>• List only real books you personally own and accurately describe any wear, highlights, or notes.</li>
            <li>• Submit a borrowing or exchange request through ALMANAK and track updates in <strong>My Books &amp; Requests</strong>.</li>
            <li>• Confirm handovers with the 4-digit PIN only after inspecting the book at your campus meetup spot.</li>
            <li>• Coordinate returns directly with the book owner on time and in the same physical condition.</li>
            <li>• Report misleading or inappropriate listings so platform admins can review and remove them.</li>
          </ul>
        </div>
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
    <div className="max-w-md mx-auto py-4 sm:py-8 font-sans">
      <div className="border-2 border-[#8C6D53]/50 rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 shadow-2xl space-y-5 sm:space-y-6 bg-[#EFE8DC] text-[#1E1410]">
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
    <div className="max-w-md mx-auto py-4 sm:py-12 font-sans">
      <div className="border-2 border-[#8C6D53]/50 rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 shadow-2xl space-y-5 sm:space-y-6 bg-[#EFE8DC] text-[#1E1410]">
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
            {mode === 'login' ? 'Admin Supervision Login' : 'Admin Password Reset'}
          </h2>
          <p className="text-sm text-[#4A3B31] font-medium">
            Restricted strictly to authorized ALMANAK platform administrators.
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
    <div className="space-y-6 sm:space-y-10 font-sans">
      {/* Banner */}
      <div
        className={`${getBannerStyle()} rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-14 shadow-2xl relative overflow-hidden transition-all duration-700`}
      >
        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-10 pointer-events-none">
          <BookOpen className="w-44 h-44 sm:w-72 sm:h-72 md:w-[26rem] md:h-[26rem]" />
        </div>
        <div className="max-w-2xl relative z-10 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-2 px-3 sm:px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-white/15 backdrop-blur-md border border-white/30 text-white">
              <Sparkles className="w-3.5 h-3.5 text-[#C19A6B] shrink-0" />
              <span className="truncate max-w-[230px] sm:max-w-none">
                Welcome, {currentUser.name.split(' (')[0]} •{' '}
                {selectedGenre === 'All' ? 'All Genres' : selectedGenre}
              </span>
            </span>
            {currentUser.studentId && (
              <span className="px-3 py-1.5 rounded-full text-[11px] font-mono font-bold bg-[#C19A6B]/20 border border-[#C19A6B]/40 text-[#F5F2EC] max-w-full truncate">
                {currentUser.studentId}
                {currentUser.department ? ` • ${currentUser.department}` : ''}
                {currentUser.semester ? ` • Sem ${currentUser.semester}` : ''}
              </span>
            )}
          </div>
          <h2 className="text-[clamp(1.65rem,5.5vw,3rem)] font-extrabold tracking-tight leading-[1.15]">
            {selectedGenre === 'Mystery/Thriller'
              ? 'Pass along gripping mysteries across your campus.'
              : selectedGenre === 'Anime'
              ? 'Share anime light novels and guides with fellow fans.'
              : selectedGenre === 'Manga'
              ? 'Swap manga volumes with readers on campus.'
              : selectedGenre === 'Academic'
              ? 'Borrow textbooks and course guides from fellow students.'
              : "Your next favourite book might be sitting on another student's shelf."}
          </h2>
          <p className="text-sm md:text-base leading-relaxed opacity-95 font-medium">
            Discover books shared by your campus community. Borrow, exchange and pass on stories, knowledge and ideas.
          </p>
          <div className="pt-1">
            <button
              onClick={onNavigateShare}
              className="w-full sm:w-auto justify-center bg-[#C19A6B] hover:bg-[#B38A5C] text-[#221814] px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold shadow-lg transition-all flex items-center space-x-2 uppercase tracking-wider min-h-[44px]"
            >
              <span>List a Book You Own</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Search & Genre Switcher */}
      <div className="space-y-4 sm:space-y-5">
        <div className="relative max-w-2xl mx-auto w-full">
          <Search className="absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 opacity-60 text-[#3E2723]" />
          <input
            type="text"
            placeholder="Search title, author, genre, ISBN, or pickup zone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full border-2 rounded-2xl sm:rounded-3xl pl-11 sm:pl-14 pr-4 sm:pr-6 py-3 sm:py-3.5 text-sm sm:text-base font-semibold focus:outline-none focus:ring-2 shadow-md transition-all min-w-0 ${
              isDarkTheme
                ? 'bg-white/10 border-white/25 text-white placeholder-white/60'
                : 'bg-white border-[#8C6D53] text-[#221814] placeholder-[#5C4A3E]'
            }`}
          />
        </div>

        {/* Genre Chips */}
        <div className="w-full overflow-x-auto no-scrollbar pb-1 pt-1">
          <div className="flex items-center space-x-2 sm:space-x-2.5 w-max mx-auto px-0.5">
            {GENRES.map((genreItem) => {
              const Icon = genreItem.icon;
              const isSelected = selectedGenre === genreItem.id;
              return (
                <button
                  key={genreItem.id}
                  onClick={() => setSelectedGenre(genreItem.id)}
                  className={`px-3.5 sm:px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 shadow-sm shrink-0 border min-h-[42px] ${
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
      </div>

      {/* Book Grid */}
      <div
        className={`p-4 sm:p-6 md:p-8 rounded-3xl sm:rounded-[2.5rem] transition-all duration-500 border-2 ${
          isDarkTheme
            ? 'bg-white/5 border-white/15 text-white'
            : 'bg-[#EFE8DC]/80 border-[#8C6D53]/40 text-[#221814]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 sm:mb-6">
          <div className="min-w-0">
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {selectedGenre === 'All'
                ? 'Books Shared by Campus Students'
                : `${selectedGenre === 'Mystery/Thriller' ? 'Mystery / Thriller' : selectedGenre} Shared by Students`}
            </h3>
            <p className="text-xs sm:text-sm opacity-85 font-semibold">
              Student-owned books available to borrow or exchange across campus meetup spots.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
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
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-950/15 border border-amber-900/30 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-3">
            <span>{loadError}</span>
            {onQueryDatabase && (
              <button
                type="button"
                onClick={() => onQueryDatabase(selectedGenre, searchQuery)}
                className="px-3 py-1.5 rounded-xl bg-[#3E2723] text-[#F5F2EC] text-xs font-bold shrink-0"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {filteredBooks.length === 0 ? (
          <div className="border-2 border-dashed border-[#8C6D53]/50 rounded-3xl p-8 sm:p-16 text-center space-y-3 opacity-90 bg-white/10">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center mx-auto bg-[#3E2723] text-[#C19A6B]">
              <BookOpen className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold">
              {approvedBooks.length === 0
                ? 'No books have been shared by your campus community yet. Be the first to list one!'
                : 'No student-listed books match your search'}
            </h3>
            <p className="text-xs sm:text-sm font-medium opacity-85">
              {approvedBooks.length === 0
                ? 'Click "List a Book You Own" above to share a title from your bookshelf.'
                : 'Try another title, author, ISBN, or post a wanted book request in Browse & Requests.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[430px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredBooks.map((book) => {
              const isWishlisted = wishlist.includes(book.id);
              const canBorrow =
                book.borrowAvailable ??
                (book.lendingMode !== 'Exchange Only' && book.lendingMode !== 'Permanent Swap');
              const canExchange =
                book.exchangeAvailable ?? book.lendingMode !== 'Borrow Only';
              return (
                <div
                  key={book.id}
                  onClick={() => onInspectBook(book)}
                  className={`min-w-0 rounded-3xl sm:rounded-[2rem] overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer group flex flex-col justify-between relative border-2 ${
                    isDarkTheme
                      ? 'bg-[#1D1824] border-white/20 text-white'
                      : 'bg-white border-[#8C6D53]/50 text-[#221814]'
                  }`}
                >
                  <div className="w-full aspect-[3/4] overflow-hidden relative flex items-center justify-center bg-[#2C221E]/10">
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
                      className="absolute top-3 right-3 p-2 rounded-xl bg-white/95 text-black shadow-md transition-all min-h-[36px] min-w-[36px] flex items-center justify-center"
                      title={isWishlisted ? 'Remove from Saved Books' : 'Save Book'}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted ? 'text-[#C19A6B] fill-[#C19A6B]' : 'text-gray-700'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-3.5 sm:p-4 space-y-2 flex-1 flex flex-col justify-between min-w-0">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider opacity-85">
                        <span className="truncate">
                          {canBorrow && canExchange
                            ? 'Borrow / Exchange'
                            : canBorrow
                            ? 'Borrow Only'
                            : 'Exchange Only'}
                        </span>
                        <span className="text-[#C19A6B] shrink-0">{book.genre}</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black group-hover:text-[#C19A6B] transition-colors line-clamp-2 break-words">
                        {book.title}
                      </h3>
                      <p className="text-xs sm:text-sm line-clamp-1 font-medium opacity-85">
                        by {book.author}
                      </p>
                      <p className="text-xs opacity-75 truncate mt-0.5">
                        Owner: {book.student}
                      </p>
                      {book.pickupZone && (
                        <p className="text-[11px] opacity-70 truncate">
                          Meetup: {book.pickupZone}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-current/15 flex items-center justify-between gap-2 text-xs">
                      <span
                        className="px-2 py-0.5 rounded-lg truncate min-w-0 font-bold bg-[#C19A6B]/15 text-[11px]"
                        title={book.condition}
                      >
                        {book.condition}
                      </span>
                      <span className="font-extrabold flex items-center space-x-0.5 shrink-0">
                        <span>View Details</span>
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
    <div className="space-y-6 sm:space-y-8 font-sans text-[#1E1410]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E2723]">
            Student-to-Student Discovery &amp; Requests
          </span>
          <h2 className="text-[clamp(1.75rem,5vw,2.25rem)] font-extrabold leading-tight">
            Browse Books &amp; Wanted Requests
          </h2>
          <p className="text-sm opacity-85 font-medium mt-1">
            Discover books listed by fellow students on campus, or post a wanted request if you need a title nobody has shared yet.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 bg-[#EFE8DC] p-1.5 rounded-2xl border border-[#8C6D53]/40 w-full sm:w-fit shrink-0">
          <button
            onClick={() => setSubTab('catalog')}
            className={`px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
              subTab === 'catalog' ? 'bg-[#3E2723] text-[#F5F2EC] shadow' : 'opacity-75'
            }`}
          >
            All Listings ({approvedBooks.length})
          </button>
          <button
            onClick={() => setSubTab('bounties')}
            className={`px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
              subTab === 'bounties' ? 'bg-[#3E2723] text-[#F5F2EC] shadow' : 'opacity-75'
            }`}
          >
            Wanted ({bounties.filter((b) => b.status === 'Open').length})
          </button>
        </div>
      </div>

      {subTab === 'catalog' ? (
        <>
          {/* Filter Bar */}
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 shadow-sm">
            <div className="relative min-w-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-55" />
              <input
                type="text"
                placeholder="Search title, author, ISBN, zone..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl pl-10 pr-3 py-2.5 text-sm font-semibold min-w-0"
              />
            </div>
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-bold min-w-0"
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
              className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-bold min-w-0"
            >
              <option value="All">All Availability</option>
              <option value="Available">Available to Request</option>
              <option value="Reserved">Reserved (Handover Scheduled)</option>
              <option value="Exchanged">Currently Borrowed / Exchanged</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'title')}
              className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-bold min-w-0"
            >
              <option value="newest">Sort: Newest Listed</option>
              <option value="title">Sort: Title (A–Z)</option>
            </select>
          </div>

          {approvedBooks.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-8 sm:p-12 text-center space-y-2">
              <h3 className="text-base sm:text-lg font-extrabold">
                No books have been shared by your campus community yet. Be the first to list one!
              </h3>
              <p className="text-xs opacity-75">
                Adjust your filters or use "List a Book" to share a book from your own shelf.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[430px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {approvedBooks.map((book) => {
                const isWishlisted = wishlist.includes(book.id);
                const canBorrow =
                  book.borrowAvailable ??
                  (book.lendingMode !== 'Exchange Only' && book.lendingMode !== 'Permanent Swap');
                const canExchange =
                  book.exchangeAvailable ?? book.lendingMode !== 'Borrow Only';
                return (
                  <div
                    key={book.id}
                    onClick={() => onInspectBook(book)}
                    className="min-w-0 bg-white border-2 border-[#8C6D53]/40 rounded-3xl sm:rounded-[2rem] overflow-hidden shadow-md hover:shadow-xl transition-all cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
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
                          className="absolute top-3 right-3 p-2 rounded-xl bg-white/95 text-black shadow-md min-h-[36px] min-w-[36px] flex items-center justify-center"
                          title={isWishlisted ? 'Remove from Saved Books' : 'Save Book'}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isWishlisted ? 'text-[#C19A6B] fill-[#C19A6B]' : 'text-gray-700'
                            }`}
                          />
                        </button>
                      </div>
                      <div className="p-3.5 sm:p-4 space-y-1.5 min-w-0">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase text-[#3E2723]">
                          <span className="truncate">
                            {canBorrow && canExchange
                              ? 'Borrow / Exchange'
                              : canBorrow
                              ? 'Borrow Only'
                              : 'Exchange Only'}
                          </span>
                          <span className="shrink-0">{book.genre}</span>
                        </div>
                        <h3 className="text-sm font-extrabold line-clamp-2 break-words group-hover:text-[#3E2723]">
                          {book.title}
                        </h3>
                        <p className="text-xs opacity-80 font-medium line-clamp-1">
                          by {book.author}
                        </p>
                        <p className="text-[11px] opacity-75 truncate">
                          Owner: {book.student}
                        </p>
                        <p className="text-[11px] opacity-70 truncate">
                          Meetup: {book.pickupZone || CAMPUS_PICKUP_ZONES[0]}
                        </p>
                      </div>
                    </div>
                    <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-2 border-t border-[#8C6D53]/20 flex items-center justify-between gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-lg bg-[#FAF6ED] border border-[#8C6D53]/30 font-bold truncate min-w-0">
                        {book.condition}
                      </span>
                      <span className="font-extrabold text-[#3E2723] flex items-center space-x-0.5 shrink-0">
                        <span>View Details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* Post a Wanted Request */}
          <form
            onSubmit={handlePostBounty}
            className="bg-white border-2 border-[#8C6D53]/45 rounded-3xl sm:rounded-[2rem] p-5 sm:p-6 shadow-xl space-y-4 h-fit min-w-0"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#3E2723]">
                Campus Wanted Board
              </span>
              <h3 className="text-xl font-extrabold">Request a Book from Campus</h3>
              <p className="text-xs opacity-80">
                Looking for a specific textbook, novel, or manga? Let fellow students know what you need!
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
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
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
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase mb-1">Genre</label>
                <select
                  value={bGenre}
                  onChange={(e) => setBGenre(e.target.value)}
                  className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-bold"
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
                  className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase mb-1">
                Exchange Offer / Thank-You Note
              </label>
              <input
                type="text"
                placeholder="E.g., Can exchange with DBMS book or return in 2 weeks"
                value={bOffer}
                onChange={(e) => setBOffer(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>
            <label className="flex items-center space-x-2 text-xs font-bold cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={bUrgent}
                onChange={(e) => setBUrgent(e.target.checked)}
              />
              <span>Mark as Urgent (Exam / Lab Prep)</span>
            </label>
            <button
              type="submit"
              className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-3 rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md min-h-[44px]"
            >
              Post Wanted Request
            </button>
          </form>

          {/* Active Wanted Requests List */}
          <div className="lg:col-span-2 space-y-4 min-w-0">
            {bounties.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-8 sm:p-12 text-center text-sm opacity-80">
                No wanted book requests posted yet. Post one using the form to ask the campus community!
              </div>
            ) : (
              bounties.map((bounty) => (
                <div
                  key={bounty.id}
                  className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-4 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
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
                    <h4 className="text-base sm:text-lg font-extrabold break-words">{bounty.title}</h4>
                    <p className="text-xs opacity-80 break-words">{bounty.authorOrSubject}</p>
                    <p className="text-xs font-semibold text-[#3E2723] break-words">
                      Offer: &ldquo;{bounty.rewardOffer}&rdquo; • Requested by {bounty.requestedBy}
                    </p>
                  </div>

                  {bounty.status === 'Open' && bounty.requesterEmail !== currentUser.email && (
                    <button
                      onClick={() => onFulfillBounty(bounty)}
                      className="w-full sm:w-auto justify-center bg-[#C19A6B] hover:bg-[#B38A5C] text-[#221814] px-5 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider shadow-md shrink-0 flex items-center space-x-1.5 min-h-[44px]"
                    >
                      <span>I Have This Copy</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   6. MY BOOKS, MY REQUESTS, MY ACTIVITY & SAVED BOOKS VIEW
   ========================================================= */
function MyShelfView({
  currentUser,
  books,
  exchanges,
  wishlist,
  readingProgress,
  toggleWishlist,
  onInspectBook,
  onNavigateShare,
  onApproveIncoming,
  onDeclineIncoming,
  onUpdateMyBook,
  onDeleteMyBook,
  onUpdateProgress,
  onRequestReturn,
  onMarkReturned,
}: {
  currentUser: UserSession;
  books: BookItem[];
  exchanges: ExchangeRequest[];
  wishlist: string[];
  readingProgress: Record<string, number>;
  toggleWishlist: (id: string, e?: React.MouseEvent) => void;
  onInspectBook: (b: BookItem) => void;
  onNavigateShare: () => void;
  onApproveIncoming: (reqId: string) => void;
  onDeclineIncoming: (reqId: string) => void;
  onUpdateMyBook: (
    id: string,
    updates: Partial<
      Pick<
        BookItem,
        | 'title'
        | 'author'
        | 'genre'
        | 'condition'
        | 'availability'
        | 'pickupZone'
        | 'lendingMode'
        | 'description'
      >
    >
  ) => void;
  onDeleteMyBook: (bookId: string) => void;
  onUpdateProgress: (bookId: string, pct: number) => void;
  onRequestReturn: (reqId: string, returnNote?: string) => void;
  onMarkReturned: (reqId: string) => void;
}) {
  const [shelfTab, setShelfTab] = useState<'mybooks' | 'requests' | 'activity' | 'saved'>(
    'mybooks'
  );
  const [returnNotes, setReturnNotes] = useState<Record<string, string>>({});
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editGenre, setEditGenre] = useState('Novel');
  const [editCondition, setEditCondition] = useState('Good (Minor wear)');
  const [editPickupZone, setEditPickupZone] = useState(CAMPUS_PICKUP_ZONES[0]);
  const [editLendingMode, setEditLendingMode] = useState<LendingMode>('Borrow or Exchange');
  const [editAvailability, setEditAvailability] = useState<BookItem['availability']>('Available');
  const [editDescription, setEditDescription] = useState('');

  const myBooks = books.filter(
    (b) => b.studentEmail === currentUser.email || b.student === currentUser.name
  );
  const myOutgoing = exchanges.filter((e) => e.requesterEmail === currentUser.email);
  const myIncoming = exchanges.filter((e) => e.ownerEmail === currentUser.email);
  const myActivity = exchanges.filter(
    (e) =>
      (e.requesterEmail === currentUser.email || e.ownerEmail === currentUser.email) &&
      (e.status === 'Completed' ||
        e.status === 'Approved for Pickup' ||
        e.status === 'Return Requested' ||
        e.status === 'Returned' ||
        Boolean(e.returnedAt))
  );
  const savedBooks = books.filter((b) => wishlist.includes(b.id));

  const startEditing = (book: BookItem) => {
    setEditingBookId(book.id);
    setEditTitle(book.title);
    setEditAuthor(book.author);
    setEditGenre(book.genre || 'Novel');
    setEditCondition(book.condition || 'Good (Minor wear)');
    setEditPickupZone(book.pickupZone || CAMPUS_PICKUP_ZONES[0]);
    setEditLendingMode(book.lendingMode || 'Borrow or Exchange');
    setEditAvailability(book.availability || 'Available');
    setEditDescription(book.description || '');
  };

  const saveEdit = (e: React.FormEvent, bookId: string) => {
    e.preventDefault();
    if (!editTitle.trim() || !editAuthor.trim()) return;
    onUpdateMyBook(bookId, {
      title: editTitle.trim(),
      author: editAuthor.trim(),
      genre: editGenre,
      condition: editCondition,
      pickupZone: editPickupZone,
      lendingMode: editLendingMode,
      availability: editAvailability,
      description: editDescription.trim(),
    });
    setEditingBookId(null);
  };

  const statusExplanation = (req: ExchangeRequest) => {
    if (req.status === 'Pending') {
      return 'Waiting for the book owner or platform Admin to review and approve your request.';
    }
    if (req.status === 'Approved for Pickup') {
      return `Approved! Meet ${req.ownerName} at ${req.pickupZone} (${req.preferredSlot}) and share PIN #${req.pickupPin || '----'} to confirm handover.`;
    }
    if (req.status === 'Declined') {
      return 'This request was declined because the book was already claimed or unavailable at that time.';
    }
    if (req.status === 'Return Requested') {
      return `Return request sent on ${req.returnRequestedAt || 'today'} — Admin Portal and ${req.ownerName} have been notified to confirm the return.`;
    }
    if (req.status === 'Returned' || req.returnedAt) {
      return `Returned to ${req.ownerName} on ${req.returnedAt || 'today'}.`;
    }
    if (req.status === 'Completed' && req.exchangeType === 'Borrow') {
      return `Active borrowing in progress. Coordinate the return with ${req.ownerName} and click Send Return Request when returning${req.dueDate ? ` (target return: ${req.dueDate})` : ''}.`;
    }
    return 'Exchange completed with the book owner.';
  };

  return (
    <div className="space-y-6 sm:space-y-8 font-sans text-[#1E1410]">
      <div className="border-2 border-[#8C6D53]/40 rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-7 md:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white">
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E2723]">
            Personal Campus Bookshelf
          </span>
          <h2 className="text-[clamp(1.6rem,4.8vw,2.25rem)] font-extrabold leading-tight">
            Your bookshelf, shared with campus.
          </h2>
          <p className="text-sm opacity-85 font-medium">
            Manage books you own, track incoming and outgoing borrow or exchange requests, and review your sharing history.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-bold">
            <span className="px-3 py-1 rounded-full bg-[#EFE8DC] text-[#3E2723] border border-[#8C6D53]/30 max-w-full truncate">
              {currentUser.name}
            </span>
            {currentUser.studentId && (
              <span className="px-3 py-1 rounded-full bg-[#FAF6ED] font-mono border border-[#8C6D53]/30">
                ID: {currentUser.studentId}
              </span>
            )}
            {currentUser.department && (
              <span className="px-3 py-1 rounded-full bg-[#FAF6ED] border border-[#8C6D53]/30 max-w-full truncate">
                {currentUser.department}
              </span>
            )}
            {currentUser.semester && (
              <span className="px-3 py-1 rounded-full bg-[#FAF6ED] border border-[#8C6D53]/30">
                Sem {currentUser.semester}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border-2 border-[#8C6D53]/40 bg-[#FAF6ED]">
            {[
              { id: 'mybooks', label: 'My Books', count: myBooks.length },
              {
                id: 'requests',
                label: 'Requests',
                count: myOutgoing.length + myIncoming.length,
              },
              { id: 'activity', label: 'Activity', count: myActivity.length },
              { id: 'saved', label: 'Saved', count: savedBooks.length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setShelfTab(tab.id as any)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] ${
                  shelfTab === tab.id
                    ? 'bg-[#3E2723] text-[#F5F2EC] shadow-md font-extrabold'
                    : 'opacity-80 hover:opacity-100'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
          <button
            onClick={onNavigateShare}
            className="w-full sm:w-auto px-4 py-2.5 rounded-2xl bg-[#C19A6B] hover:bg-[#B38A5C] text-[#221814] text-xs font-extrabold uppercase tracking-wider shadow-md flex items-center justify-center space-x-1.5 shrink-0 min-h-[44px]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add a Book</span>
          </button>
        </div>
      </div>

      {/* TAB 1: MY BOOKS (Books I own & listed) */}
      {shelfTab === 'mybooks' && (
        <div className="space-y-4">
          {myBooks.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-8 sm:p-12 text-center space-y-4">
              <p className="text-sm sm:text-base font-bold text-[#2C1810]">
                Your bookshelf is waiting to be shared. List your first book and let another student discover it.
              </p>
              <button
                onClick={onNavigateShare}
                className="inline-flex items-center space-x-2 px-5 py-3 rounded-2xl bg-[#3E2723] text-[#F5F2EC] text-xs font-extrabold uppercase tracking-wider min-h-[44px]"
              >
                <PlusCircle className="w-4 h-4 text-[#C19A6B]" />
                <span>List Your First Book</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {myBooks.map((book) => {
                const isEditing = editingBookId === book.id;
                return (
                  <div
                    key={book.id}
                    className="min-w-0 border-2 border-[#8C6D53]/40 rounded-3xl sm:rounded-[2rem] p-4 sm:p-5 shadow-md space-y-4 bg-white flex flex-col justify-between"
                  >
                    {isEditing ? (
                      <form onSubmit={(e) => saveEdit(e, book.id)} className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold uppercase text-[#3E2723]">
                            Edit Book Listing
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingBookId(null)}
                            className="text-xs font-bold opacity-70 hover:opacity-100"
                          >
                            Cancel
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="Book title"
                          className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
                        />
                        <input
                          type="text"
                          required
                          value={editAuthor}
                          onChange={(e) => setEditAuthor(e.target.value)}
                          placeholder="Author"
                          className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-semibold"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={editGenre}
                            onChange={(e) => setEditGenre(e.target.value)}
                            className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-2.5 py-2 text-xs font-bold"
                          >
                            {GENRES.filter((g) => g.id !== 'All').map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.id}
                              </option>
                            ))}
                          </select>
                          <select
                            value={editCondition}
                            onChange={(e) => setEditCondition(e.target.value)}
                            className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-2.5 py-2 text-xs font-bold"
                          >
                            <option value="Like New">Like New</option>
                            <option value="Good (Minor wear)">Good (Minor wear)</option>
                            <option value="Acceptable (Highlighted pages)">
                              Acceptable (Highlighted)
                            </option>
                            <option value="Heavily Used">Heavily Used</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={editLendingMode}
                            onChange={(e) => setEditLendingMode(e.target.value as LendingMode)}
                            className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-2.5 py-2 text-xs font-bold"
                          >
                            <option value="Borrow or Exchange">Borrow or Exchange</option>
                            <option value="Borrow Only">Borrow Only</option>
                            <option value="Exchange Only">Exchange Only</option>
                          </select>
                          <select
                            value={editAvailability}
                            onChange={(e) =>
                              setEditAvailability(e.target.value as BookItem['availability'])
                            }
                            className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-2.5 py-2 text-xs font-bold"
                          >
                            <option value="Available">Available</option>
                            <option value="Reserved">Reserved</option>
                            <option value="Exchanged">Borrowed / Exchanged</option>
                          </select>
                        </div>
                        <select
                          value={editPickupZone}
                          onChange={(e) => setEditPickupZone(e.target.value)}
                          className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-2.5 py-2 text-xs font-bold"
                        >
                          {CAMPUS_PICKUP_ZONES.map((z) => (
                            <option key={z} value={z}>
                              {z}
                            </option>
                          ))}
                        </select>
                        <textarea
                          rows={2}
                          value={editDescription}
                          onChange={(e) => setEditDescription(e.target.value)}
                          placeholder="Notes on condition or meetup timing..."
                          className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-medium"
                        />
                        <button
                          type="submit"
                          className="w-full bg-[#3E2723] text-[#F5F2EC] py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider"
                        >
                          Save Listing Changes
                        </button>
                      </form>
                    ) : (
                      <>
                        <div
                          onClick={() => onInspectBook(book)}
                          className="flex items-start space-x-4 cursor-pointer"
                        >
                          <img
                            src={book.processedImage}
                            alt={book.title}
                            className="w-16 h-22 object-cover rounded-xl border border-[#8C6D53]/40 shrink-0"
                          />
                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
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
                              <span className="text-[10px] font-bold text-[#3E2723] bg-[#FAF6ED] px-2 py-0.5 rounded-full border border-[#8C6D53]/25">
                                {book.lendingMode || 'Borrow or Exchange'}
                              </span>
                            </div>
                            <h3 className="text-sm font-extrabold line-clamp-1">{book.title}</h3>
                            <p className="text-xs opacity-75">{book.author}</p>
                            <p className="text-[11px] opacity-70 truncate">
                              Meetup: {book.pickupZone || CAMPUS_PICKUP_ZONES[0]}
                            </p>
                            {book.adminNotes && (
                              <p className="text-[11px] bg-[#FAF6ED] p-2 rounded-xl border border-[#8C6D53]/25 mt-1">
                                Admin Note: &ldquo;{book.adminNotes}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="pt-3 border-t border-[#8C6D53]/25 flex items-center justify-between text-xs font-semibold">
                          <span className="font-extrabold text-[#3E2723]">
                            {book.availability} • {book.condition}
                          </span>
                          <div className="flex items-center space-x-1">
                            <button
                              type="button"
                              onClick={() => startEditing(book)}
                              className="p-1.5 rounded-lg text-[#3E2723] hover:bg-[#EFE8DC]"
                              title="Edit listing"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMyBook(book.id)}
                              className="p-1.5 rounded-lg text-red-900 hover:bg-red-950/10"
                              title="Remove listing"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY REQUESTS (Outgoing & Incoming) */}
      {shelfTab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Requests I Sent */}
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-4 shadow-md">
            <div>
              <h3 className="text-lg font-extrabold">My Borrowing &amp; Exchange Requests</h3>
              <p className="text-xs opacity-75">
                Submit a borrowing or exchange request on any book card and follow its progress here.
              </p>
            </div>
            {myOutgoing.length === 0 ? (
              <p className="text-xs opacity-75 py-8 text-center bg-[#FAF6ED] rounded-2xl border border-dashed border-[#8C6D53]/30">
                You haven&rsquo;t requested any books yet. Browse Campus Books and choose Request to Borrow or Propose Exchange.
              </p>
            ) : (
              myOutgoing.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#3E2723]">
                        {req.exchangeType === 'Borrow' ? 'Borrowing Request' : 'Book Exchange Proposal'}
                      </span>
                      <div className="font-extrabold text-sm">{req.bookTitle}</div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 flex items-center space-x-1 ${
                        req.status === 'Completed' ||
                        req.status === 'Approved for Pickup' ||
                        req.status === 'Returned'
                          ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                          : req.status === 'Declined'
                          ? 'bg-red-950/15 text-red-900 border-red-900/30'
                          : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                      }`}
                    >
                      {(req.status === 'Pending' || req.status === 'Return Requested') && (
                        <Clock className="w-3 h-3" />
                      )}
                      {req.status === 'Declined' && <XCircle className="w-3 h-3" />}
                      {(req.status === 'Approved for Pickup' ||
                        req.status === 'Completed' ||
                        req.status === 'Returned') && <CheckCircle2 className="w-3 h-3" />}
                      <span>
                        {req.status === 'Approved for Pickup'
                          ? 'Approved'
                          : req.status === 'Declined'
                          ? 'Rejected'
                          : req.status}
                      </span>
                    </span>
                  </div>
                  <p className="text-xs opacity-85">
                    Owner: <strong>{req.ownerName}</strong> • Meetup: {req.pickupZone}
                  </p>
                  {req.offeredBookTitle && (
                    <p className="text-xs font-semibold text-[#3E2723]">
                      Book offered in exchange: {req.offeredBookTitle}
                    </p>
                  )}
                  <p className="text-xs bg-white/80 rounded-xl p-2.5 border border-[#8C6D53]/20 text-[#2C1810]">
                    {statusExplanation(req)}
                  </p>
                  {req.status === 'Completed' &&
                    req.exchangeType === 'Borrow' &&
                    !req.returnedAt && (
                      <button
                        type="button"
                        onClick={() => onRequestReturn(req.id, returnNotes[req.id])}
                        className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#C19A6B]" />
                        <span>Send Return Request to Owner &amp; Admin</span>
                      </button>
                    )}
                  {req.pickupPin && req.status === 'Approved for Pickup' && (
                    <div className="bg-[#3E2723] text-[#F5F2EC] rounded-xl p-3 flex items-center justify-between text-xs">
                      <span className="flex items-center space-x-1.5 font-bold">
                        <KeyRound className="w-4 h-4 text-[#C19A6B]" />
                        <span>Handover Verification PIN:</span>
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

          {/* Incoming Requests for Books I Own */}
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-4 shadow-md">
            <div>
              <h3 className="text-lg font-extrabold">Incoming Requests for My Books</h3>
              <p className="text-xs opacity-75">
                Accept or decline requests from fellow students who want to borrow or exchange your listed books.
              </p>
            </div>
            {myIncoming.length === 0 ? (
              <p className="text-xs opacity-75 py-8 text-center bg-[#FAF6ED] rounded-2xl border border-dashed border-[#8C6D53]/30">
                No students have requested your listed books yet.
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
                      {req.status === 'Approved for Pickup'
                        ? 'Approved'
                        : req.status === 'Declined'
                        ? 'Rejected'
                        : req.status}
                    </span>
                  </div>
                  {req.offeredBookTitle && (
                    <p className="text-xs font-semibold text-[#3E2723]">
                      Offered in exchange: {req.offeredBookTitle}
                    </p>
                  )}
                  <p className="text-xs opacity-85">&ldquo;{req.note}&rdquo;</p>
                  <div className="text-[11px] opacity-75">
                    Meetup Spot: {req.pickupZone} • {req.preferredSlot}
                  </div>

                  {req.status === 'Pending' && (
                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        onClick={() => onApproveIncoming(req.id)}
                        className="flex-1 bg-[#3E2723] text-[#F5F2EC] py-2 rounded-xl text-xs font-bold"
                      >
                        Accept &amp; Generate Handover PIN
                      </button>
                      <button
                        onClick={() => onDeclineIncoming(req.id)}
                        className="px-3 py-2 rounded-xl border border-red-900/35 text-red-900 text-xs font-bold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                  {req.status === 'Return Requested' && (
                    <button
                      onClick={() => onMarkReturned(req.id)}
                      className="w-full bg-emerald-800 hover:bg-emerald-700 text-white py-2 rounded-xl text-xs font-bold"
                    >
                      Confirm Book Received Back &amp; Restore Listing
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MY ACTIVITY (Borrowing & Exchange History) */}
      {shelfTab === 'activity' && (
        <div className="space-y-4">
          {myActivity.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-12 text-center text-sm opacity-80">
              Your approved borrowings and completed book exchanges will appear here with dates, progress, and return tracking.
            </div>
          ) : (
            myActivity.map((item) => {
              const isBorrower = item.requesterEmail === currentUser.email;
              const isReturned = item.status === 'Returned' || Boolean(item.returnedAt);
              const isReturnRequested = item.status === 'Return Requested';
              const isActiveBorrow =
                item.status === 'Completed' &&
                item.exchangeType === 'Borrow' &&
                !isReturned &&
                isBorrower;
              const pct = readingProgress[item.bookId] ?? 25;
              return (
                <div
                  key={item.id}
                  className="border-2 border-[#8C6D53]/40 rounded-3xl sm:rounded-[2rem] p-4 sm:p-6 bg-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6"
                >
                  <div className="flex items-start space-x-3.5 sm:space-x-5 min-w-0">
                    <img
                      src={item.bookImage}
                      alt={item.bookTitle}
                      className="w-16 h-24 sm:w-20 sm:h-28 object-cover rounded-xl sm:rounded-2xl border border-[#8C6D53]/40 shrink-0"
                    />
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-3 py-0.5 rounded-full text-[10px] font-bold border ${
                            isReturnRequested
                              ? 'bg-amber-950/15 text-amber-950 border-amber-900/30'
                              : 'bg-emerald-950/15 text-emerald-900 border-emerald-900/25'
                          }`}
                        >
                          {isReturned
                            ? 'Returned to Owner'
                            : isReturnRequested
                            ? 'Return Sent to Admin & Owner'
                            : item.status === 'Approved for Pickup'
                            ? 'Ready for Meetup'
                            : item.exchangeType === 'Borrow'
                            ? 'Active Borrowing'
                            : 'Completed Exchange'}
                        </span>
                        <span className="text-[11px] font-semibold opacity-75 break-words">
                          Requested: {item.createdAt}
                          {item.completedAt ? ` • Handover: ${item.completedAt}` : ''}
                          {item.dueDate && !isReturned ? ` • Target return: ${item.dueDate}` : ''}
                          {item.returnRequestedAt && !isReturned
                            ? ` • Return Requested: ${item.returnRequestedAt}`
                            : ''}
                          {item.returnedAt ? ` • Returned: ${item.returnedAt}` : ''}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-xl font-extrabold break-words">{item.bookTitle}</h3>
                      <p className="text-xs opacity-80 break-words">
                        by {item.bookAuthor} •{' '}
                        {isBorrower ? `Owner: ${item.ownerName}` : `Borrower/Peer: ${item.requesterName}`} •{' '}
                        {item.pickupZone}
                      </p>
                      {item.offeredBookTitle && (
                        <p className="text-xs font-semibold text-[#3E2723] break-words">
                          Exchanged with: {item.offeredBookTitle}
                        </p>
                      )}
                      {isReturnRequested && item.returnNote && (
                        <p className="text-xs text-amber-950 bg-amber-950/10 rounded-xl px-3 py-1.5 border border-amber-900/25 break-words">
                          Return update sent to Admin Portal &amp; owner: &ldquo;{item.returnNote}&rdquo;
                        </p>
                      )}
                      {isActiveBorrow && (
                        <>
                          <p className="text-xs opacity-80 pt-1">
                            Coordinate the return with the book owner and send a return request so Admin Portal and the owner receive the update.
                          </p>
                          <div className="pt-1 flex items-center space-x-3">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={pct}
                              onChange={(e) =>
                                onUpdateProgress(item.bookId, Number(e.target.value))
                              }
                              className="flex-1 min-w-0 max-w-[180px] accent-[#3E2723]"
                            />
                            <span className="text-xs font-extrabold shrink-0">{pct}% read</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {isActiveBorrow && (
                    <div className="flex flex-col gap-2 shrink-0 w-full md:w-64">
                      <input
                        type="text"
                        placeholder="Return spot/time note (optional)..."
                        value={returnNotes[item.id] || ''}
                        onChange={(e) =>
                          setReturnNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-medium"
                      />
                      <button
                        onClick={() => onRequestReturn(item.id, returnNotes[item.id])}
                        className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-5 py-3 rounded-2xl text-xs font-bold flex items-center justify-center space-x-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#C19A6B]" />
                        <span>Send Return Request</span>
                      </button>
                    </div>
                  )}
                  {!isBorrower && isReturnRequested && (
                    <button
                      onClick={() => onMarkReturned(item.id)}
                      className="bg-emerald-800 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl text-xs font-bold shrink-0"
                    >
                      Confirm Received Back
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: SAVED BOOKS */}
      {shelfTab === 'saved' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {savedBooks.length === 0 ? (
            <div className="col-span-full bg-white border-2 border-dashed border-[#8C6D53]/40 rounded-3xl p-12 text-center opacity-80">
              No saved books yet. Tap the heart icon on any student-listed book to bookmark it here.
            </div>
          ) : (
            savedBooks.map((book) => (
              <div
                key={book.id}
                onClick={() => onInspectBook(book)}
                className="border-2 border-[#8C6D53]/40 rounded-[2rem] p-5 shadow-md space-y-4 cursor-pointer hover:shadow-xl transition-all bg-white"
              >
                <div className="flex items-center space-x-4">
                  <img
                    src={book.processedImage}
                    alt={book.title}
                    className="w-16 h-20 object-cover rounded-xl border border-[#8C6D53]/40"
                  />
                  <div className="space-y-1 flex-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase text-[#3E2723]">
                      {book.genre} • {book.availability}
                    </span>
                    <h3 className="text-sm font-extrabold line-clamp-1">{book.title}</h3>
                    <p className="text-xs opacity-75">
                      {book.author} • Owner: {book.student}
                    </p>
                  </div>
                  <button
                    onClick={(e) => toggleWishlist(book.id, e)}
                    className="p-2 text-[#C19A6B]"
                    title="Remove from Saved Books"
                  >
                    <Heart className="w-5 h-5 fill-[#C19A6B]" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   7. CAMPUS READING COMMUNITY & UPDATES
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
      {/* Platform & Campus Updates */}
      {sortedAnnouncements.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center space-x-2 text-xs font-extrabold uppercase tracking-[0.2em] text-[#3E2723]">
            <Megaphone className="w-4 h-4 text-[#8C6D53]" />
            <span>Campus Exchange Updates</span>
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
          <div>
            <h3 className="text-xl font-extrabold">Campus Reading Community</h3>
            <p className="text-xs opacity-75">
              Share recommendations, organize peer reading meetups, or propose student book swaps.
            </p>
          </div>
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
          placeholder="Share a book review, host a peer reading meetup on campus, or propose a book exchange..."
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
          className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-2xl p-4 text-sm font-semibold focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
        />

        {postTag === 'Study Circle' && (
          <input
            type="text"
            placeholder="Meetup Spot & Time (e.g., Main Academic Block • Sat 11 AM)"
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
            Post to Community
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
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                  >
                    <input
                      type="text"
                      placeholder="Write a reply..."
                      value={replyInputs[post.id] || ''}
                      onChange={(e) =>
                        setReplyInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      className="flex-1 min-w-0 bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                    />
                    <button
                      type="submit"
                      className="bg-[#3E2723] text-[#F5F2EC] px-4 py-2.5 rounded-xl text-xs font-bold min-h-[40px] shrink-0"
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
   8. LIST A BOOK YOU OWN VIEW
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
  const [lendingMode, setLendingMode] = useState<LendingMode>('Borrow or Exchange');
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
    'Saving your uploaded cover photo...',
    'Framing cover portrait for campus discovery...',
    'Formatting sharing and meetup details...',
    'Preparing your student book listing...',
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
      borrowAvailable: lendingMode !== 'Exchange Only',
      exchangeAvailable: lendingMode !== 'Borrow Only',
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
        'Shared by a campus student on ALMANAK for peer borrowing or exchange.',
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
        setSubmitError(insertRes.message || 'This ISBN is already listed.');
        return;
      }
    }
    setIsSubmitting(false);
    onBookSubmitted(newBook, prefillBounty?.id);
  };

  return (
    <div className="max-w-2xl mx-auto border-2 border-[#8C6D53]/50 rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 md:p-12 shadow-2xl space-y-6 sm:space-y-8 bg-white font-sans text-[#1E1410]">
      {prefillBounty && (
        <div className="bg-emerald-950/10 border border-emerald-900/30 rounded-2xl p-3.5 text-xs font-bold text-emerald-900">
          Answering Wanted Request from {prefillBounty.requestedBy}: &ldquo;{prefillBounty.title}&rdquo;
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-[0.14em] sm:tracking-[0.2em] opacity-80">
          <span>Step {step} of 3</span>
          <span className="text-[#3E2723] font-extrabold">List a Book You Own</span>
        </div>
        <h2 className="text-[clamp(1.5rem,4.5vw,1.875rem)] font-extrabold leading-tight">
          {step === 1 && 'Upload Book Cover Photo'}
          {step === 2 && 'Book Details & Campus Meetup Spot'}
          {step === 3 && 'Preview & Publish Listing'}
        </h2>
        <div className="w-full bg-[#3E2723]/10 h-2.5 rounded-full overflow-hidden mt-3">
          <div
            className="bg-[#3E2723] h-full rounded-full transition-all duration-500"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      {isProcessing && (
        <div className="py-10 sm:py-12 text-center space-y-6 border-2 border-[#8C6D53]/40 rounded-3xl p-5 sm:p-8 bg-[#FAF6ED]">
          <div className="w-16 h-16 bg-[#3E2723] text-[#C19A6B] rounded-3xl flex items-center justify-center mx-auto shadow-xl animate-pulse">
            <Cpu className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-extrabold">Preparing Your Listing Preview</h3>
            <p className="text-xs font-bold text-[#3E2723]">{pipelineSteps[processingStage]}</p>
          </div>
        </div>
      )}

      {!isProcessing && step === 1 && (
        <form onSubmit={simulatePipelineAndNext} className="space-y-6">
          <div className="border-2 border-dashed border-[#8C6D53]/60 rounded-3xl p-5 sm:p-8 text-center hover:border-[#3E2723] transition-colors relative bg-[#FAF6ED]">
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
                <p className="text-sm font-extrabold">Drag &amp; drop a cover photo or click to browse</p>
                <p className="text-xs opacity-75">
                  Other students see this photo to check your book&rsquo;s cover and physical condition.
                </p>
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={!previewUrl}
            className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-50 text-[#F5F2EC] font-bold py-3.5 rounded-2xl shadow-xl text-xs uppercase tracking-wider min-h-[44px]"
          >
            Continue to Book Details →
          </button>
        </form>
      )}

      {!isProcessing && step === 2 && (
        <form onSubmit={simulatePipelineAndNext} className="space-y-4">
          <div className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810]">
              Auto-Fill Published Book Info (Google Books / Open Library)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Enter ISBN-13, ISBN-10, or Book Title..."
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                className="flex-1 min-w-0 bg-white border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-medium"
              />
              <button
                type="button"
                disabled={isLookingUp}
                onClick={handleBookLookup}
                className="px-4 py-2.5 rounded-xl bg-[#3E2723] text-[#F5F2EC] text-xs font-bold uppercase tracking-wider disabled:opacity-60 shrink-0 min-h-[42px]"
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
                Campus Meetup Spot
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
              <label className="block text-xs font-bold uppercase mb-1">
                Borrow / Exchange Availability
              </label>
              <select
                value={lendingMode}
                onChange={(e) => setLendingMode(e.target.value as LendingMode)}
                className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-xs font-bold"
              >
                <option value="Borrow or Exchange">Open to Borrow or Exchange</option>
                <option value="Borrow Only">Borrow Only (Return to me)</option>
                <option value="Exchange Only">Exchange Only (Swap book for book)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">
              Course / Subject Tag (Optional)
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
            <label className="block text-xs font-bold uppercase mb-1">
              Notes for Fellow Students
            </label>
            <textarea
              rows={3}
              placeholder="Edition details, preferred swap titles, or meetup availability..."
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

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-6 py-3 rounded-2xl bg-[#3E2723]/10 font-bold text-xs min-h-[44px]"
            >
              ← Back
            </button>
            <button
              type="submit"
              className="flex-1 bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] font-bold py-3.5 rounded-2xl shadow-xl text-xs uppercase tracking-wider min-h-[44px]"
            >
              Preview Book Listing →
            </button>
          </div>
        </form>
      )}

      {!isProcessing && step === 3 && (
        <div className="space-y-6">
          <div className="border border-[#8C6D53]/40 rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6 bg-[#FAF6ED]">
            <img
              src={previewUrl!}
              alt="Listing preview"
              className="w-28 h-36 object-cover rounded-2xl shadow-lg border border-[#8C6D53]/40"
            />
            <div className="space-y-1.5 text-left flex-1">
              <span className="px-3 py-1 bg-emerald-950/15 text-emerald-900 rounded-full text-[10px] font-extrabold border border-emerald-900/25">
                {lendingMode}
              </span>
              <h3 className="text-xl font-extrabold">{title}</h3>
              <p className="text-xs font-medium">
                by {author} • <strong className="text-[#3E2723]">{genre}</strong>
              </p>
              <p className="text-xs font-semibold">Condition: {condition}</p>
              <p className="text-xs opacity-80">Meetup Spot: {pickupZone}</p>
            </div>
          </div>

          <div className="bg-amber-950/15 border-2 border-amber-900/30 rounded-2xl p-4 text-xs text-amber-900 flex items-start space-x-3 font-semibold">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <p className="font-extrabold">Platform Admin Listing Review</p>
              <p className="mt-0.5 opacity-95">
                Your listing enters <strong>Pending Review</strong> and appears in Campus Discovery once an Admin confirms the cover photo and details.
              </p>
            </div>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-2xl bg-red-950/15 border border-red-900/30 text-sm font-bold text-red-900">
              {submitError}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={isSubmitting}
              className="px-6 py-3 rounded-2xl bg-[#3E2723]/10 font-bold text-xs min-h-[44px]"
            >
              ← Edit Details
            </button>
            <button
              type="button"
              onClick={finalSubmit}
              disabled={isSubmitting}
              className="flex-1 bg-[#C19A6B] hover:bg-[#B38A5C] text-[#221814] font-extrabold py-3.5 rounded-2xl shadow-xl text-xs uppercase tracking-wider flex items-center justify-center space-x-2 min-h-[44px]"
            >
              {isSubmitting ? (
                <span>Submitting...</span>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Submit Book Listing</span>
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
