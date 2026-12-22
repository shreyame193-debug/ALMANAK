import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Eye,
  KeyRound,
  MapPin,
  Megaphone,
  Pin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { CAMPUS_PICKUP_ZONES } from '@/data/campusSeed';
import {
  BookBounty,
  BookItem,
  BookStatus,
  CampusAnnouncement,
  CampusNotification,
  DbStudentAdminRecord,
  ExchangeRequest,
  ScholarProfile,
} from '@/types/campus';

interface AdminDashboardViewProps {
  books: BookItem[];
  exchanges: ExchangeRequest[];
  scholars: ScholarProfile[];
  dbStudents?: DbStudentAdminRecord[];
  announcements: CampusAnnouncement[];
  notifications?: CampusNotification[];
  bounties: BookBounty[];
  onRefreshUpdates?: () => void;
  onUpdateBookStatus: (id: string, status: 'Approved' | 'Rejected', notes?: string) => void;
  onDeleteBook: (id: string) => void;
  onInspectOriginal: (book: BookItem) => void;
  onApprovePickup: (requestId: string) => void;
  onCompleteHandover: (requestId: string, enteredPin?: string) => void;
  onMarkBorrowReturned: (requestId: string) => void;
  onDeclineRequest: (requestId: string) => void;
  onToggleVerifyScholar: (scholarId: string) => void;
  onToggleDbStudentAccess?: (email: string, nextActive: boolean) => void;
  onAddScholar: (scholar: Omit<ScholarProfile, 'id' | 'booksShared' | 'booksBorrowed' | 'joinedAt'>) => void;
  onPublishAnnouncement: (ann: Omit<CampusAnnouncement, 'id' | 'publishedAt' | 'publishedBy'>) => void;
  onTogglePinAnnouncement: (id: string) => void;
  onDeleteAnnouncement: (id: string) => void;
  onDeleteBounty: (id: string) => void;
}

function addDaysIso(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function AdminDashboardView({
  books,
  exchanges,
  scholars,
  dbStudents = [],
  announcements,
  notifications = [],
  bounties,
  onRefreshUpdates,
  onUpdateBookStatus,
  onDeleteBook,
  onInspectOriginal,
  onApprovePickup,
  onCompleteHandover,
  onMarkBorrowReturned,
  onDeclineRequest,
  onToggleVerifyScholar,
  onToggleDbStudentAccess,
  onAddScholar,
  onPublishAnnouncement,
  onTogglePinAnnouncement,
  onDeleteAnnouncement,
  onDeleteBounty,
}: AdminDashboardViewProps) {
  const [adminTab, setAdminTab] = useState<
    'requests' | 'students' | 'listings' | 'borrowings' | 'exchanges' | 'analytics'
  >('requests');
  const [requestFilter, setRequestFilter] = useState<
    | 'ALL'
    | 'Pending Borrow'
    | 'Pending Exchange'
    | 'Approved for Pickup'
    | 'Completed'
    | 'Return Requested'
    | 'Returned'
  >('ALL');
  const [listingFilter, setListingFilter] = useState<'ALL' | BookStatus | 'REPORTED'>('ALL');
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [selectedRequest, setSelectedRequest] = useState<ExchangeRequest | null>(null);

  // Campus Update / Announcement State
  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState<CampusAnnouncement['category']>('Book Drive');
  const [annLocation, setAnnLocation] = useState(CAMPUS_PICKUP_ZONES[0]);
  const [annMessage, setAnnMessage] = useState('');
  const [annPinned, setAnnPinned] = useState(true);

  // Manual Student Registry Entry
  const [newScholarName, setNewScholarName] = useState('');
  const [newScholarEmail, setNewScholarEmail] = useState('');
  const [newScholarUsn, setNewScholarUsn] = useState('');
  const [newScholarDept, setNewScholarDept] = useState('Computer Science & Engineering');

  const todayIso = new Date().toISOString().split('T')[0];

  // Real computed platform metrics (no fabricated numbers)
  const registeredStudentsCount = dbStudents.length > 0 ? dbStudents.length : scholars.length;
  const totalListedBooks = books.length;
  const availableBooksCount = books.filter(
    (b) => b.status === 'Approved' && b.availability === 'Available'
  ).length;
  const pendingListings = books.filter((b) => b.status === 'Pending Review');
  const reportedListings = books.filter((b) => b.isReported);

  const pendingBorrowRequests = exchanges.filter(
    (e) => e.exchangeType === 'Borrow' && e.status === 'Pending'
  );
  const pendingExchangeRequests = exchanges.filter(
    (e) => e.exchangeType === 'Book Swap' && e.status === 'Pending'
  );
  const pendingReturnRequests = exchanges.filter((e) => e.status === 'Return Requested');
  const borrowTransactions = exchanges.filter((e) => e.exchangeType === 'Borrow');
  const activeBorrowings = borrowTransactions.filter(
    (e) =>
      e.status === 'Approved for Pickup' ||
      e.status === 'Return Requested' ||
      (e.status === 'Completed' && !e.returnedAt)
  );
  const overdueBorrowings = activeBorrowings.filter((e) => {
    const due = e.dueDate || addDaysIso(e.createdAt, 14);
    return due < todayIso;
  });

  // Genuine Live Activity Feed derived directly from actual database records (no hardcoded demo items)
  interface RealActivityItem {
    id: string;
    kind: 'borrow' | 'exchange' | 'return' | 'listing' | 'decision';
    badge: string;
    title: string;
    message: string;
    timestampLabel: string;
    sortDate: string;
    targetTab: 'requests' | 'listings';
    targetFilter?: typeof requestFilter;
  }

  const realActivityFeed: RealActivityItem[] = [
    ...exchanges.map((req): RealActivityItem => {
      const sortDate = req.updatedAt || req.returnedAt || req.completedAt || req.createdAt || '';
      if (req.status === 'Pending') {
        return {
          id: `act-${req.id}`,
          kind: req.exchangeType === 'Borrow' ? 'borrow' : 'exchange',
          badge: req.exchangeType === 'Borrow' ? 'New Borrow Request' : 'New Exchange Request',
          title: `${req.bookTitle} (${req.id})`,
          message: `${req.requesterName} requested to ${
            req.exchangeType === 'Borrow' ? 'borrow' : 'exchange for'
          } from ${req.ownerName}.`,
          timestampLabel: req.createdAt,
          sortDate,
          targetTab: 'requests',
          targetFilter: req.exchangeType === 'Borrow' ? 'Pending Borrow' : 'Pending Exchange',
        };
      }
      if (req.status === 'Approved for Pickup') {
        return {
          id: `act-${req.id}`,
          kind: 'decision',
          badge: 'Approved',
          title: `${req.bookTitle} (${req.id})`,
          message: `Approved for ${req.requesterName} • Owner: ${req.ownerName}${
            req.pickupPin ? ` • PIN #${req.pickupPin}` : ''
          }`,
          timestampLabel: req.createdAt,
          sortDate,
          targetTab: 'requests',
          targetFilter: 'Approved for Pickup',
        };
      }
      if (req.status === 'Declined') {
        return {
          id: `act-${req.id}`,
          kind: 'decision',
          badge: 'Rejected',
          title: `${req.bookTitle} (${req.id})`,
          message: `Request by ${req.requesterName} (Owner: ${req.ownerName}) was rejected.`,
          timestampLabel: req.createdAt,
          sortDate,
          targetTab: 'requests',
          targetFilter: 'ALL',
        };
      }
      if (req.status === 'Return Requested') {
        return {
          id: `act-${req.id}`,
          kind: 'return',
          badge: 'Return Requested',
          title: `${req.bookTitle} (${req.id})`,
          message: `${req.requesterName} requested return to ${req.ownerName}.`,
          timestampLabel: req.returnRequestedAt || req.createdAt,
          sortDate,
          targetTab: 'requests',
          targetFilter: 'Return Requested',
        };
      }
      if (req.status === 'Returned' || req.returnedAt) {
        return {
          id: `act-${req.id}`,
          kind: 'return',
          badge: 'Returned',
          title: `${req.bookTitle} (${req.id})`,
          message: `${req.requesterName} returned this book to ${req.ownerName}.`,
          timestampLabel: req.returnedAt || req.createdAt,
          sortDate,
          targetTab: 'requests',
          targetFilter: 'Returned',
        };
      }
      return {
        id: `act-${req.id}`,
        kind: 'decision',
        badge: 'Completed Handover',
        title: `${req.bookTitle} (${req.id})`,
        message: `${req.requesterName} completed ${req.exchangeType.toLowerCase()} with ${req.ownerName}.`,
        timestampLabel: req.completedAt || req.createdAt,
        sortDate,
        targetTab: 'requests',
        targetFilter: 'Completed',
      };
    }),
    ...books
      .filter((b) => b.status === 'Pending Review' || Boolean(b.ownerId || b.studentEmail))
      .map((book): RealActivityItem => ({
        id: `act-bk-${book.id}`,
        kind: 'listing',
        badge:
          book.status === 'Pending Review'
            ? 'New Student Listing'
            : book.status === 'Approved'
            ? 'Listing Approved'
            : 'Listing Rejected',
        title: book.title,
        message: `Listed by ${book.student} • ${book.genre} (${book.status})`,
        timestampLabel: book.uploadDate,
        sortDate: book.uploadDate,
        targetTab: 'listings',
      })),
  ]
    .sort((a, b) => b.sortDate.localeCompare(a.sortDate))
    .slice(0, 9);

  void notifications;

  const exchangeTransactions = exchanges.filter((e) => e.exchangeType === 'Book Swap');
  const completedExchanges = exchangeTransactions.filter((e) => e.status === 'Completed');

  const filteredRequests = exchanges.filter((req) => {
    if (requestFilter === 'ALL') return true;
    if (requestFilter === 'Pending Borrow') {
      return req.exchangeType === 'Borrow' && req.status === 'Pending';
    }
    if (requestFilter === 'Pending Exchange') {
      return req.exchangeType === 'Book Swap' && req.status === 'Pending';
    }
    return req.status === requestFilter;
  });

  const filteredListings = books.filter((b) => {
    if (listingFilter === 'ALL') return true;
    if (listingFilter === 'REPORTED') return Boolean(b.isReported);
    return b.status === listingFilter;
  });

  const genreCounts = books.reduce<Record<string, number>>((acc, b) => {
    acc[b.genre] = (acc[b.genre] || 0) + 1;
    return acc;
  }, {});

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    onPublishAnnouncement({
      title: annTitle.trim(),
      category: annCategory,
      location: annLocation,
      message: annMessage.trim(),
      pinned: annPinned,
    });
    setAnnTitle('');
    setAnnMessage('');
  };

  const handleCreateScholar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newScholarName.trim() || !newScholarEmail.trim() || !newScholarUsn.trim()) return;
    onAddScholar({
      name: newScholarName.trim(),
      email: newScholarEmail.trim(),
      studentId: newScholarUsn.trim().toUpperCase(),
      department: newScholarDept,
      year: '2nd Year',
      verified: true,
    });
    setNewScholarName('');
    setNewScholarEmail('');
    setNewScholarUsn('');
  };

  return (
    <div className="space-y-8 font-sans text-[#1E1410]">
      {/* Platform Overview Header */}
      <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-4 sm:p-6 md:p-7 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E2723]">
            ALMANAK Admin Supervision
          </span>
          <h2 className="text-[clamp(1.4rem,4.5vw,1.875rem)] font-serif font-extrabold leading-tight">
            Campus Book Exchange Operations
          </h2>
          <p className="text-xs sm:text-sm text-[#4A3B31] font-medium">
            Supervise student book listings, approve or reject borrowing and exchange requests, monitor active handovers, and manage student access.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3.5 py-2 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 text-xs sm:text-sm font-bold text-[#2C1810]">
            {pendingListings.length} Listings Pending Review
          </span>
          {pendingReturnRequests.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setAdminTab('requests');
                setRequestFilter('Return Requested');
              }}
              className="px-3.5 py-2 rounded-2xl bg-amber-950/15 border border-amber-900/35 text-xs sm:text-sm font-bold text-amber-950 hover:bg-amber-950/20"
            >
              {pendingReturnRequests.length} Return Request{pendingReturnRequests.length > 1 ? 's' : ''} Pending
            </button>
          )}
          {reportedListings.length > 0 && (
            <span className="px-3.5 py-2 rounded-2xl bg-red-950/15 border border-red-900/30 text-xs sm:text-sm font-bold text-red-900">
              {reportedListings.length} Reported Listings
            </span>
          )}
          {onRefreshUpdates && (
            <button
              type="button"
              onClick={onRefreshUpdates}
              className="px-3.5 py-2 rounded-2xl bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] text-xs sm:text-sm font-bold flex items-center space-x-1.5 shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#C19A6B]" />
              <span>Sync Updates</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Student Borrow & Return Updates Feed (100% Real DB Records) */}
      <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-4 sm:p-6 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Bell className="w-4 h-4 text-[#C19A6B]" />
            <h3 className="text-base sm:text-lg font-serif font-extrabold">
              Live Student Borrow &amp; Return Updates
            </h3>
          </div>
          <span className="text-xs font-bold text-[#4A3B31]">
            Live activity generated directly from Supabase request &amp; listing records
          </span>
        </div>
        {realActivityFeed.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#4A3B31] py-2">
            No database request or listing activity recorded yet. When students submit borrow, exchange, return, or listing requests, they will appear here automatically.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {realActivityFeed.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setAdminTab(item.targetTab);
                  if (item.targetFilter) setRequestFilter(item.targetFilter);
                }}
                className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 hover:border-[#3E2723] cursor-pointer transition-all space-y-1 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                      item.kind === 'return'
                        ? 'bg-amber-950/15 text-amber-900'
                        : item.kind === 'borrow' || item.kind === 'exchange'
                        ? 'bg-emerald-950/15 text-emerald-900'
                        : 'bg-[#3E2723]/10 text-[#3E2723]'
                    }`}
                  >
                    {item.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-[#4A3B31] shrink-0">
                    {item.timestampLabel}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-[#1E1410] line-clamp-1">
                  {item.title}
                </div>
                <p className="text-xs text-[#4A3B31] line-clamp-2">{item.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Platform KPIs (Computed from Real Data) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#4A3B31] block">
            Registered Students
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold">{registeredStudentsCount}</div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#4A3B31] block">
            Books Listed by Students
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold">{totalListedBooks}</div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-800 block">
            Available Books
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold text-emerald-800">
            {availableBooksCount}
          </div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-800 block">
            Pending Borrow Requests
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold text-amber-800">
            {pendingBorrowRequests.length}
          </div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-800 block">
            Pending Exchange Requests
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold text-amber-800">
            {pendingExchangeRequests.length}
          </div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-[#3E2723] block">
            Active Borrowings
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold text-[#3E2723]">
            {activeBorrowings.length}
          </div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-emerald-800 block">
            Completed Exchanges
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold text-emerald-800">
            {completedExchanges.length}
          </div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 shadow-md space-y-1 min-w-0">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-red-900 block">
            Overdue Returns
          </span>
          <div className="text-2xl sm:text-4xl font-serif font-extrabold text-red-900">
            {overdueBorrowings.length}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center bg-white border-2 border-[#8C6D53]/40 p-2 rounded-2xl w-full lg:w-fit gap-1.5 sm:gap-2 shadow-sm">
        {[
          {
            id: 'requests',
            label: 'Request Management',
            icon: ClipboardList,
            count:
              pendingBorrowRequests.length +
              pendingExchangeRequests.length +
              pendingReturnRequests.length,
          },
          { id: 'students', label: 'Student Management', icon: Users, count: registeredStudentsCount },
          { id: 'listings', label: 'Book Listings', icon: BookOpen, count: totalListedBooks },
          { id: 'borrowings', label: 'Borrowing Management', icon: CalendarClock, count: activeBorrowings.length },
          { id: 'exchanges', label: 'Exchange Management', icon: ArrowLeftRight, count: exchangeTransactions.length },
          { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id as any)}
              className={`px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center sm:justify-start space-x-1.5 sm:space-x-2 min-h-[42px] min-w-0 ${
                adminTab === tab.id
                  ? 'bg-[#3E2723] text-[#F5F2EC] shadow-md'
                  : 'text-[#2C1810] hover:bg-[#FAF6ED]'
              }`}
            >
              <Icon className="w-4 h-4 text-[#C19A6B] shrink-0" />
              <span className="truncate">
                {tab.label} {tab.count !== undefined && `(${tab.count})`}
              </span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: REQUEST MANAGEMENT */}
      {adminTab === 'requests' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-4 sm:p-7 space-y-5 sm:space-y-6 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#8C6D53]/30">
            <div className="space-y-1">
              <h3 className="text-2xl font-serif font-extrabold">
                Student Borrow &amp; Exchange Request Queue
              </h3>
              <p className="text-sm text-[#4A3B31] font-medium">
                Review, approve, reject, and complete student borrowing and peer-to-peer book exchange requests.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  'ALL',
                  'Pending Borrow',
                  'Pending Exchange',
                  'Approved for Pickup',
                  'Completed',
                  'Return Requested',
                  'Returned',
                ] as const
              ).map((flt) => (
                <button
                  key={flt}
                  onClick={() => setRequestFilter(flt)}
                  className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold border transition-all ${
                    requestFilter === flt
                      ? 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                      : 'bg-[#FAF6ED] text-[#1E1410] border-[#8C6D53]/40 hover:bg-[#EFE8DC]'
                  }`}
                >
                  {flt === 'ALL' ? 'All Requests' : flt}
                </button>
              ))}
            </div>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="p-12 text-center text-[#4A3B31] text-base font-medium">
              No student borrowing or exchange requests match this filter right now.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="border-2 border-[#8C6D53]/35 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#FAF6ED]"
                >
                  <div className="flex items-start space-x-4">
                    <img
                      src={req.bookImage}
                      alt=""
                      className="w-16 h-24 object-cover rounded-xl border border-[#8C6D53]/40 shrink-0"
                    />
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-white border border-[#8C6D53]/30">
                          {req.id}
                        </span>
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full border ${
                            req.status === 'Approved for Pickup' ||
                            req.status === 'Completed' ||
                            req.status === 'Returned'
                              ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                              : req.status === 'Declined'
                              ? 'bg-red-950/15 text-red-900 border-red-900/30'
                              : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                          }`}
                        >
                          {req.status === 'Approved for Pickup'
                            ? 'Approved'
                            : req.status === 'Declined'
                            ? 'Rejected'
                            : req.status}
                        </span>
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#3E2723]/10 text-[#2C1810]">
                          {req.exchangeType === 'Borrow' ? 'Borrow' : 'Exchange'}
                        </span>
                      </div>
                      <h4 className="font-bold text-lg text-[#1E1410] break-words">
                        {req.bookTitle}{' '}
                        <span className="text-sm font-medium text-[#4A3B31]">
                          by {req.bookAuthor}
                        </span>
                      </h4>
                      <p className="text-sm font-medium text-[#221814] break-words">
                        Requester: <span className="font-bold">{req.requesterName}</span>
                        {req.requesterDepartment ? ` (${req.requesterDepartment})` : ''}
                        {req.requesterStudentId ? ` • ${req.requesterStudentId}` : ''} → Book Owner:{' '}
                        <span className="font-bold">{req.ownerName}</span>
                      </p>
                      {req.offeredBookTitle && (
                        <p className="text-sm font-semibold text-[#3E2723]">
                          Offered in Exchange: {req.offeredBookTitle}
                        </p>
                      )}
                      <p className="text-sm text-[#4A3B31] flex items-center space-x-1.5">
                        <MapPin className="w-4 h-4 text-[#8C6D53]" />
                        <span>
                          {req.pickupZone} • {req.preferredSlot} • Requested {req.createdAt}
                        </span>
                      </p>
                      {req.note && (
                        <p className="text-sm italic text-[#4A3B31]">"{req.note}"</p>
                      )}
                      {req.returnRequestedAt && (
                        <p className="text-xs sm:text-sm font-semibold text-amber-950 bg-amber-950/10 border border-amber-900/25 rounded-xl px-3 py-1.5 w-fit">
                          Return Requested on {req.returnRequestedAt}
                          {req.returnNote ? ` — "${req.returnNote}"` : ''}
                        </p>
                      )}
                      {req.returnedAt && (
                        <p className="text-xs sm:text-sm font-semibold text-emerald-900">
                          Returned to owner on {req.returnedAt}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedRequest(req)}
                      className="px-3.5 py-2.5 rounded-xl bg-white border border-[#8C6D53]/40 text-[#2C1810] text-sm font-bold hover:bg-[#EFE8DC] flex items-center space-x-1.5 min-h-[42px]"
                    >
                      <Eye className="w-4 h-4 text-[#8C6D53]" />
                      <span>View Details</span>
                    </button>
                    {req.status === 'Pending' && (
                      <>
                        <button
                          onClick={() => onDeclineRequest(req.id)}
                          className="px-4 py-2.5 rounded-xl border border-red-900/35 text-red-900 text-sm font-bold hover:bg-red-950/10 min-h-[42px]"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => onApprovePickup(req.id)}
                          className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-4 py-2.5 rounded-xl text-sm font-bold shadow-md flex items-center space-x-1.5 min-h-[42px]"
                        >
                          <KeyRound className="w-4 h-4 text-[#C19A6B]" />
                          <span>Approve</span>
                        </button>
                      </>
                    )}

                    {req.status === 'Approved for Pickup' && (
                      <div className="w-full sm:w-auto flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-2xl border border-[#8C6D53]/40">
                        <span className="text-sm font-mono font-extrabold px-2 text-[#2C1810]">
                          PIN #{req.pickupPin}
                        </span>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="Enter PIN"
                          value={pinInputs[req.id] || ''}
                          onChange={(e) =>
                            setPinInputs((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          className="w-24 sm:w-28 bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-lg px-3 py-2 text-sm font-mono font-bold text-center"
                        />
                        <button
                          onClick={() => onCompleteHandover(req.id, pinInputs[req.id])}
                          className="flex-1 sm:flex-initial bg-emerald-800 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm flex items-center justify-center space-x-1.5 min-h-[42px]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Confirm Handover</span>
                        </button>
                      </div>
                    )}

                    {(req.status === 'Return Requested' ||
                      (req.status === 'Completed' && req.exchangeType === 'Borrow' && !req.returnedAt)) && (
                      <button
                        onClick={() => onMarkBorrowReturned(req.id)}
                        className="bg-emerald-800 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-md flex items-center space-x-1.5"
                      >
                        <RefreshCw className="w-4 h-4" />
                        <span>
                          {req.status === 'Return Requested'
                            ? 'Confirm Return & Restore Book'
                            : 'Mark Returned'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: STUDENT MANAGEMENT */}
      {adminTab === 'students' && (
        <div className="space-y-6">
          {dbStudents.length > 0 && (
            <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl overflow-hidden shadow-xl">
              <div className="p-4 sm:p-6 md:p-7 border-b border-[#8C6D53]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <h3 className="text-xl sm:text-2xl font-serif font-extrabold">
                    Registered Campus Students (`public.students`)
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4A3B31] font-medium">
                    View eligible campus students, check verification status, and manage platform access.
                  </p>
                </div>
                <span className="px-4 py-2 bg-[#EFE8DC] text-[#2C1810] rounded-full text-xs sm:text-sm font-bold border border-[#8C6D53]/40 w-fit shrink-0">
                  {dbStudents.length} Students
                </span>
              </div>

              {/* Mobile Student Cards */}
              <div className="md:hidden divide-y divide-[#8C6D53]/20 max-h-[520px] overflow-y-auto">
                {dbStudents.map((st) => (
                  <div key={`mob-${st.ctid}`} className="p-4 space-y-2.5 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-base truncate">{st.full_name || 'Unnamed Student'}</div>
                        <div className="font-mono text-xs text-[#4A3B31]">{st.usn || '—'}</div>
                      </div>
                      {st.is_dropout ? (
                        <span className="px-2.5 py-1 rounded-full text-xs bg-red-950/15 text-red-900 font-bold shrink-0">
                          Ineligible
                        </span>
                      ) : st.auth_user_id ? (
                        <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-950/15 text-emerald-900 font-bold shrink-0">
                          Verified
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs bg-amber-950/15 text-amber-900 font-bold shrink-0">
                          Awaiting Signup
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-[#4A3B31] break-all">
                      {st.has_valid_email ? st.email : 'Missing / Invalid Email'}
                    </div>
                    <div className="text-xs text-[#4A3B31]">
                      {st.department || '—'} {st.semester ? `• Sem ${st.semester}` : ''} • Arrears: {st.arrears || '0'}
                    </div>
                    {!st.is_dropout && st.has_valid_email && onToggleDbStudentAccess && (
                      <button
                        onClick={() => onToggleDbStudentAccess(st.email, !st.is_account_active)}
                        className={`w-full py-2 rounded-xl text-xs font-bold border min-h-[40px] ${
                          st.is_account_active
                            ? 'bg-white text-red-900 border-red-900/30'
                            : 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                        }`}
                      >
                        {st.is_account_active ? 'Revoke Access' : 'Restore Access'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto max-h-[460px]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="sticky top-0 bg-[#EFE8DC] border-b border-[#8C6D53]/30 text-xs font-extrabold uppercase tracking-wider text-[#2C1810]">
                    <tr>
                      <th className="py-3.5 px-5">Student &amp; USN</th>
                      <th className="py-3.5 px-5">Campus Email</th>
                      <th className="py-3.5 px-5">Department &amp; Sem</th>
                      <th className="py-3.5 px-5">Guardian Contact (Admin)</th>
                      <th className="py-3.5 px-5">Account Status</th>
                      <th className="py-3.5 px-5 text-right">Platform Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8C6D53]/20">
                    {dbStudents.map((st) => (
                      <tr key={st.ctid} className="hover:bg-[#3E2723]/5">
                        <td className="py-3.5 px-5">
                          <div className="font-bold text-sm sm:text-base">{st.full_name || 'Unnamed Student'}</div>
                          <div className="font-mono text-xs sm:text-sm text-[#4A3B31]">{st.usn || '—'}</div>
                        </td>
                        <td className="py-3.5 px-5">
                          {st.has_valid_email ? (
                            <span className="font-mono text-sm">{st.email}</span>
                          ) : (
                            <span className="text-red-800 font-bold italic">Missing / Invalid Email</span>
                          )}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="font-medium">{st.department || '—'} {st.semester ? `• Sem ${st.semester}` : ''}</div>
                          <div className="text-xs sm:text-sm text-[#4A3B31]">
                            Arrears: {st.arrears || '0'} {st.is_dropout ? '• INACTIVE/DROPOUT' : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="font-medium">{st.parent_name || '—'}</div>
                          <div className="font-mono text-xs sm:text-sm text-[#4A3B31]">{st.parent_phone || '—'}</div>
                        </td>
                        <td className="py-3.5 px-5">
                          {st.is_dropout ? (
                            <span className="px-3 py-1 rounded-full text-xs sm:text-sm bg-red-950/15 text-red-900 font-bold">
                              Ineligible
                            </span>
                          ) : st.auth_user_id ? (
                            <span className="px-3 py-1 rounded-full text-xs sm:text-sm bg-emerald-950/15 text-emerald-900 font-bold">
                              Verified &amp; Active
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full text-xs sm:text-sm bg-amber-950/15 text-amber-900 font-bold">
                              Awaiting Signup
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {!st.is_dropout && st.has_valid_email && onToggleDbStudentAccess && (
                            <button
                              onClick={() =>
                                onToggleDbStudentAccess(st.email, !st.is_account_active)
                              }
                              className={`px-3.5 py-1.5 rounded-xl text-sm font-bold border ${
                                st.is_account_active
                                  ? 'bg-white text-red-900 border-red-900/30 hover:bg-red-950/10'
                                  : 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                              }`}
                            >
                              {st.is_account_active ? 'Revoke Access' : 'Restore Access'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-7 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-2xl font-serif font-extrabold">Active Student Community</h3>
                <p className="text-sm text-[#4A3B31] font-medium">
                  Verify student profiles and monitor peer-to-peer book sharing activity.
                </p>
              </div>
              <span className="px-4 py-2 bg-emerald-950/15 text-emerald-900 rounded-full text-sm font-bold border border-emerald-900/25 w-fit">
                {scholars.filter((s) => s.verified).length} Verified / {scholars.length} Profiles
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {scholars.map((scholar) => (
                <div
                  key={scholar.id}
                  className="p-5 bg-[#FAF6ED] rounded-2xl border border-[#8C6D53]/40 space-y-3 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-11 h-11 rounded-full bg-[#3E2723] text-[#C19A6B] flex items-center justify-center font-extrabold text-base shrink-0">
                        {scholar.name[0]}
                      </div>
                      <div>
                        <div className="font-bold text-base flex items-center space-x-1.5">
                          <span>{scholar.name}</span>
                          {scholar.verified && (
                            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                          )}
                        </div>
                        <div className="text-xs sm:text-sm font-mono text-[#4A3B31]">{scholar.studentId}</div>
                      </div>
                    </div>
                  </div>

                  <div className="text-sm space-y-1 text-[#221814]">
                    <div className="font-medium">{scholar.department}</div>
                    <div className="text-[#4A3B31] break-all">{scholar.email}</div>
                    <div className="font-bold text-[#2C1810] pt-1">
                      {scholar.booksShared} Listed • {scholar.booksBorrowed} Borrowed
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleVerifyScholar(scholar.id)}
                    className={`w-full py-2.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-center space-x-1.5 ${
                      scholar.verified
                        ? 'bg-white text-emerald-900 border-emerald-900/30 hover:bg-red-950/10 hover:text-red-900'
                        : 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{scholar.verified ? 'Verified Student ✓' : 'Verify Student ID'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Add Student Record Manually */}
          <form
            onSubmit={handleCreateScholar}
            className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 shadow-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                Student Name
              </label>
              <input
                type="text"
                required
                placeholder="Ananya Rao (CS '27)"
                value={newScholarName}
                onChange={(e) => setNewScholarName(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                Campus Email
              </label>
              <input
                type="email"
                required
                placeholder="ananya@campus.edu"
                value={newScholarEmail}
                onChange={(e) => setNewScholarEmail(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                USN / Student ID
              </label>
              <input
                type="text"
                required
                placeholder="1KS23CS021"
                value={newScholarUsn}
                onChange={(e) => setNewScholarUsn(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                Department
              </label>
              <input
                type="text"
                value={newScholarDept}
                onChange={(e) => setNewScholarDept(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>
            <button
              type="submit"
              className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center space-x-1.5"
            >
              <Plus className="w-4 h-4 text-[#C19A6B]" />
              <span>Add Student</span>
            </button>
          </form>
        </div>
      )}

      {/* SECTION 3: BOOK LISTINGS */}
      {adminTab === 'listings' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-4 sm:p-6 md:p-7 border-b border-[#8C6D53]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <h3 className="text-xl sm:text-2xl font-serif font-extrabold">
                Student Book Listings &amp; Moderation
              </h3>
              <p className="text-xs sm:text-sm text-[#4A3B31] font-medium">
                Manage student-listed books, approve new submissions, monitor availability, and remove inappropriate or reported listings.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {(['ALL', 'Pending Review', 'Approved', 'Rejected', 'REPORTED'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setListingFilter(status)}
                  className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-all min-h-[38px] ${
                    listingFilter === status
                      ? 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                      : 'bg-[#FAF6ED] text-[#1E1410] border-[#8C6D53]/40 hover:bg-[#EFE8DC]'
                  }`}
                >
                  {status === 'ALL'
                    ? 'All Listings'
                    : status === 'REPORTED'
                    ? `Reported (${reportedListings.length})`
                    : status}
                </button>
              ))}
            </div>
          </div>

          {filteredListings.length === 0 ? (
            <div className="p-8 sm:p-12 text-center text-[#4A3B31] text-sm sm:text-base font-medium">
              No student book listings match this filter.
            </div>
          ) : (
            <>
              {/* Mobile Listing Cards */}
              <div className="md:hidden divide-y divide-[#8C6D53]/20 max-h-[600px] overflow-y-auto">
                {filteredListings.map((book) => (
                  <div key={`mob-bk-${book.id}`} className="p-4 space-y-3">
                    <div className="flex items-start space-x-3">
                      <img
                        src={book.processedImage}
                        alt={book.title}
                        loading="lazy"
                        className="w-14 h-20 object-cover rounded-xl border border-[#8C6D53]/40 shrink-0"
                      />
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              book.status === 'Approved'
                                ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                                : book.status === 'Rejected'
                                ? 'bg-red-950/15 text-red-900 border-red-900/30'
                                : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                            }`}
                          >
                            {book.status}
                          </span>
                          <span className="text-[11px] font-bold text-[#3E2723] bg-[#FAF6ED] px-2 py-0.5 rounded-full border border-[#8C6D53]/30">
                            {book.genre}
                          </span>
                        </div>
                        <div className="font-bold text-sm text-[#1E1410] break-words">{book.title}</div>
                        <div className="text-xs text-[#4A3B31]">{book.author}</div>
                        <div className="text-xs text-[#4A3B31] truncate">
                          Owner: {book.student} • {book.availability}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => onInspectOriginal(book)}
                        className="flex-1 bg-[#3E2723] text-[#F5F2EC] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 min-h-[40px]"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#C19A6B]" />
                        <span>Review</span>
                      </button>
                      {book.status === 'Pending Review' && (
                        <>
                          <button
                            onClick={() =>
                              onUpdateBookStatus(
                                book.id,
                                'Approved',
                                'Listing approved for student borrowing and exchange.'
                              )
                            }
                            className="flex-1 bg-emerald-800 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 min-h-[40px]"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() =>
                              onUpdateBookStatus(
                                book.id,
                                'Rejected',
                                'Please upload a clearer photo and accurate book details.'
                              )
                            }
                            className="bg-amber-950/15 text-amber-900 border border-amber-900/30 px-3 py-2 rounded-xl text-xs font-bold min-h-[40px]"
                            title="Reject listing"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => onDeleteBook(book.id)}
                        className="bg-red-900/15 text-red-900 border border-red-900/30 px-3 py-2 rounded-xl text-xs font-bold min-h-[40px]"
                        title="Remove listing"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto max-h-[600px]">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#EFE8DC] border-b border-[#8C6D53]/30 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2C1810]">
                  <tr>
                    <th className="py-4 px-6">Book &amp; Author</th>
                    <th className="py-4 px-6">Genre &amp; Meetup Spot</th>
                    <th className="py-4 px-6">Book Owner</th>
                    <th className="py-4 px-6">Condition &amp; Mode</th>
                    <th className="py-4 px-6">Review Status</th>
                    <th className="py-4 px-6 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#8C6D53]/20 text-sm sm:text-base">
                  {filteredListings.map((book) => (
                    <tr key={book.id} className="hover:bg-[#3E2723]/5 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3.5">
                          <img
                            src={book.processedImage}
                            alt=""
                            loading="lazy"
                            className="w-12 h-16 object-cover rounded-lg border border-[#8C6D53]/40 shrink-0"
                          />
                          <div className="space-y-0.5">
                            <div className="text-base font-bold text-[#1E1410] flex items-center gap-2">
                              <span>{book.title}</span>
                              {book.isReported && (
                                <span className="px-2 py-0.5 rounded-full bg-red-950/15 text-red-900 text-xs font-bold">
                                  Reported
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-[#4A3B31] font-medium">{book.author}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 space-y-1.5">
                        <span className="inline-block text-sm bg-[#3E2723]/10 text-[#2C1810] px-3 py-1 rounded-full font-bold border border-[#8C6D53]/30">
                          {book.genre}
                        </span>
                        <div className="text-xs sm:text-sm text-[#4A3B31] max-w-[240px] leading-snug">
                          {book.pickupZone || CAMPUS_PICKUP_ZONES[0]}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm font-semibold text-[#1E1410]">
                        {book.student}
                      </td>
                      <td className="py-4 px-6 space-y-1">
                        <span className="inline-block text-sm bg-[#FAF6ED] px-3 py-1 rounded-lg font-medium text-[#1E1410] border border-[#8C6D53]/25">
                          {book.condition}
                        </span>
                        <div className="text-xs text-[#4A3B31] font-semibold">
                          {book.availability} • {book.lendingMode || 'Borrow or Exchange'}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-block px-3.5 py-1.5 rounded-full text-sm font-bold border ${
                            book.status === 'Approved'
                              ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                              : book.status === 'Rejected'
                              ? 'bg-red-950/15 text-red-900 border-red-900/30'
                              : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                          }`}
                        >
                          {book.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => onInspectOriginal(book)}
                          className="bg-[#3E2723] text-[#F5F2EC] px-3.5 py-2 rounded-xl text-sm font-bold hover:bg-[#2C1E1B] transition-all inline-flex items-center space-x-1.5 shadow-sm"
                        >
                          <Eye className="w-4 h-4 text-[#C19A6B]" />
                          <span>Review</span>
                        </button>
                        {book.status === 'Pending Review' && (
                          <>
                            <button
                              onClick={() =>
                                onUpdateBookStatus(
                                  book.id,
                                  'Approved',
                                  'Listing approved for student borrowing and exchange.'
                                )
                              }
                              className="bg-emerald-800 text-white px-3.5 py-2 rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all inline-flex items-center space-x-1 shadow-sm"
                            >
                              <Check className="w-4 h-4" />
                              <span>Approve</span>
                            </button>
                            <button
                              onClick={() =>
                                onUpdateBookStatus(
                                  book.id,
                                  'Rejected',
                                  'Please upload a clearer photo and accurate book details.'
                                )
                              }
                              className="bg-amber-950/15 text-amber-900 border border-amber-900/30 px-3 py-2 rounded-xl text-sm font-bold hover:bg-amber-950/25 transition-all inline-flex items-center"
                              title="Reject listing"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => onDeleteBook(book.id)}
                          className="bg-red-900/15 text-red-900 border border-red-900/30 px-3 py-2 rounded-xl text-sm font-bold hover:bg-red-900/25 transition-all inline-flex items-center"
                          title="Remove listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* SECTION 4: BORROWING MANAGEMENT */}
      {adminTab === 'borrowings' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-4 sm:p-6 md:p-7 border-b border-[#8C6D53]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h3 className="text-xl sm:text-2xl font-serif font-extrabold">
                Peer Borrowing Transactions &amp; Return Tracking
              </h3>
              <p className="text-xs sm:text-sm text-[#4A3B31] font-medium">
                Monitor active student borrowings, 14-day target return dates, overdue flags, and confirmed returns to owners.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <span className="px-4 py-2 bg-[#EFE8DC] text-[#2C1810] rounded-full text-xs sm:text-sm font-bold border border-[#8C6D53]/40">
                {activeBorrowings.length} Active
              </span>
              {overdueBorrowings.length > 0 && (
                <span className="px-4 py-2 bg-red-950/15 text-red-900 rounded-full text-xs sm:text-sm font-bold border border-red-900/30 flex items-center space-x-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{overdueBorrowings.length} Overdue</span>
                </span>
              )}
            </div>
          </div>

          {borrowTransactions.length === 0 ? (
            <div className="p-8 sm:p-12 text-center text-[#4A3B31] text-sm sm:text-base font-medium">
              No borrowing transactions have been recorded yet.
            </div>
          ) : (
            <>
              {/* Mobile Borrowing Cards */}
              <div className="md:hidden divide-y divide-[#8C6D53]/20">
                {borrowTransactions.map((req) => {
                  const due = req.dueDate || addDaysIso(req.createdAt, 14);
                  const isReturned = req.status === 'Returned' || Boolean(req.returnedAt);
                  const isActive =
                    !isReturned &&
                    (req.status === 'Approved for Pickup' ||
                      req.status === 'Completed' ||
                      req.status === 'Return Requested');
                  const isOverdue = isActive && due < todayIso;
                  return (
                    <div key={`mob-br-${req.id}`} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-sm break-words">{req.bookTitle}</div>
                          <div className="text-xs text-[#4A3B31]">{req.bookAuthor}</div>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                            isReturned
                              ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                              : req.status === 'Return Requested'
                              ? 'bg-amber-950/20 text-amber-950 border-amber-900/40'
                              : isOverdue
                              ? 'bg-red-950/15 text-red-900 border-red-900/30'
                              : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                          }`}
                        >
                          {isReturned
                            ? 'Returned'
                            : req.status === 'Return Requested'
                            ? 'Return Requested'
                            : isOverdue
                            ? 'Overdue'
                            : req.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#221814] font-semibold">
                        {req.requesterName} → {req.ownerName}
                      </div>
                      <div className="text-xs text-[#4A3B31]">
                        {req.pickupZone} • Requested {req.createdAt} •{' '}
                        {req.returnedAt ? `Returned ${req.returnedAt}` : `Target Return ${due}`}
                      </div>
                      {req.returnNote && (
                        <div className="text-xs text-amber-950 bg-amber-950/10 rounded-xl p-2 border border-amber-900/20">
                          Return note: &ldquo;{req.returnNote}&rdquo;
                        </div>
                      )}
                      {(req.status === 'Completed' || req.status === 'Return Requested') &&
                        !isReturned && (
                          <button
                            onClick={() => onMarkBorrowReturned(req.id)}
                            className="w-full bg-[#3E2723] text-[#F5F2EC] py-2.5 rounded-xl text-xs font-bold min-h-[42px]"
                          >
                            {req.status === 'Return Requested' ? 'Confirm Return' : 'Mark Returned'}
                          </button>
                        )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#3E2723]/10 border-b border-[#8C6D53]/30 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2C1810]">
                    <th className="py-4 px-6">Book</th>
                    <th className="py-4 px-6">Borrower → Owner</th>
                    <th className="py-4 px-6">Dates &amp; Due Window</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#8C6D53]/20 text-sm sm:text-base">
                  {borrowTransactions.map((req) => {
                    const due = req.dueDate || addDaysIso(req.createdAt, 14);
                    const isReturned = req.status === 'Returned' || Boolean(req.returnedAt);
                    const isActive =
                      !isReturned &&
                      (req.status === 'Approved for Pickup' ||
                        req.status === 'Completed' ||
                        req.status === 'Return Requested');
                    const isOverdue = isActive && due < todayIso;
                    return (
                      <tr key={req.id} className="hover:bg-[#3E2723]/5">
                        <td className="py-4 px-6">
                          <div className="font-bold">{req.bookTitle}</div>
                          <div className="text-sm text-[#4A3B31]">{req.bookAuthor}</div>
                          {req.returnNote && (
                            <div className="text-xs text-amber-950 font-medium mt-1">
                              Return note: &ldquo;{req.returnNote}&rdquo;
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 text-sm">
                          <div className="font-semibold">
                            {req.requesterName} → {req.ownerName}
                          </div>
                          <div className="text-xs text-[#4A3B31]">{req.pickupZone}</div>
                        </td>
                        <td className="py-4 px-6 text-sm">
                          <div>Requested: {req.createdAt}</div>
                          {req.returnRequestedAt && !isReturned && (
                            <div className="font-semibold text-amber-900">
                              Return Requested: {req.returnRequestedAt}
                            </div>
                          )}
                          <div className={`font-semibold ${isOverdue ? 'text-red-900' : 'text-[#4A3B31]'}`}>
                            {req.returnedAt ? `Returned: ${req.returnedAt}` : `Target Return: ${due}`}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`px-3 py-1 rounded-full text-xs sm:text-sm font-bold border ${
                              isReturned
                                ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                                : req.status === 'Return Requested'
                                ? 'bg-amber-950/20 text-amber-950 border-amber-900/40'
                                : isOverdue
                                ? 'bg-red-950/15 text-red-900 border-red-900/30'
                                : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                            }`}
                          >
                            {isReturned
                              ? 'Returned to Owner'
                              : req.status === 'Return Requested'
                              ? 'Return Requested'
                              : isOverdue
                              ? 'Overdue Return'
                              : req.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          {(req.status === 'Completed' || req.status === 'Return Requested') &&
                            !isReturned && (
                              <button
                                onClick={() => onMarkBorrowReturned(req.id)}
                                className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-4 py-2 rounded-xl text-sm font-bold"
                              >
                                {req.status === 'Return Requested' ? 'Confirm Return' : 'Mark Returned'}
                              </button>
                            )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* SECTION 5: EXCHANGE MANAGEMENT */}
      {adminTab === 'exchanges' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-4 sm:p-6 md:p-7 border-b border-[#8C6D53]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h3 className="text-xl sm:text-2xl font-serif font-extrabold">
                Peer-to-Peer Book Exchange Monitor
              </h3>
              <p className="text-xs sm:text-sm text-[#4A3B31] font-medium">
                Track proposed student book swaps, offered trade titles, campus meetup locations, and exchange completions.
              </p>
            </div>
            <span className="px-4 py-2 bg-emerald-950/15 text-emerald-900 rounded-full text-xs sm:text-sm font-bold border border-emerald-900/30 flex items-center space-x-1.5 w-fit shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
              <span>{completedExchanges.length} Completed Exchanges</span>
            </span>
          </div>

          {exchangeTransactions.length === 0 ? (
            <div className="p-8 sm:p-12 text-center text-[#4A3B31] text-sm sm:text-base font-medium">
              No peer book exchanges have been proposed yet.
            </div>
          ) : (
            <>
              {/* Mobile Exchange Cards */}
              <div className="md:hidden divide-y divide-[#8C6D53]/20">
                {exchangeTransactions.map((req) => (
                  <div key={`mob-ex-${req.id}`} className="p-4 space-y-2.5">
                    <div className="flex items-start space-x-3">
                      <img
                        src={req.bookImage}
                        alt=""
                        className="w-12 h-16 object-cover rounded-lg border border-[#8C6D53]/40 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-[#4A3B31]">{req.id}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              req.status === 'Completed'
                                ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                                : req.status === 'Declined'
                                ? 'bg-red-950/15 text-red-900 border-red-900/30'
                                : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#1E1410] break-words">{req.bookTitle}</div>
                        <div className="text-xs text-[#4A3B31]">{req.bookAuthor}</div>
                        {req.offeredBookTitle && (
                          <div className="text-xs font-semibold text-[#3E2723]">
                            Trade Offer: {req.offeredBookTitle}
                          </div>
                        )}
                        <div className="text-xs font-semibold">
                          Owner: {req.ownerName} • Proposer: {req.requesterName}
                        </div>
                        <div className="text-xs text-[#4A3B31]">
                          {req.pickupZone} • {req.preferredSlot}
                          {req.pickupPin ? ` • PIN #${req.pickupPin}` : ''}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#3E2723]/10 border-b border-[#8C6D53]/30 text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#2C1810]">
                    <th className="py-4 px-6">Requested Book</th>
                    <th className="py-4 px-6">Swap Participants</th>
                    <th className="py-4 px-6">Meetup Location</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#8C6D53]/20 text-sm sm:text-base">
                  {exchangeTransactions.map((req) => (
                    <tr key={req.id} className="hover:bg-[#3E2723]/5">
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3.5">
                          <img
                            src={req.bookImage}
                            alt=""
                            className="w-12 h-16 object-cover rounded-lg border border-[#8C6D53]/40 shrink-0"
                          />
                          <div className="space-y-0.5">
                            <div className="text-base font-bold text-[#1E1410]">{req.bookTitle}</div>
                            <div className="text-sm text-[#4A3B31] font-medium">{req.bookAuthor}</div>
                            {req.offeredBookTitle && (
                              <div className="text-xs font-semibold text-[#3E2723]">
                                Trade Offer: {req.offeredBookTitle}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm font-semibold">
                        <div>Owner: {req.ownerName}</div>
                        <div className="text-xs sm:text-sm text-[#4A3B31] font-medium">
                          Proposer: {req.requesterName}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm text-[#221814]">
                        <div>{req.pickupZone}</div>
                        <div className="text-xs text-[#4A3B31]">{req.preferredSlot}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-3.5 py-1.5 rounded-full text-sm font-bold border inline-flex items-center space-x-1.5 ${
                            req.status === 'Completed'
                              ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                              : req.status === 'Declined'
                              ? 'bg-red-950/15 text-red-900 border-red-900/30'
                              : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{req.status}</span>
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right text-sm font-mono text-[#4A3B31] font-semibold">
                        {req.id}
                        {req.pickupPin ? ` • PIN #${req.pickupPin}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* SECTION 6: REPORTS, ANALYTICS & CAMPUS UPDATES */}
      {adminTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-6 shadow-xl">
            <div className="space-y-1">
              <h3 className="text-2xl font-serif font-extrabold">
                Platform Participation &amp; Sharing Reports
              </h3>
              <p className="text-sm text-[#4A3B31] font-medium">
                Live breakdown calculated directly from registered students, active listings, and borrowing/exchange records.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#FAF6ED] p-6 rounded-2xl text-center space-y-1.5 border border-[#8C6D53]/40">
                <span className="text-3xl sm:text-4xl font-serif font-extrabold text-emerald-900">
                  {books.filter((b) => b.status === 'Approved').length}
                </span>
                <p className="text-sm text-[#4A3B31] font-semibold">Approved Active Listings</p>
              </div>
              <div className="bg-[#FAF6ED] p-6 rounded-2xl text-center space-y-1.5 border border-[#8C6D53]/40">
                <span className="text-3xl sm:text-4xl font-serif font-extrabold text-[#3E2723]">
                  {borrowTransactions.length} / {exchangeTransactions.length}
                </span>
                <p className="text-sm text-[#4A3B31] font-semibold">
                  Borrow vs. Exchange Requests
                </p>
              </div>
              <div className="bg-[#FAF6ED] p-6 rounded-2xl text-center space-y-1.5 border border-[#8C6D53]/40">
                <span className="text-3xl sm:text-4xl font-serif font-extrabold">
                  {bounties.filter((b) => b.status === 'Open').length}
                </span>
                <p className="text-sm text-[#4A3B31] font-semibold">Open Student Book Requests</p>
              </div>
            </div>

            <div className="bg-[#FAF6ED] p-6 rounded-2xl border border-[#8C6D53]/35 space-y-4">
              <h4 className="text-base font-bold uppercase tracking-wider text-[#2C1810]">
                Student-Listed Books by Genre
              </h4>
              <div className="space-y-3">
                {Object.entries(genreCounts).map(([genreName, count]) => {
                  const pct = Math.round((count / Math.max(1, books.length)) * 100);
                  return (
                    <div key={genreName} className="space-y-1.5">
                      <div className="flex justify-between text-sm font-bold">
                        <span>{genreName}</span>
                        <span>
                          {count} books ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-3 bg-[#8C6D53]/20 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#3E2723] rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Campus Announcements & Wanted Request Moderation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-7 space-y-5 shadow-xl">
              <div className="flex items-center space-x-3">
                <div className="w-11 h-11 rounded-2xl bg-[#3E2723] text-[#C19A6B] flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-serif font-extrabold">
                    Post Campus Community Update
                  </h3>
                  <p className="text-sm text-[#4A3B31] font-medium">
                    Appears in the Student Community Feed and sends an alert to students.
                  </p>
                </div>
              </div>

              <form onSubmit={handlePublish} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                    Update Headline
                  </label>
                  <input
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="E.g., Semester Textbook Exchange Meetup"
                    className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-3 text-sm font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                      Category
                    </label>
                    <select
                      value={annCategory}
                      onChange={(e) =>
                        setAnnCategory(e.target.value as CampusAnnouncement['category'])
                      }
                      className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-3.5 py-3 text-sm font-bold"
                    >
                      <option value="Book Drive">Book Drive</option>
                      <option value="Platform Notice">Platform Notice</option>
                      <option value="Exam Week">Exam Week</option>
                      <option value="Exchange Meetup">Exchange Meetup</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                      Campus Meetup Spot
                    </label>
                    <select
                      value={annLocation}
                      onChange={(e) => setAnnLocation(e.target.value)}
                      className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-3.5 py-3 text-sm font-bold"
                    >
                      {CAMPUS_PICKUP_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#2C1810] mb-1.5">
                    Message
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={annMessage}
                    onChange={(e) => setAnnMessage(e.target.value)}
                    placeholder="Share meetup times, semester exchange instructions, or community guidelines..."
                    className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-3 text-sm font-semibold"
                  />
                </div>

                <label className="flex items-center space-x-2.5 text-sm font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={annPinned}
                    onChange={(e) => setAnnPinned(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span>Pin to top of Community Feed</span>
                </label>

                <button
                  type="submit"
                  className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-3.5 rounded-2xl text-sm font-bold uppercase tracking-wider shadow-md"
                >
                  Publish Campus Update
                </button>
              </form>
            </div>

            <div className="space-y-6">
              <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-4 shadow-xl">
                <h3 className="text-xl font-serif font-extrabold">
                  Published Updates ({announcements.length})
                </h3>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="p-4 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#3E2723]/10 text-[#2C1810]">
                            {ann.category}
                          </span>
                          <h4 className="font-bold text-base mt-1.5">{ann.title}</h4>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => onTogglePinAnnouncement(ann.id)}
                            className={`p-2 rounded-lg border ${
                              ann.pinned
                                ? 'bg-[#3E2723] text-[#C19A6B] border-[#3E2723]'
                                : 'bg-white border-[#8C6D53]/30'
                            }`}
                            title="Toggle Pin"
                          >
                            <Pin className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteAnnouncement(ann.id)}
                            className="p-2 rounded-lg bg-red-950/10 text-red-900 border border-red-900/20"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-[#221814] leading-relaxed">{ann.message}</p>
                      <div className="text-xs text-[#4A3B31] font-medium">
                        {ann.location} • {ann.publishedAt}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-3 shadow-xl">
                <h3 className="text-xl font-serif font-extrabold">
                  Student Wanted Book Requests ({bounties.length})
                </h3>
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {bounties.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-bold text-sm truncate">
                          {b.title} {b.urgent ? '🔥' : ''}
                        </div>
                        <div className="text-xs sm:text-sm text-[#4A3B31]">
                          Requested by {b.requestedBy} • {b.status}
                        </div>
                      </div>
                      <button
                        onClick={() => onDeleteBounty(b.id)}
                        className="p-2 rounded-lg bg-red-950/10 text-red-900 border border-red-900/20 shrink-0"
                        title="Remove Request"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 font-sans">
          <div className="bg-white border-2 border-[#8C6D53]/60 rounded-3xl sm:rounded-[2.5rem] max-w-2xl w-full p-5 sm:p-8 space-y-5 shadow-2xl relative text-[#1E1410] max-h-[92dvh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedRequest(null)}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-[#3E2723]/10 hover:bg-[#3E2723]/20 min-w-[40px] min-h-[40px] flex items-center justify-center"
              aria-label="Close request details"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1 pr-12">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#3E2723]">
                Request {selectedRequest.id} • {selectedRequest.exchangeType === 'Borrow' ? 'Borrowing' : 'Book Exchange'}
              </span>
              <h3 className="text-2xl font-serif font-extrabold">{selectedRequest.bookTitle}</h3>
              <p className="text-sm text-[#4A3B31]">by {selectedRequest.bookAuthor}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start bg-[#FAF6ED] border border-[#8C6D53]/35 rounded-2xl p-4">
              <img
                src={selectedRequest.bookImage}
                alt={selectedRequest.bookTitle}
                className="w-24 h-32 object-cover rounded-xl border border-[#8C6D53]/40 shrink-0"
              />
              <div className="space-y-1.5 text-sm flex-1 min-w-0">
                <div>
                  <span className="text-[#4A3B31]">Current Status: </span>
                  <strong>
                    {selectedRequest.status === 'Approved for Pickup'
                      ? 'Approved'
                      : selectedRequest.status === 'Declined'
                      ? 'Rejected'
                      : selectedRequest.status}
                  </strong>
                  {selectedRequest.pickupPin ? ` (PIN #${selectedRequest.pickupPin})` : ''}
                </div>
                <div>
                  <span className="text-[#4A3B31]">Requesting Student: </span>
                  <strong>{selectedRequest.requesterName}</strong>
                </div>
                <div className="text-xs text-[#4A3B31]">
                  Email: {selectedRequest.requesterEmail}
                  {selectedRequest.requesterDepartment ? ` • Dept: ${selectedRequest.requesterDepartment}` : ''}
                  {selectedRequest.requesterStudentId ? ` • ID: ${selectedRequest.requesterStudentId}` : ''}
                </div>
                <div>
                  <span className="text-[#4A3B31]">Book Owner: </span>
                  <strong>{selectedRequest.ownerName}</strong> ({selectedRequest.ownerEmail})
                </div>
                <div>
                  <span className="text-[#4A3B31]">Meetup: </span>
                  <span>
                    {selectedRequest.pickupZone} • {selectedRequest.preferredSlot}
                  </span>
                </div>
                <div>
                  <span className="text-[#4A3B31]">Submitted On: </span>
                  <span>{selectedRequest.createdAt}</span>
                </div>
                {selectedRequest.offeredBookTitle && (
                  <div>
                    <span className="text-[#4A3B31]">Offered Book: </span>
                    <strong>{selectedRequest.offeredBookTitle}</strong>
                  </div>
                )}
                {selectedRequest.note && (
                  <p className="text-xs italic text-[#4A3B31] pt-1">
                    Note: &ldquo;{selectedRequest.note}&rdquo;
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-[#8C6D53]/30">
              {selectedRequest.status === 'Pending' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onDeclineRequest(selectedRequest.id);
                      setSelectedRequest(null);
                    }}
                    className="px-5 py-3 rounded-xl border-2 border-red-900/40 text-red-900 text-sm font-bold min-h-[44px]"
                  >
                    Reject Request
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApprovePickup(selectedRequest.id);
                      setSelectedRequest(null);
                    }}
                    className="px-5 py-3 rounded-xl bg-[#3E2723] text-[#F5F2EC] text-sm font-bold min-h-[44px]"
                  >
                    Approve &amp; Issue PIN
                  </button>
                </>
              )}
              {(selectedRequest.status === 'Return Requested' ||
                (selectedRequest.status === 'Completed' &&
                  selectedRequest.exchangeType === 'Borrow' &&
                  !selectedRequest.returnedAt)) && (
                <button
                  type="button"
                  onClick={() => {
                    onMarkBorrowReturned(selectedRequest.id);
                    setSelectedRequest(null);
                  }}
                  className="px-5 py-3 rounded-xl bg-emerald-800 text-white text-sm font-bold min-h-[44px]"
                >
                  Confirm Return &amp; Restore Book
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
