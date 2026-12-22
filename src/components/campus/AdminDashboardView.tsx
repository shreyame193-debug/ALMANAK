import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookCheck,
  BookOpen,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Eye,
  LayoutDashboard,
  MapPin,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { computeDeadlineState } from '@/components/campus/StudentPortalViews';
import { CAMPUS_PICKUP_ZONES } from '@/data/campusSeed';
import {
  AdminSidebarTab,
  BookItem,
  CampusNotification,
  DbStudentAdminRecord,
  ExchangeRequest,
  UserSession,
} from '@/types/campus';

const FALLBACK_COVER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420"><rect width="300" height="420" fill="#2C1810"/><text x="150" y="210" font-family="Georgia,serif" font-size="20" fill="#F5F2EC" text-anchor="middle">ALMANAK</text></svg>`
  );

interface AdminDashboardViewProps {
  currentUser: UserSession;
  books: BookItem[];
  exchanges: ExchangeRequest[];
  dbStudents: DbStudentAdminRecord[];
  notifications: CampusNotification[];
  onRefresh: () => void;
  onReviewBook: (id: string, decision: 'Approved' | 'Rejected', notes?: string) => Promise<void>;
  onDeleteBook: (id: string) => Promise<void>;
  onInspectBook: (book: BookItem) => void;
  onToggleStudentAccess: (email: string, nextActive: boolean) => Promise<void>;
  onMarkAllNotificationsRead: () => void;
  onCheckOverdueAlerts: () => Promise<void>;
}

export function AdminDashboardView({
  currentUser,
  books,
  exchanges,
  dbStudents,
  notifications,
  onRefresh,
  onReviewBook,
  onDeleteBook,
  onInspectBook,
  onToggleStudentAccess,
  onMarkAllNotificationsRead,
  onCheckOverdueAlerts,
}: AdminDashboardViewProps) {
  const [sidebarTab, setSidebarTab] = useState<AdminSidebarTab>('overview');
  const [bookSearch, setBookSearch] = useState('');
  const [bookStatusFilter, setBookStatusFilter] = useState<string>('ALL');
  const [recordFilter, setRecordFilter] = useState<
    'All' | 'Pending' | 'Active' | 'Returned' | 'Overdue'
  >('All');
  const [studentSearch, setStudentSearch] = useState('');
  const [busyBookId, setBusyBookId] = useState<string | null>(null);

  // Real metrics strictly separated
  const totalRegisteredStudents = dbStudents.length;
  const listedBooks = books.filter((b) => b.status !== 'Removed');
  const pendingApprovalBooks = listedBooks.filter((b) => b.status === 'Pending Review');
  const totalBorrowingTransactions = exchanges.length;
  const activeBorrowings = exchanges.filter((e) => e.status === 'Active');
  const completedReturns = exchanges.filter((e) => e.status === 'Returned');

  const overdueBorrowings = useMemo(
    () =>
      activeBorrowings.filter((e) => {
        const st = computeDeadlineState(e.returnDeadline || e.dueDate);
        return st.isOverdue;
      }),
    [activeBorrowings]
  );

  const adminNotifications = useMemo(
    () => notifications.filter((n) => n.targetEmail === 'ADMIN'),
    [notifications]
  );
  const unreadAdminNotifs = adminNotifications.filter((n) => !n.read).length;

  const sidebarItems: Array<{
    id: AdminSidebarTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'book-approvals',
      label: 'Book Approvals',
      icon: BookCheck,
      badge: pendingApprovalBooks.length,
    },
    { id: 'all-books', label: 'All Books', icon: BookOpen },
    { id: 'borrowing-records', label: 'Borrowing Records', icon: ClipboardList },
    {
      id: 'overdue',
      label: 'Overdue Books',
      icon: AlertTriangle,
      badge: overdueBorrowings.length,
    },
    { id: 'students', label: 'Students', icon: Users },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadAdminNotifs,
    },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Genuine Live Activity Feed derived directly from Supabase rows
  const liveActivity = useMemo(() => {
    const items: Array<{
      id: string;
      badge: string;
      title: string;
      detail: string;
      sortTime: string;
      targetTab: AdminSidebarTab;
    }> = [];

    for (const ex of exchanges) {
      const sortTime =
        ex.returnedAt || ex.handedOverAt || ex.acceptedAt || ex.updatedAt || ex.createdAtIso;
      items.push({
        id: `ex-${ex.id}`,
        badge: ex.status,
        title: `${ex.bookTitle} (${ex.id})`,
        detail: `${ex.requesterName} ← Owner: ${ex.ownerName}`,
        sortTime,
        targetTab:
          ex.status === 'Active' && computeDeadlineState(ex.returnDeadline || ex.dueDate).isOverdue
            ? 'overdue'
            : 'borrowing-records',
      });
    }

    for (const b of books.filter((bk) => Boolean(bk.studentEmail || bk.ownerAuthId))) {
      items.push({
        id: `bk-${b.id}`,
        badge: b.status,
        title: b.title,
        detail: `Uploaded by ${b.student} (${b.uploadDate})`,
        sortTime: b.reviewedAt || b.uploadDate,
        targetTab: b.status === 'Pending Review' ? 'book-approvals' : 'all-books',
      });
    }

    return items.sort((a, b) => b.sortTime.localeCompare(a.sortTime)).slice(0, 12);
  }, [exchanges, books]);

  const filteredBorrowingRecords = useMemo(() => {
    const sorted = [...exchanges].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    return sorted.filter((ex) => {
      if (recordFilter === 'All') return true;
      if (recordFilter === 'Pending') return ex.status === 'Pending' || ex.status === 'Accepted';
      if (recordFilter === 'Active') return ex.status === 'Active';
      if (recordFilter === 'Returned') return ex.status === 'Returned';
      if (recordFilter === 'Overdue') {
        return (
          ex.status === 'Active' && computeDeadlineState(ex.returnDeadline || ex.dueDate).isOverdue
        );
      }
      return true;
    });
  }, [exchanges, recordFilter]);

  const filteredAllBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return books.filter((b) => {
      if (bookStatusFilter !== 'ALL') {
        if (bookStatusFilter === 'Currently Borrowed') {
          if (b.availability !== 'Currently Borrowed') return false;
        } else if (b.status !== bookStatusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return `${b.title} ${b.author} ${b.student} ${b.genre}`.toLowerCase().includes(q);
    });
  }, [books, bookSearch, bookStatusFilter]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return dbStudents;
    return dbStudents.filter((s) =>
      `${s.full_name} ${s.email} ${s.usn} ${s.department}`.toLowerCase().includes(q)
    );
  }, [dbStudents, studentSearch]);

  const genreStats = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of listedBooks) {
      counts[b.genre] = (counts[b.genre] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [listedBooks]);

  const openNotificationTarget = (n: CampusNotification) => {
    const lv = n.linkView;
    if (lv === 'book-approvals' || n.type === 'book_submitted') setSidebarTab('book-approvals');
    else if (lv === 'overdue' || n.type === 'overdue') setSidebarTab('overdue');
    else setSidebarTab('borrowing-records');
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 font-sans text-[#1E1410]">
      {/* Admin Sidebar */}
      <aside className="lg:w-64 shrink-0">
        <div className="bg-[#EFE8DC] border-2 border-[#8C6D53]/40 rounded-3xl p-3 lg:p-4 space-y-2 lg:sticky lg:top-24">
          <div className="px-3 py-2 border-b border-[#8C6D53]/25 hidden lg:block">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8C6D53]">
              Platform Supervision
            </span>
            <h3 className="font-serif font-extrabold text-lg">Admin Console</h3>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = sidebarTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSidebarTab(item.id)}
                  className={`px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-between gap-2 whitespace-nowrap shrink-0 transition-all min-h-[42px] ${
                    active
                      ? 'bg-[#3E2723] text-[#F5F2EC] shadow-sm'
                      : 'text-[#2C1810] hover:bg-white/70'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#C19A6B] shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                        item.id === 'overdue'
                          ? 'bg-red-600 text-white'
                          : active
                          ? 'bg-[#C19A6B] text-[#1E1410]'
                          : 'bg-[#3E2723] text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content Panel */}
      <div className="flex-1 min-w-0 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#8C6D53]/30 rounded-3xl px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-serif font-extrabold truncate">
              {sidebarItems.find((i) => i.id === sidebarTab)?.label}
            </h2>
            <p className="text-xs sm:text-sm text-[#4A3B31]">
              Admin approves book uploads and monitors all student-to-student borrowing records.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-4 py-2.5 rounded-2xl bg-[#EFE8DC] hover:bg-[#E5DBCA] border border-[#8C6D53]/40 text-xs sm:text-sm font-bold flex items-center gap-2 self-start sm:self-auto min-h-[40px]"
          >
            <RefreshCw className="w-4 h-4 text-[#8C6D53]" />
            <span>Sync Live Data</span>
          </button>
        </div>

        {/* 1. OVERVIEW */}
        {sidebarTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: 'Registered Students', value: totalRegisteredStudents },
                { label: 'Student-Listed Books', value: listedBooks.length },
                { label: 'Books Pending Approval', value: pendingApprovalBooks.length },
                { label: 'Total Borrowing Transactions', value: totalBorrowingTransactions },
                { label: 'Currently Borrowed Books', value: activeBorrowings.length },
                { label: 'Completed Returns', value: completedReturns.length },
                {
                  label: 'Overdue Unreturned Books',
                  value: overdueBorrowings.length,
                  danger: overdueBorrowings.length > 0,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`p-4 sm:p-5 rounded-3xl border-2 shadow-sm ${
                    stat.danger
                      ? 'bg-red-50 border-red-400 text-red-950'
                      : 'bg-white border-[#8C6D53]/30'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                    {stat.label}
                  </div>
                  <div className="text-3xl font-serif font-extrabold mt-1">{stat.value}</div>
                </div>
              ))}
            </div>

            <div className="bg-white border-2 border-[#8C6D53]/30 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-serif font-extrabold">Live Database Activity Feed</h3>
                  <p className="text-xs text-[#4A3B31]">
                    Real-time book uploads and peer borrowing events directly from Supabase.
                  </p>
                </div>
              </div>

              {liveActivity.length === 0 ? (
                <p className="text-sm text-[#4A3B31] py-6 text-center">
                  No recorded activity yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {liveActivity.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setSidebarTab(act.targetTab)}
                      className="w-full text-left p-3.5 rounded-2xl bg-[#FAF6ED] hover:bg-[#EFE8DC] border border-[#8C6D53]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{act.title}</div>
                        <div className="text-xs text-[#4A3B31] truncate">{act.detail}</div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#3E2723] text-[#F5F2EC] text-[11px] font-bold self-start sm:self-center shrink-0">
                        {act.badge}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. BOOK APPROVALS */}
        {sidebarTab === 'book-approvals' && (
          <div className="space-y-4">
            {pendingApprovalBooks.length === 0 ? (
              <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center space-y-1.5">
                <p className="font-serif font-bold text-lg">No books waiting for approval.</p>
                <p className="text-sm text-[#4A3B31]">
                  New student uploads appear here automatically for admin review.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingApprovalBooks.map((book) => {
                  const busy = busyBookId === book.id;
                  return (
                    <div
                      key={book.id}
                      className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-[#8C6D53]/40 shadow-sm space-y-4"
                    >
                      <div className="flex gap-3.5">
                        <img
                          src={book.originalImage || book.processedImage || FALLBACK_COVER}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                          }}
                          alt={book.title}
                          className="w-20 h-28 object-cover rounded-2xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                            Pending Review
                          </span>
                          <h4 className="font-serif font-extrabold text-lg leading-snug break-words">
                            {book.title}
                          </h4>
                          <p className="text-xs sm:text-sm font-semibold text-[#4A3B31]">
                            {book.author}
                          </p>
                          <p className="text-xs text-[#2C1810]">
                            Uploaded by: <span className="font-bold">{book.student}</span>
                            {book.ownerDepartment ? ` (${book.ownerDepartment})` : ''}
                          </p>
                          <p className="text-xs text-[#4A3B31]">
                            {book.uploadDate} • Condition: {book.condition}
                          </p>
                        </div>
                      </div>

                      {book.description && (
                        <p className="text-xs sm:text-sm text-[#31261E] bg-[#FAF6ED] p-3 rounded-2xl border border-[#8C6D53]/20 line-clamp-3">
                          {book.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusyBookId(book.id);
                            await onReviewBook(book.id, 'Approved');
                            setBusyBookId(null);
                          }}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 min-h-[42px]"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            setBusyBookId(book.id);
                            await onReviewBook(book.id, 'Rejected');
                            setBusyBookId(null);
                          }}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-red-900 hover:bg-red-950 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 min-h-[42px]"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectBook(book)}
                          className="py-2.5 px-3.5 rounded-xl bg-[#EFE8DC] hover:bg-[#E5DBCA] text-[#2C1810] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 min-h-[42px]"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View Details</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 3. ALL BOOKS */}
        {sidebarTab === 'all-books' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-3.5 opacity-60" />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Search books by title, author, owner, or genre..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#8C6D53]/40 text-sm"
                />
              </div>
              <select
                value={bookStatusFilter}
                onChange={(e) => setBookStatusFilter(e.target.value)}
                className="bg-white border border-[#8C6D53]/40 rounded-2xl px-4 py-2.5 text-sm font-bold"
              >
                <option value="ALL">All Statuses</option>
                <option value="Approved">Approved</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Currently Borrowed">Currently Borrowed</option>
                <option value="Rejected">Rejected</option>
                <option value="Removed">Removed</option>
              </select>
            </div>

            <div className="space-y-3">
              {filteredAllBooks.map((book) => (
                <div
                  key={book.id}
                  className="p-4 rounded-3xl bg-white border border-[#8C6D53]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={book.processedImage || book.originalImage || FALLBACK_COVER}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                      }}
                      alt={book.title}
                      className="w-12 h-16 object-cover rounded-xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <h4 className="font-serif font-bold text-base truncate">{book.title}</h4>
                      <p className="text-xs text-[#4A3B31] truncate">
                        {book.author} • Owner: {book.student}
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        <span className="px-2 py-0.5 rounded-full bg-[#EFE8DC] text-[11px] font-bold">
                          {book.status}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-[11px] font-bold">
                          {book.availability}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInspectBook(book)}
                      className="px-3 py-2 rounded-xl bg-[#EFE8DC] text-xs font-bold min-h-[38px]"
                    >
                      Inspect
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBook(book.id)}
                      className="px-3 py-2 rounded-xl bg-red-50 text-red-900 border border-red-200 text-xs font-bold flex items-center gap-1 min-h-[38px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. BORROWING RECORDS */}
        {sidebarTab === 'borrowing-records' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(['All', 'Pending', 'Active', 'Returned', 'Overdue'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setRecordFilter(f)}
                  className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold border min-h-[38px] ${
                    recordFilter === f
                      ? 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                      : 'bg-white border-[#8C6D53]/35 text-[#2C1810]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {filteredBorrowingRecords.length === 0 ? (
              <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center">
                <p className="font-serif font-bold text-lg">No matching borrowing records.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBorrowingRecords.map((rec) => {
                  const deadlineInfo = computeDeadlineState(rec.returnDeadline || rec.dueDate);
                  const isOverdue = rec.status === 'Active' && deadlineInfo.isOverdue;
                  return (
                    <div
                      key={rec.id}
                      className={`p-4 sm:p-5 rounded-3xl border-2 space-y-3 ${
                        isOverdue ? 'bg-red-50/70 border-red-400' : 'bg-white border-[#8C6D53]/35'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex gap-3.5 min-w-0">
                          <img
                            src={rec.bookImage || FALLBACK_COVER}
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                            }}
                            alt={rec.bookTitle}
                            className="w-14 h-20 object-cover rounded-xl border border-[#8C6D53]/30 shrink-0 bg-[#2C1810]"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <span className="text-[11px] font-mono font-bold text-[#8C6D53]">
                              {rec.id}
                            </span>
                            <h4 className="font-serif font-extrabold text-base sm:text-lg break-words">
                              {rec.bookTitle}
                            </h4>
                            <p className="text-xs text-[#4A3B31]">
                              <span className="font-bold text-[#1E1410]">Borrower:</span>{' '}
                              {rec.requesterName} ({rec.requesterEmail})
                              {rec.requesterDepartment ? ` • ${rec.requesterDepartment}` : ''}
                            </p>
                            <p className="text-xs text-[#4A3B31]">
                              <span className="font-bold text-[#1E1410]">Owner:</span>{' '}
                              {rec.ownerName} ({rec.ownerEmail})
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold self-start shrink-0 ${
                            isOverdue
                              ? 'bg-red-600 text-white'
                              : rec.status === 'Returned'
                              ? 'bg-emerald-100 text-emerald-900'
                              : rec.status === 'Active'
                              ? 'bg-indigo-100 text-indigo-900'
                              : rec.status === 'Accepted'
                              ? 'bg-sky-100 text-sky-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {isOverdue ? 'Overdue' : rec.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs bg-[#FAF6ED] p-3 rounded-2xl border border-[#8C6D53]/20">
                        <div>
                          <span className="font-bold text-[#8C6D53] block">Borrowing Date</span>
                          <span>
                            {rec.handedOverAt
                              ? new Date(rec.handedOverAt).toLocaleDateString()
                              : rec.createdAt}
                          </span>
                        </div>
                        <div>
                          <span className="font-bold text-[#8C6D53] block">Return Deadline</span>
                          <span>{deadlineInfo.formattedDate}</span>
                        </div>
                        <div>
                          <span className="font-bold text-[#8C6D53] block">Actual Return</span>
                          <span>
                            {rec.returnedAt
                              ? new Date(rec.returnedAt).toLocaleDateString()
                              : 'Not returned'}
                          </span>
                        </div>
                        <div>
                          <span className="font-bold text-[#8C6D53] block">Meetup Location</span>
                          <span className="truncate block">
                            {rec.meetupLocation || rec.pickupZone || 'Pending owner meetup'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 5. OVERDUE BOOKS */}
        {sidebarTab === 'overdue' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-red-50 border-2 border-red-300">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-red-950 text-sm sm:text-base">
                    Automated Overdue Monitoring
                  </h4>
                  <p className="text-xs text-red-900">
                    Active borrowings past their stored return deadline without owner return
                    confirmation appear here automatically.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCheckOverdueAlerts}
                className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white text-xs font-bold shrink-0 min-h-[40px]"
              >
                Run Overdue Check
              </button>
            </div>

            {overdueBorrowings.length === 0 ? (
              <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center">
                <p className="font-serif font-bold text-lg">No overdue books right now.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {overdueBorrowings.map((rec) => {
                  const st = computeDeadlineState(rec.returnDeadline || rec.dueDate);
                  return (
                    <div
                      key={rec.id}
                      className="p-4 sm:p-5 rounded-3xl bg-white border-2 border-red-400 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <h4 className="font-serif font-extrabold text-lg">{rec.bookTitle}</h4>
                        <p className="text-xs sm:text-sm">
                          <span className="font-bold">Borrower:</span> {rec.requesterName} (
                          {rec.requesterEmail})
                        </p>
                        <p className="text-xs sm:text-sm">
                          <span className="font-bold">Owner:</span> {rec.ownerName} ({rec.ownerEmail})
                        </p>
                        <p className="text-xs text-[#4A3B31]">Deadline: {st.formattedDate}</p>
                      </div>
                      <span className="px-4 py-2 rounded-2xl bg-red-600 text-white text-sm font-extrabold self-start sm:self-center shrink-0">
                        {st.daysDiff} day{st.daysDiff === 1 ? '' : 's'} overdue
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 6. STUDENTS */}
        {sidebarTab === 'students' && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 opacity-60" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search students by name, email, or USN..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-[#8C6D53]/40 text-sm"
              />
            </div>

            <div className="space-y-2.5">
              {filteredStudents.map((st) => (
                <div
                  key={st.ctid}
                  className="p-4 rounded-3xl bg-white border border-[#8C6D53]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-bold text-sm sm:text-base flex items-center gap-2 flex-wrap">
                      <span>{st.full_name}</span>
                      <span className="text-xs font-mono text-[#8C6D53]">{st.usn}</span>
                    </div>
                    <p className="text-xs text-[#4A3B31] break-all">
                      {st.email || 'No email on roster'} {st.department ? `• ${st.department}` : ''}
                    </p>
                  </div>
                  {st.email && (
                    <button
                      type="button"
                      onClick={() => onToggleStudentAccess(st.email, !st.is_account_active)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold min-h-[38px] self-start sm:self-center ${
                        st.is_account_active
                          ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                          : 'bg-red-100 text-red-900 hover:bg-red-200'
                      }`}
                    >
                      {st.is_account_active ? 'Active Access' : 'Access Suspended'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. NOTIFICATIONS */}
        {sidebarTab === 'notifications' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-[#4A3B31]">
                Monitoring alerts for uploads, approvals, requests, meetups, handovers, returns, and
                overdue loans.
              </p>
              {unreadAdminNotifs > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllNotificationsRead}
                  className="px-3.5 py-2 rounded-xl bg-[#EFE8DC] text-xs font-bold flex items-center gap-1.5"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>Mark Read</span>
                </button>
              )}
            </div>

            {adminNotifications.length === 0 ? (
              <div className="p-10 rounded-3xl bg-[#EFE8DC]/60 border border-[#8C6D53]/30 text-center">
                <p className="font-serif font-bold text-lg">No admin notifications yet.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {adminNotifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => openNotificationTarget(n)}
                    className={`w-full text-left p-4 rounded-3xl border-2 space-y-1 ${
                      n.read ? 'bg-white border-[#8C6D53]/25' : 'bg-[#EFE8DC] border-[#8C6D53]/55'
                    }`}
                  >
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-sm">{n.title}</span>
                      <span className="text-xs text-[#4A3B31] shrink-0">{n.time}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#31261E]">{n.message}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 8. REPORTS */}
        {sidebarTab === 'reports' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-[#8C6D53]/35 space-y-3">
              <h3 className="font-serif font-extrabold text-lg">Books Listed by Genre</h3>
              {genreStats.length === 0 ? (
                <p className="text-sm text-[#4A3B31]">No listed books yet.</p>
              ) : (
                <div className="space-y-2">
                  {genreStats.map(([genre, count]) => (
                    <div key={genre} className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{genre}</span>
                      <span className="px-3 py-0.5 rounded-full bg-[#EFE8DC] font-bold">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-3xl bg-white border border-[#8C6D53]/35 space-y-3">
              <h3 className="font-serif font-extrabold text-lg">Borrowing Lifecycle Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Pending / Accepted Requests</span>
                  <span className="font-bold">
                    {exchanges.filter((e) => e.status === 'Pending' || e.status === 'Accepted').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Active Loans</span>
                  <span className="font-bold">{activeBorrowings.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Completed Returns</span>
                  <span className="font-bold">{completedReturns.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Rejected / Cancelled</span>
                  <span className="font-bold">
                    {exchanges.filter((e) => e.status === 'Rejected' || e.status === 'Cancelled').length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 9. SETTINGS */}
        {sidebarTab === 'settings' && (
          <div className="space-y-4">
            <div className="p-5 rounded-3xl bg-white border border-[#8C6D53]/35 space-y-2">
              <div className="flex items-center gap-2 font-bold text-base">
                <ShieldCheck className="w-5 h-5 text-[#8C6D53]" />
                <span>Authenticated Administrator</span>
              </div>
              <p className="text-sm text-[#4A3B31]">
                Signed in as <span className="font-bold text-[#1E1410]">{currentUser.name}</span> (
                {currentUser.email}).
              </p>
              <p className="text-xs text-[#4A3B31] pt-1">
                Governance policy: Admins approve uploaded student book listings and monitor
                borrowing activity. Book owners exclusively accept/reject requests, confirm physical
                handovers, and confirm returns.
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-[#8C6D53]/35 space-y-3">
              <div className="flex items-center gap-2 font-bold text-base">
                <MapPin className="w-5 h-5 text-[#8C6D53]" />
                <span>Campus Meetup Areas</span>
              </div>
              <ul className="space-y-1.5 text-sm text-[#31261E]">
                {CAMPUS_PICKUP_ZONES.map((z) => (
                  <li key={z} className="px-3 py-2 rounded-xl bg-[#FAF6ED] border border-[#8C6D53]/20">
                    {z}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
