import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookCopy,
  BookOpen,
  Calendar,
  Camera,
  CheckCheck,
  CheckCircle2,
  Clock,
  Flame,
  Globe,
  GraduationCap,
  Handshake,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Tv,
  User,
  XCircle,
} from 'lucide-react';
import { CAMPUS_PICKUP_ZONES } from '@/data/campusSeed';
import { RealBookLookupResult, searchPublishedBooks } from '@/services/bookMetadataService';
import { supabaseService } from '@/services/supabaseService';
import {
  BookItem,
  CampusNotification,
  ExchangeRequest,
  StudentNavTab,
  UserSession,
} from '@/types/campus';

const GENRE_OPTIONS = [
  { id: 'All', label: 'All Genres', icon: Globe },
  { id: 'Mystery/Thriller', label: 'Mystery / Thriller', icon: Flame },
  { id: 'Anime', label: 'Anime', icon: Tv },
  { id: 'Manga', label: 'Manga', icon: BookCopy },
  { id: 'Academic', label: 'Academic', icon: GraduationCap },
  { id: 'Novel', label: 'Novel', icon: BookOpen },
];

const FALLBACK_COVER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420"><rect width="300" height="420" fill="#2C1810"/><rect x="18" y="18" width="264" height="384" rx="14" fill="none" stroke="#C19A6B" stroke-width="2" stroke-opacity="0.5"/><text x="150" y="205" font-family="Georgia,serif" font-size="22" font-weight="bold" fill="#F5F2EC" text-anchor="middle">ALMANAK</text><text x="150" y="232" font-family="sans-serif" font-size="11" fill="#C19A6B" text-anchor="middle">CAMPUS BOOK</text></svg>`
  );

export function isOwnBookListing(book: BookItem, user: UserSession): boolean {
  return Boolean(
    (book.ownerAuthId && user.authUserId && book.ownerAuthId === user.authUserId) ||
      (book.studentEmail && book.studentEmail.toLowerCase() === user.email.toLowerCase())
  );
}

export function isAvailableCampusBook(book: BookItem): boolean {
  const hasRealOwner = Boolean(book.ownerAuthId || book.studentEmail);
  return hasRealOwner && book.status === 'Approved' && book.availability === 'Available';
}

export function computeDeadlineState(deadlineStr?: string): {
  isOverdue: boolean;
  daysDiff: number;
  label: string;
  formattedDate: string;
} {
  if (!deadlineStr) {
    return { isOverdue: false, daysDiff: 0, label: 'No deadline set', formattedDate: 'Not set' };
  }
  const deadline = new Date(deadlineStr);
  if (Number.isNaN(deadline.getTime())) {
    return { isOverdue: false, daysDiff: 0, label: deadlineStr, formattedDate: deadlineStr };
  }
  const now = new Date();
  const formattedDate = deadline.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const diffMs = deadline.getTime() - now.getTime();
  if (diffMs < 0) {
    const overdueDays = Math.max(1, Math.ceil(Math.abs(diffMs) / 86400000));
    return {
      isOverdue: true,
      daysDiff: overdueDays,
      label: `Overdue by ${overdueDays} day${overdueDays === 1 ? '' : 's'}`,
      formattedDate,
    };
  }
  const remainingDays = Math.max(0, Math.ceil(diffMs / 86400000));
  return {
    isOverdue: false,
    daysDiff: remainingDays,
    label:
      remainingDays === 0
        ? 'Due today'
        : `${remainingDays} day${remainingDays === 1 ? '' : 's'} remaining`,
    formattedDate,
  };
}

function defaultDeadlineDate(days = 14): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function matchesSearch(book: BookItem, raw: string): boolean {
  const q = raw.trim().toLowerCase();
  if (!q) return true;
  return [
    book.title,
    book.author,
    book.genre,
    book.student,
    book.ownerDepartment || '',
    book.pickupZone || '',
    book.isbn || '',
  ]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

/* =========================================================
   1. HOME VIEW
   ========================================================= */
export function StudentHomeView({
  currentUser,
  books,
  exchanges,
  notifications,
  onNavigate,
  onInspectBook,
  onOpenNotification,
}: {
  currentUser: UserSession;
  books: BookItem[];
  exchanges: ExchangeRequest[];
  notifications: CampusNotification[];
  onNavigate: (tab: StudentNavTab) => void;
  onInspectBook: (b: BookItem) => void;
  onOpenNotification: (n: CampusNotification) => void;
}) {
  const email = currentUser.email.toLowerCase();
  const firstName = currentUser.name.split('(')[0].trim();

  const myListedCount = books.filter(
    (b) => isOwnBookListing(b, currentUser) && b.status !== 'Removed'
  ).length;
  const activeBorrowedCount = exchanges.filter(
    (e) => e.requesterEmail.toLowerCase() === email && e.status === 'Active'
  ).length;
  const incomingPendingCount = exchanges.filter(
    (e) => e.ownerEmail.toLowerCase() === email && (e.status === 'Pending' || e.status === 'Accepted')
  ).length;
  const outgoingActiveCount = exchanges.filter(
    (e) =>
      e.requesterEmail.toLowerCase() === email && (e.status === 'Pending' || e.status === 'Accepted')
  ).length;

  const recentAvailableBooks = books.filter(isAvailableCampusBook).slice(0, 6);
  const importantNotifs = notifications
    .filter((n) => n.targetEmail.toLowerCase() === email || n.targetEmail === 'ALL')
    .slice(0, 5);

  return (
    <div className="space-y-8 font-sans">
      <section className="rounded-3xl bg-[#EFE8DC] border-2 border-[#8C6D53]/40 p-5 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6D53]">
              Student Dashboard
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-extrabold text-[#1E1410] break-words">
              Welcome back, {firstName}
            </h2>
            <p className="text-sm sm:text-base text-[#4A3B31]">
              Upload books you own, discover peer listings across campus, and arrange direct meetups.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="px-4 py-2.5 rounded-2xl bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] text-sm font-bold flex items-center gap-2 min-h-[44px]"
            >
              <span>Discover Books</span>
              <ArrowRight className="w-4 h-4 text-[#C19A6B]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('my-books')}
              className="px-4 py-2.5 rounded-2xl bg-white hover:bg-[#FAF6ED] text-[#2C1810] border-2 border-[#8C6D53]/45 text-sm font-bold flex items-center gap-2 min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Upload a Book</span>
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Books Listed',
            value: myListedCount,
            hint: 'On your shelf',
            tab: 'my-books' as StudentNavTab,
          },
          {
            label: 'Currently Borrowed',
            value: activeBorrowedCount,
            hint: 'Active loans',
            tab: 'my-borrowings' as StudentNavTab,
          },
          {
            label: 'Incoming Requests',
            value: incomingPendingCount,
            hint: 'For your books',
            tab: 'my-requests' as StudentNavTab,
          },
          {
            label: 'Outgoing Requests',
            value: outgoingActiveCount,
            hint: 'Awaiting owner',
            tab: 'my-requests' as StudentNavTab,
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.tab)}
            className="text-left p-4 sm:p-5 rounded-3xl bg-white border-2 border-[#8C6D53]/30 hover:border-[#3E2723] shadow-sm transition-all min-w-0"
          >
            <div className="text-xs font-bold uppercase tracking-wider text-[#8C6D53] truncate">
              {card.label}
            </div>
            <div className="text-3xl sm:text-4xl font-serif font-extrabold text-[#1E1410] mt-1">
              {card.value}
            </div>
            <div className="text-xs text-[#4A3B31] font-medium mt-1">{card.hint}</div>
          </button>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-serif font-extrabold text-[#1E1410]">
                Recently Added Available Books
              </h3>
              <p className="text-xs sm:text-sm text-[#4A3B31]">
                Student-owned books approved by admin and ready to borrow.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="text-sm font-bold text-[#3E2723] hover:underline shrink-0"
            >
              View all →
            </button>
          </div>

          {recentAvailableBooks.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center space-y-2">
              <p className="text-sm font-bold text-[#2C1810]">
                No available campus books right now.
              </p>
              <p className="text-xs text-[#4A3B31]">
                Upload a book you own in My Books so fellow students can discover it.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentAvailableBooks.map((book) => (
                <div
                  key={book.id}
                  onClick={() => onInspectBook(book)}
                  className="p-4 rounded-3xl bg-white border border-[#8C6D53]/35 hover:border-[#3E2723] shadow-sm cursor-pointer flex gap-3.5 transition-all min-w-0"
                >
                  <img
                    src={book.processedImage || book.originalImage || FALLBACK_COVER}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                    }}
                    alt={book.title}
                    className="w-16 h-24 object-cover rounded-xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="text-xs font-bold text-[#8C6D53] uppercase truncate">
                      {book.genre}
                    </div>
                    <h4 className="font-serif font-bold text-base text-[#1E1410] line-clamp-1">
                      {book.title}
                    </h4>
                    <p className="text-xs text-[#4A3B31] truncate">{book.author}</p>
                    <p className="text-xs font-semibold text-[#2C1810] truncate">
                      Owner: {book.student}
                    </p>
                    {book.pickupZone && (
                      <p className="text-[11px] text-[#4A3B31] truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0 text-[#8C6D53]" />
                        <span className="truncate">{book.pickupZone}</span>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xl font-serif font-extrabold text-[#1E1410]">
              Important Notifications
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-sm font-bold text-[#3E2723] hover:underline shrink-0"
            >
              All alerts →
            </button>
          </div>

          <div className="rounded-3xl bg-white border border-[#8C6D53]/35 p-4 space-y-2.5 shadow-sm">
            {importantNotifs.length === 0 ? (
              <p className="text-sm text-[#4A3B31] text-center py-6">
                No notifications yet. Borrow requests, approvals, and return reminders appear here.
              </p>
            ) : (
              importantNotifs.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onOpenNotification(n)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all ${
                    n.read
                      ? 'bg-[#FAF6ED]/60 border-[#8C6D53]/20'
                      : 'bg-[#EFE8DC] border-[#8C6D53]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1E1410] truncate">
                      {n.title}
                    </span>
                    <span className="text-[11px] text-[#4A3B31] shrink-0">{n.time}</span>
                  </div>
                  <p className="text-xs text-[#31261E] mt-1 line-clamp-2">{n.message}</p>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* =========================================================
   2. DISCOVER BOOKS VIEW
   ========================================================= */
export function DiscoverBooksView({
  books,
  currentUser,
  selectedGenre,
  setSelectedGenre,
  searchQuery,
  setSearchQuery,
  isLoading,
  onInspectBook,
}: {
  books: BookItem[];
  currentUser: UserSession;
  selectedGenre: string;
  setSelectedGenre: (g: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  isLoading: boolean;
  onInspectBook: (b: BookItem) => void;
}) {
  const isDarkTheme = selectedGenre === 'Anime' || selectedGenre === 'Mystery/Thriller';

  const visibleBooks = useMemo(
    () =>
      books
        .filter(isAvailableCampusBook)
        .filter((b) => (selectedGenre === 'All' ? true : b.genre === selectedGenre))
        .filter((b) => matchesSearch(b, searchQuery)),
    [books, selectedGenre, searchQuery]
  );

  return (
    <div className="space-y-6 font-sans">
      <div className="space-y-1.5">
        <span
          className={`text-xs font-bold uppercase tracking-[0.2em] ${
            isDarkTheme ? 'text-[#C19A6B]' : 'text-[#8C6D53]'
          }`}
        >
          Peer-Owned Campus Listings
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">Discover Books</h2>
        <p className={`text-sm ${isDarkTheme ? 'text-white/75' : 'text-[#4A3B31]'}`}>
          Browse books uploaded by fellow students, approved by admin, and currently available to
          borrow.
        </p>
      </div>

      {/* Search + Genre Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-4 top-3.5 opacity-60" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by book title, author, genre, owner, department, or pickup area..."
            className={`w-full pl-11 pr-4 py-3 rounded-2xl border-2 text-sm sm:text-base focus:outline-none ${
              isDarkTheme
                ? 'bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:border-[#C19A6B]'
                : 'bg-white border-[#8C6D53]/35 text-[#1E1410] focus:border-[#3E2723]'
            }`}
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {GENRE_OPTIONS.map((g) => {
            const Icon = g.icon;
            const active = selectedGenre === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGenre(g.id)}
                className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-all min-h-[40px] ${
                  active
                    ? 'bg-[#3E2723] text-[#F5F2EC] border-[#C19A6B]'
                    : isDarkTheme
                    ? 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    : 'bg-[#EFE8DC] text-[#2C1810] border-[#8C6D53]/35 hover:bg-[#E5DBCA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#C19A6B]" />
                <span>{g.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm font-bold opacity-80">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading available campus books...</span>
        </div>
      ) : visibleBooks.length === 0 ? (
        <div
          className={`p-10 rounded-3xl border text-center space-y-2 ${
            isDarkTheme
              ? 'bg-white/5 border-white/15 text-white'
              : 'bg-[#EFE8DC]/70 border-[#8C6D53]/30 text-[#1E1410]'
          }`}
        >
          <p className="font-serif font-bold text-lg">No matching available books found.</p>
          <p className="text-sm opacity-80">
            Try clearing your search filter or check back when students upload more books.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleBooks.map((book) => {
            const ownBook = isOwnBookListing(book, currentUser);
            return (
              <div
                key={book.id}
                className={`rounded-3xl border-2 overflow-hidden flex flex-col justify-between shadow-sm transition-all min-w-0 ${
                  isDarkTheme
                    ? 'bg-white/5 border-white/15 text-white'
                    : 'bg-white border-[#8C6D53]/30 text-[#1E1410]'
                }`}
              >
                <div className="p-4 space-y-3">
                  <div className="flex gap-3.5">
                    <img
                      src={book.processedImage || book.originalImage || FALLBACK_COVER}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                      }}
                      alt={book.title}
                      className="w-24 h-36 object-cover rounded-2xl border border-[#8C6D53]/35 shrink-0 bg-[#2C1810]"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#3E2723] text-[#F5F2EC]">
                          {book.genre}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900">
                          {book.availability}
                        </span>
                      </div>
                      <h3 className="font-serif font-extrabold text-base sm:text-lg leading-snug line-clamp-2 break-words">
                        {book.title}
                      </h3>
                      <p className="text-xs sm:text-sm opacity-80 truncate">{book.author}</p>
                      <p className="text-xs opacity-75">Condition: {book.condition}</p>
                    </div>
                  </div>

                  <div
                    className={`p-3 rounded-2xl text-xs space-y-1 ${
                      isDarkTheme
                        ? 'bg-white/5 border border-white/10'
                        : 'bg-[#FAF6ED] border border-[#8C6D53]/20'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1.5 truncate">
                      <User className="w-3.5 h-3.5 text-[#C19A6B] shrink-0" />
                      <span className="truncate">
                        {book.student}
                        {book.ownerDepartment ? ` • ${book.ownerDepartment}` : ''}
                      </span>
                    </div>
                    {book.pickupZone && (
                      <div className="opacity-80 flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#C19A6B] shrink-0" />
                        <span className="truncate">{book.pickupZone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectBook(book)}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border min-h-[42px] ${
                      isDarkTheme
                        ? 'border-white/25 hover:bg-white/10'
                        : 'border-[#8C6D53]/40 bg-[#EFE8DC] hover:bg-[#E5DBCA] text-[#2C1810]'
                    }`}
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectBook(book)}
                    className="flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] min-h-[42px]"
                  >
                    {ownBook ? 'Your Book' : 'Request to Borrow'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   3. MY BOOKS VIEW (Upload, Edit, Status, Remove)
   ========================================================= */
export function MyBooksView({
  currentUser,
  books,
  onBookUploaded,
  onUpdateMyBook,
  onRemoveMyBook,
}: {
  currentUser: UserSession;
  books: BookItem[];
  onBookUploaded: (book: BookItem) => void;
  onUpdateMyBook: (
    bookId: string,
    updates: {
      title: string;
      author: string;
      genre: string;
      condition: string;
      pickupZone: string;
      description?: string;
      availability?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  onRemoveMyBook: (bookId: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [showUploadForm, setShowUploadForm] = useState(false);

  // Upload state
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('Academic');
  const [condition, setCondition] = useState('Good');
  const [availabilityChoice, setAvailabilityChoice] = useState<'Available' | 'Reserved'>('Available');
  const [pickupZone, setPickupZone] = useState(CAMPUS_PICKUP_ZONES[0]);
  const [description, setDescription] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>('');
  const [isbn, setIsbn] = useState<string | undefined>(undefined);
  const [publisher, setPublisher] = useState<string | undefined>(undefined);
  const [publishedDate, setPublishedDate] = useState<string | undefined>(undefined);
  const [pageCount, setPageCount] = useState<number | undefined>(undefined);
  const [language, setLanguage] = useState<string | undefined>(undefined);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<RealBookLookupResult[]>([]);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editGenre, setEditGenre] = useState('Academic');
  const [editCondition, setEditCondition] = useState('Good');
  const [editPickupZone, setEditPickupZone] = useState(CAMPUS_PICKUP_ZONES[0]);
  const [editDescription, setEditDescription] = useState('');
  const [editAvailability, setEditAvailability] = useState('Available');
  const [editError, setEditError] = useState<string | null>(null);

  const myBooks = books.filter(
    (b) => isOwnBookListing(b, currentUser) && b.status !== 'Removed'
  );

  const handleLookup = async () => {
    const q = lookupQuery.trim() || title.trim();
    if (!q) return;
    setIsLookingUp(true);
    const { results } = await searchPublishedBooks(q);
    setIsLookingUp(false);
    setLookupResults(results);
  };

  const applyLookup = (item: RealBookLookupResult) => {
    setTitle(item.title);
    setAuthor(item.author);
    if (item.suggestedGenre) setGenre(item.suggestedGenre);
    if (item.description && !description.trim()) setDescription(item.description);
    if (item.coverUrl && !coverFile) setCoverPreview(item.coverUrl);
    setIsbn(item.isbn);
    setPublisher(item.publisher);
    setPublishedDate(item.publishedDate);
    setPageCount(item.pageCount);
    setLanguage(item.language);
    setLookupResults([]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCoverFile(f);
    setCoverPreview(URL.createObjectURL(f));
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!title.trim() || !author.trim()) {
      setUploadError('Please enter both book title and author.');
      return;
    }

    setIsUploading(true);
    let imageUrl = coverPreview || FALLBACK_COVER;
    if (coverFile) {
      imageUrl = await supabaseService.uploadBookCover(coverFile);
    }

    const newBook: BookItem = {
      id: `ALM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      title: title.trim(),
      author: author.trim(),
      category: genre,
      genre,
      condition,
      availability: availabilityChoice,
      originalImage: imageUrl,
      processedImage: imageUrl,
      status: 'Pending Review',
      uploadDate: new Date().toISOString().split('T')[0],
      student: currentUser.name,
      studentEmail: currentUser.email,
      ownerAuthId: currentUser.authUserId,
      ownerDepartment: currentUser.department || 'KSIT Student',
      pickupZone,
      description: description.trim(),
      isbn,
      publisher,
      publishedDate,
      pageCount,
      language,
      source: 'Student Upload',
      aspectRatio: 'aspect-[3/4]',
    };

    const res = await supabaseService.insertBook(newBook);
    setIsUploading(false);

    if (!res.ok) {
      setUploadError(res.message || 'Could not upload your book.');
      return;
    }

    onBookUploaded(res.book || newBook);
    setTitle('');
    setAuthor('');
    setDescription('');
    setCoverFile(null);
    setCoverPreview('');
    setLookupQuery('');
    setLookupResults([]);
    setShowUploadForm(false);
  };

  const beginEdit = (b: BookItem) => {
    setEditingId(b.id);
    setEditTitle(b.title);
    setEditAuthor(b.author);
    setEditGenre(b.genre);
    setEditCondition(b.condition);
    setEditPickupZone(b.pickupZone || CAMPUS_PICKUP_ZONES[0]);
    setEditDescription(b.description || '');
    setEditAvailability(b.availability);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, bookId: string) => {
    e.preventDefault();
    setEditError(null);
    const res = await onUpdateMyBook(bookId, {
      title: editTitle,
      author: editAuthor,
      genre: editGenre,
      condition: editCondition,
      pickupZone: editPickupZone,
      description: editDescription,
      availability: editAvailability,
    });
    if (!res.ok) {
      setEditError(res.error || 'Could not update listing.');
      return;
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-6 font-sans text-[#1E1410]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6D53]">
            Personal Shelf
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">My Books</h2>
          <p className="text-sm text-[#4A3B31]">
            Upload books you own for admin approval, edit details, and monitor lending availability.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUploadForm((prev) => !prev)}
          className="px-4 py-3 rounded-2xl bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] font-bold text-sm flex items-center justify-center gap-2 min-h-[44px] shrink-0"
        >
          <Plus className="w-4 h-4 text-[#C19A6B]" />
          <span>{showUploadForm ? 'Close Upload Form' : 'Upload a Book'}</span>
        </button>
      </div>

      {showUploadForm && (
        <form
          onSubmit={handleUploadSubmit}
          className="p-5 sm:p-6 rounded-3xl bg-[#EFE8DC] border-2 border-[#8C6D53]/45 space-y-5 shadow-sm"
        >
          <div>
            <h3 className="text-lg font-serif font-extrabold">Upload Book for Admin Review</h3>
            <p className="text-xs sm:text-sm text-[#4A3B31]">
              New uploads enter Pending Review and become visible to campus students once approved
              by admin.
            </p>
          </div>

          {/* Optional Book Metadata Auto-Fill */}
          <div className="p-4 rounded-2xl bg-white/80 border border-[#8C6D53]/30 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B31]">
              Auto-Fill Details by Title or ISBN (Optional)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder="Search Google Books / Open Library by title or ISBN..."
                className="flex-1 bg-white border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button
                type="button"
                disabled={isLookingUp}
                onClick={handleLookup}
                className="px-4 py-2.5 rounded-xl bg-[#3E2723] text-[#F5F2EC] text-sm font-bold flex items-center justify-center gap-1.5 min-h-[42px]"
              >
                {isLookingUp ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                <span>Lookup</span>
              </button>
            </div>
            {lookupResults.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pt-1">
                {lookupResults.map((r) => (
                  <button
                    key={`${r.source}-${r.externalId}`}
                    type="button"
                    onClick={() => applyLookup(r)}
                    className="text-left p-2.5 rounded-xl bg-[#FAF6ED] hover:bg-[#EFE8DC] border border-[#8C6D53]/30 flex gap-2.5 items-center"
                  >
                    {r.coverUrl && (
                      <img
                        src={r.coverUrl}
                        alt={r.title}
                        className="w-10 h-14 object-cover rounded shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{r.title}</div>
                      <div className="text-[11px] text-[#4A3B31] truncate">{r.author}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {uploadError && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-sm font-semibold">
              {uploadError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Book Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Operating System Concepts"
                className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Author *</label>
              <input
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g., Abraham Silberschatz"
                className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Genre</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm"
              >
                {GENRE_OPTIONS.filter((g) => g.id !== 'All').map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Book Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="Like New">Like New</option>
                <option value="Good">Good</option>
                <option value="Acceptable">Acceptable</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Campus Pickup Area</label>
              <select
                value={pickupZone}
                onChange={(e) => setPickupZone(e.target.value)}
                className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm"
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
                Availability After Approval
              </label>
              <select
                value={availabilityChoice}
                onChange={(e) => setAvailabilityChoice(e.target.value as 'Available' | 'Reserved')}
                className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="Available">Available for Borrowing</option>
                <option value="Reserved">Hold / Temporarily Unavailable</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Edition, highlights, or helpful notes for fellow students..."
              className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border-2 border-dashed border-[#8C6D53]/50 text-sm font-bold hover:bg-[#FAF6ED]">
              <Camera className="w-4 h-4 text-[#8C6D53]" />
              <span>{coverFile ? coverFile.name : 'Upload Cover Image'}</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
            {coverPreview && (
              <img
                src={coverPreview}
                alt="Cover preview"
                className="w-14 h-20 object-cover rounded-xl border border-[#8C6D53]/40"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={isUploading}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-60 text-[#F5F2EC] font-bold text-sm flex items-center justify-center gap-2 min-h-[46px]"
          >
            {isUploading && <Loader2 className="w-4 h-4 animate-spin text-[#C19A6B]" />}
            <span>{isUploading ? 'Submitting...' : 'Submit for Admin Approval'}</span>
          </button>
        </form>
      )}

      {myBooks.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center space-y-2">
          <p className="font-serif font-bold text-lg">You haven&apos;t uploaded any books yet.</p>
          <p className="text-sm text-[#4A3B31]">
            Click &quot;Upload a Book&quot; above to share a book with your campus community.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myBooks.map((book) => {
            const isBorrowed = book.availability === 'Currently Borrowed';
            const isEditing = editingId === book.id;

            return (
              <div
                key={book.id}
                className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-[#8C6D53]/30 shadow-sm space-y-4 min-w-0"
              >
                <div className="flex gap-3.5">
                  <img
                    src={book.processedImage || book.originalImage || FALLBACK_COVER}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                    }}
                    alt={book.title}
                    className="w-20 h-28 object-cover rounded-2xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          book.status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-900'
                            : book.status === 'Pending Review'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-red-100 text-red-900'
                        }`}
                      >
                        {book.status}
                      </span>
                      {book.status === 'Approved' && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isBorrowed
                              ? 'bg-indigo-100 text-indigo-900'
                              : book.availability === 'Available'
                              ? 'bg-[#EFE8DC] text-[#2C1810]'
                              : 'bg-stone-200 text-stone-800'
                          }`}
                        >
                          {book.availability}
                        </span>
                      )}
                    </div>
                    <h4 className="font-serif font-extrabold text-base sm:text-lg truncate">
                      {book.title}
                    </h4>
                    <p className="text-xs text-[#4A3B31] truncate">{book.author}</p>
                    <p className="text-xs text-[#4A3B31] truncate">
                      {book.genre} • {book.condition}
                    </p>
                    {book.adminNotes && book.status === 'Rejected' && (
                      <p className="text-xs font-semibold text-red-900">
                        Admin Note: {book.adminNotes}
                      </p>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <form onSubmit={(e) => handleSaveEdit(e, book.id)} className="space-y-3 pt-2 border-t">
                    {editError && (
                      <div className="text-xs font-semibold text-red-800">{editError}</div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="bg-[#FAF6ED] border rounded-xl px-3 py-2 text-sm"
                        placeholder="Title"
                      />
                      <input
                        type="text"
                        required
                        value={editAuthor}
                        onChange={(e) => setEditAuthor(e.target.value)}
                        className="bg-[#FAF6ED] border rounded-xl px-3 py-2 text-sm"
                        placeholder="Author"
                      />
                      <select
                        value={editCondition}
                        onChange={(e) => setEditCondition(e.target.value)}
                        className="bg-[#FAF6ED] border rounded-xl px-3 py-2 text-sm"
                      >
                        <option value="Like New">Like New</option>
                        <option value="Good">Good</option>
                        <option value="Acceptable">Acceptable</option>
                      </select>
                      <select
                        value={editPickupZone}
                        onChange={(e) => setEditPickupZone(e.target.value)}
                        className="bg-[#FAF6ED] border rounded-xl px-3 py-2 text-sm"
                      >
                        {CAMPUS_PICKUP_ZONES.map((z) => (
                          <option key={z} value={z}>
                            {z}
                          </option>
                        ))}
                      </select>
                    </div>
                    {book.status === 'Approved' && !isBorrowed && (
                      <select
                        value={editAvailability}
                        onChange={(e) => setEditAvailability(e.target.value)}
                        className="w-full bg-[#FAF6ED] border rounded-xl px-3 py-2 text-sm"
                      >
                        <option value="Available">Available</option>
                        <option value="Reserved">Temporarily Unavailable</option>
                      </select>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#3E2723] text-white text-xs font-bold"
                      >
                        Save Changes
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-4 py-2 rounded-xl bg-[#EFE8DC] text-[#2C1810] text-xs font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#8C6D53]/20">
                    <button
                      type="button"
                      onClick={() => beginEdit(book)}
                      className="px-3.5 py-2 rounded-xl bg-[#EFE8DC] hover:bg-[#E5DBCA] text-xs font-bold flex items-center gap-1.5 min-h-[38px]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBorrowed}
                      onClick={async () => {
                        const res = await onRemoveMyBook(book.id);
                        if (!res.ok && res.error) alert(res.error);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-900 border border-red-200 text-xs font-bold flex items-center gap-1.5 min-h-[38px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isBorrowed ? 'Borrowed (Locked)' : 'Remove'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   4. MY REQUESTS VIEW (Incoming FCFS Queue + Outgoing)
   ========================================================= */
export function MyRequestsView({
  currentUser,
  exchanges,
  onProcessRequest,
  onCancelRequest,
  onConfirmHandover,
  onConfirmReturn,
}: {
  currentUser: UserSession;
  exchanges: ExchangeRequest[];
  onProcessRequest: (params: {
    requestId: string;
    action: 'accept' | 'reject';
    meetupLocation?: string;
    meetupInstructions?: string;
    returnDeadline?: string;
    reason?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onCancelRequest: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  onConfirmHandover: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  onConfirmReturn: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [reqTab, setReqTab] = useState<'incoming' | 'outgoing'>('incoming');
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [meetupLocation, setMeetupLocation] = useState(CAMPUS_PICKUP_ZONES[0]);
  const [meetupInstructions, setMeetupInstructions] = useState('');
  const [returnDeadline, setReturnDeadline] = useState(defaultDeadlineDate(14));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const email = currentUser.email.toLowerCase();

  // Incoming requests sorted chronologically (FCFS)
  const incomingAll = useMemo(
    () =>
      exchanges
        .filter((e) => e.ownerEmail.toLowerCase() === email)
        .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso) || a.id.localeCompare(b.id)),
    [exchanges, email]
  );

  // Compute FCFS priority index per book among Pending requests
  const pendingRankById = useMemo(() => {
    const map = new Map<string, { rank: number; bookHasAcceptedOrActive: boolean }>();
    const byBook = new Map<string, ExchangeRequest[]>();

    for (const r of incomingAll) {
      const list = byBook.get(r.bookId) || [];
      list.push(r);
      byBook.set(r.bookId, list);
    }

    for (const [, list] of byBook) {
      const hasLocked = list.some((r) => r.status === 'Accepted' || r.status === 'Active');
      const pendings = list
        .filter((r) => r.status === 'Pending')
        .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso) || a.id.localeCompare(b.id));
      pendings.forEach((p, idx) => {
        map.set(p.id, { rank: idx + 1, bookHasAcceptedOrActive: hasLocked });
      });
    }
    return map;
  }, [incomingAll]);

  const outgoingAll = useMemo(
    () =>
      exchanges
        .filter((e) => e.requesterEmail.toLowerCase() === email)
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    [exchanges, email]
  );

  const openAcceptModal = (req: ExchangeRequest) => {
    setAcceptingId(req.id);
    setMeetupLocation(req.pickupZone || CAMPUS_PICKUP_ZONES[0]);
    setMeetupInstructions('');
    setReturnDeadline(defaultDeadlineDate(14));
    setActionError(null);
  };

  const handleConfirmAccept = async (e: React.FormEvent, requestId: string) => {
    e.preventDefault();
    setActionError(null);
    setBusyId(requestId);
    const res = await onProcessRequest({
      requestId,
      action: 'accept',
      meetupLocation,
      meetupInstructions,
      returnDeadline,
    });
    setBusyId(null);
    if (!res.ok) {
      setActionError(res.error || 'Could not accept request.');
      return;
    }
    setAcceptingId(null);
  };

  return (
    <div className="space-y-6 font-sans text-[#1E1410]">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6D53]">
          Direct Student-to-Student Queue
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">My Requests</h2>
        <p className="text-sm text-[#4A3B31]">
          Review incoming requests for books you own in first-come, first-served order, arrange
          meetups, and track your outgoing requests.
        </p>
      </div>

      <div className="inline-flex p-1 rounded-2xl bg-[#EFE8DC] border border-[#8C6D53]/35">
        <button
          type="button"
          onClick={() => setReqTab('incoming')}
          className={`px-4 py-2 rounded-xl text-sm font-bold min-h-[40px] ${
            reqTab === 'incoming' ? 'bg-[#3E2723] text-[#F5F2EC]' : 'text-[#2C1810]'
          }`}
        >
          Incoming Requests ({incomingAll.length})
        </button>
        <button
          type="button"
          onClick={() => setReqTab('outgoing')}
          className={`px-4 py-2 rounded-xl text-sm font-bold min-h-[40px] ${
            reqTab === 'outgoing' ? 'bg-[#3E2723] text-[#F5F2EC]' : 'text-[#2C1810]'
          }`}
        >
          Outgoing Requests ({outgoingAll.length})
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-sm font-semibold">
          {actionError}
        </div>
      )}

      {reqTab === 'incoming' ? (
        incomingAll.length === 0 ? (
          <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center space-y-1.5">
            <p className="font-serif font-bold text-lg">No incoming borrow requests yet.</p>
            <p className="text-sm text-[#4A3B31]">
              When fellow students request to borrow your approved books, their requests appear here
              chronologically.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {incomingAll.map((req) => {
              const queueInfo = pendingRankById.get(req.id);
              const isPriorityOne = queueInfo?.rank === 1 && !queueInfo.bookHasAcceptedOrActive;
              const isBusy = busyId === req.id;
              const deadlineInfo = computeDeadlineState(req.returnDeadline || req.dueDate);

              return (
                <div
                  key={req.id}
                  className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-[#8C6D53]/35 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex gap-3.5 min-w-0">
                      <img
                        src={req.bookImage || FALLBACK_COVER}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                        }}
                        alt={req.bookTitle}
                        className="w-16 h-24 object-cover rounded-xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              req.status === 'Pending'
                                ? 'bg-amber-100 text-amber-900'
                                : req.status === 'Accepted'
                                ? 'bg-sky-100 text-sky-900'
                                : req.status === 'Active'
                                ? 'bg-indigo-100 text-indigo-900'
                                : req.status === 'Returned'
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-stone-200 text-stone-800'
                            }`}
                          >
                            {req.status}
                          </span>
                          {queueInfo && (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isPriorityOne
                                  ? 'bg-[#3E2723] text-[#F5F2EC]'
                                  : 'bg-[#EFE8DC] text-[#4A3B31]'
                              }`}
                            >
                              Priority #{queueInfo.rank}
                              {isPriorityOne ? ' • Eligible Now' : ' • Queued'}
                            </span>
                          )}
                        </div>
                        <h4 className="font-serif font-extrabold text-base sm:text-lg break-words">
                          {req.bookTitle}
                        </h4>
                        <p className="text-xs sm:text-sm font-semibold text-[#2C1810]">
                          Requested by: {req.requesterName}
                          {req.requesterDepartment ? ` • ${req.requesterDepartment}` : ''}
                        </p>
                        <p className="text-xs text-[#4A3B31]">
                          Submitted: {new Date(req.createdAtIso).toLocaleString()}
                        </p>
                        {req.note && (
                          <p className="text-xs italic text-[#31261E] bg-[#FAF6ED] px-3 py-1.5 rounded-xl border border-[#8C6D53]/20 mt-1">
                            &ldquo;{req.note}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Meetup + Deadline Box when Accepted / Active */}
                  {(req.status === 'Accepted' || req.status === 'Active') && (
                    <div className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/30 text-xs sm:text-sm space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#8C6D53]" />
                        <span>Meetup: {req.meetupLocation || req.pickupZone}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-semibold">
                        <Calendar className="w-4 h-4 text-[#8C6D53]" />
                        <span>
                          Return Deadline: {deadlineInfo.formattedDate} ({deadlineInfo.label})
                        </span>
                      </div>
                      {req.meetupInstructions && (
                        <p className="text-xs text-[#4A3B31]">Note: {req.meetupInstructions}</p>
                      )}
                    </div>
                  )}

                  {/* Accept Form */}
                  {acceptingId === req.id && req.status === 'Pending' && (
                    <form
                      onSubmit={(e) => handleConfirmAccept(e, req.id)}
                      className="p-4 rounded-2xl bg-[#EFE8DC] border border-[#8C6D53]/40 space-y-3"
                    >
                      <h5 className="font-bold text-sm">Confirm Meetup &amp; Return Deadline</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold uppercase mb-1">
                            Meetup Location *
                          </label>
                          <select
                            value={meetupLocation}
                            onChange={(e) => setMeetupLocation(e.target.value)}
                            className="w-full bg-white border rounded-xl px-3 py-2 text-sm"
                          >
                            {CAMPUS_PICKUP_ZONES.map((z) => (
                              <option key={z} value={z}>
                                {z}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase mb-1">
                            Return Deadline *
                          </label>
                          <input
                            type="date"
                            required
                            min={new Date().toISOString().split('T')[0]}
                            value={returnDeadline}
                            onChange={(e) => setReturnDeadline(e.target.value)}
                            className="w-full bg-white border rounded-xl px-3 py-2 text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase mb-1">
                          Meetup Instructions (Optional)
                        </label>
                        <input
                          type="text"
                          value={meetupInstructions}
                          onChange={(e) => setMeetupInstructions(e.target.value)}
                          placeholder="e.g., Let's meet at 1:15 PM near the Atrium entrance"
                          className="w-full bg-white border rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="px-4 py-2.5 rounded-xl bg-[#3E2723] text-white text-xs font-bold min-h-[40px]"
                        >
                          {isBusy ? 'Saving...' : 'Confirm & Notify Borrower'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAcceptingId(null)}
                          className="px-4 py-2.5 rounded-xl bg-white border text-xs font-bold min-h-[40px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Owner Action Buttons */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {req.status === 'Pending' && isPriorityOne && acceptingId !== req.id && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openAcceptModal(req)}
                          className="px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[42px]"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Accept Request</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={async () => {
                            setActionError(null);
                            setBusyId(req.id);
                            const res = await onProcessRequest({
                              requestId: req.id,
                              action: 'reject',
                            });
                            setBusyId(null);
                            if (!res.ok) setActionError(res.error || 'Could not reject request.');
                          }}
                          className="px-4 py-2.5 rounded-xl bg-red-900 hover:bg-red-950 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[42px]"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject Request</span>
                        </button>
                      </>
                    )}

                    {req.status === 'Pending' && !isPriorityOne && (
                      <div className="text-xs font-semibold text-[#4A3B31] bg-[#FAF6ED] px-3 py-2 rounded-xl border border-[#8C6D53]/25">
                        {queueInfo?.bookHasAcceptedOrActive
                          ? 'Paused: an accepted meetup or active borrowing is already in progress for this book.'
                          : 'Locked by first-come, first-served queue: process Priority #1 before this request.'}
                      </div>
                    )}

                    {req.status === 'Accepted' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setActionError(null);
                          setBusyId(req.id);
                          const res = await onConfirmHandover(req.id);
                          setBusyId(null);
                          if (!res.ok) setActionError(res.error || 'Could not confirm handover.');
                        }}
                        className="px-5 py-2.5 rounded-xl bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] text-xs sm:text-sm font-bold flex items-center gap-2 min-h-[44px]"
                      >
                        <Handshake className="w-4 h-4 text-[#C19A6B]" />
                        <span>{isBusy ? 'Confirming...' : 'Handed Over'}</span>
                      </button>
                    )}

                    {req.status === 'Active' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setActionError(null);
                          setBusyId(req.id);
                          const res = await onConfirmReturn(req.id);
                          setBusyId(null);
                          if (!res.ok) setActionError(res.error || 'Could not confirm return.');
                        }}
                        className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold flex items-center gap-2 min-h-[44px]"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isBusy ? 'Confirming...' : 'Confirm Return'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : outgoingAll.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center space-y-1.5">
          <p className="font-serif font-bold text-lg">No outgoing borrow requests yet.</p>
          <p className="text-sm text-[#4A3B31]">
            Visit Discover Books and click Request to Borrow on any available book.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {outgoingAll.map((req) => {
            const deadlineInfo = computeDeadlineState(req.returnDeadline || req.dueDate);
            const isBusy = busyId === req.id;

            return (
              <div
                key={req.id}
                className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-[#8C6D53]/35 shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex gap-3.5 min-w-0">
                    <img
                      src={req.bookImage || FALLBACK_COVER}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                      }}
                      alt={req.bookTitle}
                      className="w-16 h-24 object-cover rounded-xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                    />
                    <div className="min-w-0 space-y-1">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          req.status === 'Pending'
                            ? 'bg-amber-100 text-amber-900'
                            : req.status === 'Accepted'
                            ? 'bg-sky-100 text-sky-900'
                            : req.status === 'Active'
                            ? 'bg-indigo-100 text-indigo-900'
                            : req.status === 'Returned'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-stone-200 text-stone-800'
                        }`}
                      >
                        {req.status}
                      </span>
                      <h4 className="font-serif font-extrabold text-base sm:text-lg break-words">
                        {req.bookTitle}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#4A3B31]">Owner: {req.ownerName}</p>
                      <p className="text-xs text-[#4A3B31]">
                        Requested: {new Date(req.createdAtIso).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {(req.status === 'Pending' || req.status === 'Accepted') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setActionError(null);
                        setBusyId(req.id);
                        const res = await onCancelRequest(req.id);
                        setBusyId(null);
                        if (!res.ok) setActionError(res.error || 'Could not cancel request.');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-900 border border-red-200 text-xs font-bold min-h-[40px] self-start"
                    >
                      {isBusy ? 'Cancelling...' : 'Cancel Request'}
                    </button>
                  )}
                </div>

                {(req.status === 'Accepted' || req.status === 'Active') && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/30 text-xs sm:text-sm space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#8C6D53]" />
                      <span>Meetup Location: {req.meetupLocation || req.pickupZone}</span>
                    </div>
                    <div className="font-semibold flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-[#8C6D53]" />
                      <span>Return Deadline: {deadlineInfo.formattedDate}</span>
                    </div>
                    {req.meetupInstructions && (
                      <p className="text-xs text-[#4A3B31]">
                        Owner Instructions: {req.meetupInstructions}
                      </p>
                    )}
                    {req.status === 'Accepted' && (
                      <p className="text-xs font-semibold text-sky-900 pt-1">
                        Awaiting physical handover — your borrowing becomes Active once the owner
                        hands over the book.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   5. MY BORROWINGS VIEW
   ========================================================= */
export function MyBorrowingsView({
  currentUser,
  exchanges,
}: {
  currentUser: UserSession;
  exchanges: ExchangeRequest[];
}) {
  const email = currentUser.email.toLowerCase();
  const borrowings = useMemo(
    () =>
      exchanges
        .filter(
          (e) =>
            e.requesterEmail.toLowerCase() === email &&
            (e.status === 'Active' || e.status === 'Returned')
        )
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    [exchanges, email]
  );

  return (
    <div className="space-y-6 font-sans text-[#1E1410]">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6D53]">
          Active Loans &amp; History
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">My Borrowings</h2>
        <p className="text-sm text-[#4A3B31]">
          Track books currently in your possession, return deadlines, overdue alerts, and completed
          returns. Return confirmation is completed by the book owner.
        </p>
      </div>

      {borrowings.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center space-y-1.5">
          <p className="font-serif font-bold text-lg">No active or past borrowings yet.</p>
          <p className="text-sm text-[#4A3B31]">
            Borrowings appear here once a book owner confirms physical handover.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {borrowings.map((b) => {
            const deadlineInfo = computeDeadlineState(b.returnDeadline || b.dueDate);
            const isOverdue = b.status === 'Active' && deadlineInfo.isOverdue;

            return (
              <div
                key={b.id}
                className={`p-4 sm:p-5 rounded-3xl border-2 shadow-sm space-y-3 ${
                  isOverdue
                    ? 'bg-red-50/70 border-red-400'
                    : 'bg-white border-[#8C6D53]/35'
                }`}
              >
                <div className="flex gap-3.5">
                  <img
                    src={b.bookImage || FALLBACK_COVER}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                    }}
                    alt={b.bookTitle}
                    className="w-18 h-26 w-20 h-28 object-cover rounded-xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        b.status === 'Returned'
                          ? 'bg-emerald-100 text-emerald-900'
                          : isOverdue
                          ? 'bg-red-600 text-white'
                          : 'bg-indigo-100 text-indigo-900'
                      }`}
                    >
                      {b.status === 'Returned' ? 'Returned' : isOverdue ? 'Overdue' : 'Active'}
                    </span>
                    <h4 className="font-serif font-extrabold text-base sm:text-lg break-words">
                      {b.bookTitle}
                    </h4>
                    <p className="text-xs sm:text-sm font-semibold text-[#2C1810]">
                      Owner: {b.ownerName}
                    </p>
                    <p className="text-xs text-[#4A3B31]">
                      Borrowed:{' '}
                      {b.handedOverAt
                        ? new Date(b.handedOverAt).toLocaleDateString()
                        : b.createdAt}
                    </p>
                    <p className="text-xs text-[#4A3B31]">
                      Return Deadline: {deadlineInfo.formattedDate}
                    </p>
                  </div>
                </div>

                {b.status === 'Active' ? (
                  <div
                    className={`p-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-2 ${
                      isOverdue
                        ? 'bg-red-100 text-red-900 border border-red-300'
                        : 'bg-[#FAF6ED] text-[#2C1810] border border-[#8C6D53]/25'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {isOverdue ? (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 text-[#8C6D53] shrink-0" />
                      )}
                      <span>{deadlineInfo.label}</span>
                    </span>
                    <span className="text-[11px] font-medium opacity-80">
                      Owner confirms return
                    </span>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                    Returned on{' '}
                    {b.returnedAt ? new Date(b.returnedAt).toLocaleDateString() : 'Confirmed'}.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   6. NOTIFICATIONS VIEW
   ========================================================= */
export function NotificationsView({
  currentUser,
  notifications,
  onMarkAllRead,
  onOpenNotification,
}: {
  currentUser: UserSession;
  notifications: CampusNotification[];
  onMarkAllRead: () => void;
  onOpenNotification: (n: CampusNotification) => void;
}) {
  const email = currentUser.email.toLowerCase();
  const mine = notifications.filter(
    (n) => n.targetEmail.toLowerCase() === email || n.targetEmail === 'ALL'
  );
  const unread = mine.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 font-sans text-[#1E1410]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6D53]">
            Activity Alerts
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">Notifications</h2>
          <p className="text-sm text-[#4A3B31]">
            Updates on your borrow requests, meetups, handovers, book approvals, and deadlines.
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="px-4 py-2.5 rounded-2xl bg-[#EFE8DC] hover:bg-[#E5DBCA] border border-[#8C6D53]/40 text-xs sm:text-sm font-bold flex items-center gap-1.5 min-h-[40px] self-start"
          >
            <CheckCheck className="w-4 h-4 text-[#8C6D53]" />
            <span>Mark All Read ({unread})</span>
          </button>
        )}
      </div>

      {mine.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center space-y-1.5">
          <p className="font-serif font-bold text-lg">All caught up.</p>
          <p className="text-sm text-[#4A3B31]">No notifications to show right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {mine.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onOpenNotification(n)}
              className={`w-full text-left p-4 rounded-3xl border-2 transition-all flex items-start gap-3.5 ${
                n.read
                  ? 'bg-white border-[#8C6D53]/25'
                  : 'bg-[#EFE8DC] border-[#8C6D53]/60 shadow-sm'
              }`}
            >
              <div className="p-2.5 rounded-2xl bg-[#3E2723] text-[#C19A6B] shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-sm sm:text-base text-[#1E1410]">{n.title}</span>
                  <span className="text-xs text-[#4A3B31] shrink-0">{n.time}</span>
                </div>
                <p className="text-xs sm:text-sm text-[#31261E] leading-relaxed">{n.message}</p>
                {!n.read && (
                  <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-[#8C6D53]">
                    Unread • Click to open
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   7. MY PROFILE VIEW
   ========================================================= */
export function MyProfileView({
  currentUser,
  books,
  exchanges,
  onSignOut,
}: {
  currentUser: UserSession;
  books: BookItem[];
  exchanges: ExchangeRequest[];
  onSignOut: () => void;
}) {
  const email = currentUser.email.toLowerCase();
  const listedCount = books.filter(
    (b) => isOwnBookListing(b, currentUser) && b.status !== 'Removed'
  ).length;
  const borrowedCount = exchanges.filter(
    (e) =>
      e.requesterEmail.toLowerCase() === email &&
      (e.status === 'Active' || e.status === 'Returned')
  ).length;
  const lentCount = exchanges.filter(
    (e) =>
      e.ownerEmail.toLowerCase() === email && (e.status === 'Active' || e.status === 'Returned')
  ).length;

  return (
    <div className="max-w-2xl space-y-6 font-sans text-[#1E1410]">
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C6D53]">
          Verified Campus Account
        </span>
        <h2 className="text-2xl sm:text-3xl font-serif font-extrabold">My Profile</h2>
      </div>

      <div className="p-6 rounded-3xl bg-white border-2 border-[#8C6D53]/35 shadow-sm space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#3E2723] text-[#C19A6B] flex items-center justify-center shrink-0">
            <User className="w-8 h-8" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-serif font-extrabold truncate">{currentUser.name}</h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Student
              </span>
            </div>
            <p className="text-sm text-[#4A3B31] flex items-center gap-1.5 mt-0.5 break-all">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{currentUser.email}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/25">
            <span className="text-[11px] font-bold uppercase text-[#8C6D53] block">
              USN / Student ID
            </span>
            <span className="font-bold">{currentUser.studentId || 'Registered Campus ID'}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/25">
            <span className="text-[11px] font-bold uppercase text-[#8C6D53] block">Department</span>
            <span className="font-bold">{currentUser.department || 'KSIT'}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/25">
            <span className="text-[11px] font-bold uppercase text-[#8C6D53] block">
              Books Shared
            </span>
            <span className="font-bold">{listedCount}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/25">
            <span className="text-[11px] font-bold uppercase text-[#8C6D53] block">
              Peer Activity
            </span>
            <span className="font-bold">
              {borrowedCount} borrowed • {lentCount} lent
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="px-5 py-3 rounded-2xl bg-red-900 hover:bg-red-950 text-white text-sm font-bold flex items-center gap-2 min-h-[44px]"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
