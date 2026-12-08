import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Eye,
  KeyRound,
  MapPin,
  Megaphone,
  Pin,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { CAMPUS_PICKUP_ZONES } from '@/data/campusSeed';
import {
  BookBounty,
  BookItem,
  BookStatus,
  CampusAnnouncement,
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
  bounties: BookBounty[];
  onUpdateBookStatus: (id: string, status: 'Approved' | 'Rejected', notes?: string) => void;
  onInspectOriginal: (book: BookItem) => void;
  onApprovePickup: (requestId: string) => void;
  onCompleteHandover: (requestId: string, enteredPin?: string) => void;
  onDeclineRequest: (requestId: string) => void;
  onToggleVerifyScholar: (scholarId: string) => void;
  onToggleDbStudentAccess?: (email: string, nextActive: boolean) => void;
  onAddScholar: (scholar: Omit<ScholarProfile, 'id' | 'booksShared' | 'booksBorrowed' | 'joinedAt'>) => void;
  onPublishAnnouncement: (ann: Omit<CampusAnnouncement, 'id' | 'publishedAt' | 'publishedBy'>) => void;
  onTogglePinAnnouncement: (id: string) => void;
  onDeleteAnnouncement: (id: string) => void;
  onDeleteBounty: (id: string) => void;
}

export function AdminDashboardView({
  books,
  exchanges,
  scholars,
  dbStudents = [],
  announcements,
  bounties,
  onUpdateBookStatus,
  onInspectOriginal,
  onApprovePickup,
  onCompleteHandover,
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
    'submissions' | 'handover' | 'exchanged' | 'noticeboard' | 'students' | 'analytics'
  >('submissions');
  const [submissionFilter, setSubmissionFilter] = useState<'ALL' | BookStatus>('ALL');
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});

  // New Announcement State
  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState<CampusAnnouncement['category']>('Book Drive');
  const [annLocation, setAnnLocation] = useState(CAMPUS_PICKUP_ZONES[0]);
  const [annMessage, setAnnMessage] = useState('');
  const [annPinned, setAnnPinned] = useState(true);

  // Add Scholar State
  const [newScholarName, setNewScholarName] = useState('');
  const [newScholarEmail, setNewScholarEmail] = useState('');
  const [newScholarUsn, setNewScholarUsn] = useState('');
  const [newScholarDept, setNewScholarDept] = useState('Computer Science & Engineering');

  const pendingBooks = books.filter((b) => b.status === 'Pending Review');
  const activeHandovers = exchanges.filter(
    (e) => e.status === 'Pending' || e.status === 'Approved for Pickup'
  );
  const completedExchanges = exchanges.filter((e) => e.status === 'Completed');
  const exchangedBooks = books.filter((b) => b.availability === 'Exchanged');
  const verifiedScholarsCount = scholars.filter((s) => s.verified).length;

  const filteredSubmissions = books.filter((b) =>
    submissionFilter === 'ALL' ? true : b.status === submissionFilter
  );

  // Live Genre Distribution
  const genreCounts = books.reduce<Record<string, number>>((acc, b) => {
    acc[b.genre] = (acc[b.genre] || 0) + 1;
    return acc;
  }, {});

  const totalCirculations = Math.max(exchangedBooks.length, completedExchanges.length);
  const paperSavedKg = (totalCirculations * 0.85 + books.filter((b) => b.status === 'Approved').length * 0.35).toFixed(1);
  const moneySavedInr = (totalCirculations * 650 + books.filter((b) => b.status === 'Approved').length * 180).toLocaleString();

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
    <div className="space-y-8 font-serif text-[#221814]">
      {/* Live KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-5 shadow-md space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
            Total Volumes
          </span>
          <div className="text-3xl font-extrabold">{books.length}</div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-5 shadow-md space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
            Pending Audit
          </span>
          <div className="text-3xl font-extrabold text-amber-800">{pendingBooks.length}</div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-5 shadow-md space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#3E2723]">
            Active Handovers
          </span>
          <div className="text-3xl font-extrabold text-[#3E2723]">{activeHandovers.length}</div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-5 shadow-md space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Exchanged
          </span>
          <div className="text-3xl font-extrabold text-emerald-800">{exchangedBooks.length}</div>
        </div>
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-5 shadow-md space-y-1 col-span-2 md:col-span-1">
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
            Verified Scholars
          </span>
          <div className="text-3xl font-extrabold">
            {verifiedScholarsCount}
            <span className="text-sm opacity-60 font-semibold">/{scholars.length}</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center bg-white border-2 border-[#8C6D53]/40 p-2 rounded-2xl w-fit flex-wrap gap-2 shadow-sm">
        {[
          { id: 'submissions', label: '📚 Audit Queue', count: pendingBooks.length },
          { id: 'handover', label: '🤝 Handover Desk', count: activeHandovers.length },
          { id: 'exchanged', label: '🔄 Exchanged History', count: exchangedBooks.length },
          { id: 'noticeboard', label: '📢 Campus Noticeboard', count: announcements.length },
          { id: 'students', label: '👥 Scholars', count: scholars.length },
          { id: 'analytics', label: '📊 Live Metrics' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setAdminTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              adminTab === tab.id
                ? 'bg-[#3E2723] text-[#F5F2EC] shadow-md font-extrabold'
                : 'opacity-80 hover:opacity-100 font-semibold'
            }`}
          >
            {tab.label} {tab.count !== undefined && `(${tab.count})`}
          </button>
        ))}
      </div>

      {/* TAB 1: AUDIT QUEUE */}
      {adminTab === 'submissions' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-6 border-b border-[#8C6D53]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-extrabold">
                Book Submissions & Physical Condition Audit
              </h3>
              <p className="text-xs opacity-85 italic font-semibold">
                Every student upload stays hidden from the public archive until approved here.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {(['ALL', 'Pending Review', 'Approved', 'Rejected'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setSubmissionFilter(status)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    submissionFilter === status
                      ? 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                      : 'bg-[#FAF6ED] text-[#221814] border-[#8C6D53]/40'
                  }`}
                >
                  {status === 'ALL' ? 'All' : status}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#3E2723]/10 border-b border-[#8C6D53]/30 text-[11px] font-extrabold uppercase tracking-wider">
                  <th className="py-4 px-6">Book & Author</th>
                  <th className="py-4 px-6">Genre & Zone</th>
                  <th className="py-4 px-6">Submitted By</th>
                  <th className="py-4 px-6">Condition</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Audit Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8C6D53]/20 text-sm">
                {filteredSubmissions.map((book) => (
                  <tr key={book.id} className="hover:bg-[#3E2723]/5 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-3">
                        <img
                          src={book.processedImage}
                          alt=""
                          className="w-10 h-12 object-cover rounded-lg border border-[#8C6D53]/40"
                        />
                        <div>
                          <div className="font-extrabold">{book.title}</div>
                          <div className="text-xs opacity-75 italic">{book.author}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 space-y-1">
                      <span className="inline-block text-xs bg-[#3E2723]/10 text-[#3E2723] px-2.5 py-0.5 rounded-full font-bold border border-[#8C6D53]/30">
                        {book.genre}
                      </span>
                      <div className="text-[11px] opacity-75 truncate max-w-[180px]">
                        {book.pickupZone || 'Central Library'}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-xs font-semibold">{book.student}</td>
                    <td className="py-4 px-6">
                      <span className="text-xs bg-[#FAF6ED] px-2.5 py-1 rounded-lg font-medium border border-[#8C6D53]/25">
                        {book.condition}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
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
                        className="bg-[#3E2723] text-[#F5F2EC] px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-[#2C1E1B] transition-all inline-flex items-center space-x-1 shadow-sm"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#C19A6B]" />
                        <span>Audit Photo</span>
                      </button>
                      {book.status === 'Pending Review' && (
                        <>
                          <button
                            onClick={() =>
                              onUpdateBookStatus(
                                book.id,
                                'Approved',
                                'Quick-approved after condition review.'
                              )
                            }
                            className="bg-emerald-800 text-white px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all inline-flex items-center space-x-1 shadow-sm"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            onClick={() =>
                              onUpdateBookStatus(
                                book.id,
                                'Rejected',
                                'Please re-upload a clearer cover photo showing spine condition.'
                              )
                            }
                            className="bg-red-900/15 text-red-900 border border-red-900/30 px-2.5 py-1.5 rounded-xl text-xs font-bold hover:bg-red-900/25 transition-all inline-flex items-center"
                            title="Reject submission"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: HANDOVER DESK & PIN VERIFICATION */}
      {adminTab === 'handover' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-7 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#8C6D53]/30">
            <div>
              <h3 className="text-xl font-extrabold">
                Campus Handover Desk & Pickup PIN Verification
              </h3>
              <p className="text-xs opacity-85 italic font-semibold">
                Issue 4-digit pickup codes for approved borrow requests and verify student PINs during physical desk handover.
              </p>
            </div>
            <span className="px-3.5 py-1.5 bg-[#EFE8DC] text-[#3E2723] rounded-full text-xs font-extrabold border border-[#8C6D53]/40 w-fit">
              {activeHandovers.length} Active Handovers
            </span>
          </div>

          {activeHandovers.length === 0 ? (
            <div className="p-12 text-center opacity-75 italic text-sm">
              No pending borrow requests or pickups right now.
            </div>
          ) : (
            <div className="space-y-4">
              {activeHandovers.map((req) => (
                <div
                  key={req.id}
                  className="border-2 border-[#8C6D53]/35 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#FAF6ED]"
                >
                  <div className="flex items-start space-x-4">
                    <img
                      src={req.bookImage}
                      alt=""
                      className="w-14 h-20 object-cover rounded-xl border border-[#8C6D53]/40 shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-[#8C6D53]/30">
                          {req.id}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                            req.status === 'Approved for Pickup'
                              ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                              : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#3E2723]/10 text-[#3E2723]">
                          {req.exchangeType}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-base">
                        {req.bookTitle}{' '}
                        <span className="text-xs font-normal italic opacity-75">
                          by {req.bookAuthor}
                        </span>
                      </h4>
                      <p className="text-xs font-semibold">
                        Borrower: <span className="font-extrabold">{req.requesterName}</span> → Owner:{' '}
                        <span className="font-extrabold">{req.ownerName}</span>
                      </p>
                      <p className="text-xs opacity-80 flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 text-[#8C6D53]" />
                        <span>
                          {req.pickupZone} • {req.preferredSlot}
                        </span>
                      </p>
                      {req.note && (
                        <p className="text-xs italic opacity-75">"{req.note}"</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                    {req.status === 'Pending' && (
                      <>
                        <button
                          onClick={() => onDeclineRequest(req.id)}
                          className="px-4 py-2 rounded-xl border border-red-900/35 text-red-900 text-xs font-bold hover:bg-red-950/10"
                        >
                          Decline
                        </button>
                        <button
                          onClick={() => onApprovePickup(req.id)}
                          className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-4 py-2.5 rounded-xl text-xs font-bold shadow-md flex items-center space-x-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-[#C19A6B]" />
                          <span>Issue Pickup PIN</span>
                        </button>
                      </>
                    )}

                    {req.status === 'Approved for Pickup' && (
                      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-[#8C6D53]/40">
                        <span className="text-xs font-mono font-extrabold px-2 text-[#3E2723]">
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
                          className="w-24 bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-center"
                        />
                        <button
                          onClick={() => onCompleteHandover(req.id, pinInputs[req.id])}
                          className="bg-emerald-800 hover:bg-emerald-700 text-white px-4 py-1.5 rounded-xl text-xs font-bold shadow-sm flex items-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Complete Handover</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EXCHANGED HISTORY */}
      {adminTab === 'exchanged' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl overflow-hidden shadow-xl">
          <div className="p-6 border-b border-[#8C6D53]/30 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold">
                Completed Campus Exchanges & Handover Ledger
              </h3>
              <p className="text-xs opacity-85 italic font-semibold">
                Verified archive transfers across campus desks and lockers.
              </p>
            </div>
            <span className="px-3.5 py-1.5 bg-emerald-950/15 text-emerald-900 rounded-full text-xs font-bold border border-emerald-900/30 flex items-center space-x-1.5">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{exchangedBooks.length} Circulated</span>
            </span>
          </div>

          {exchangedBooks.length === 0 ? (
            <div className="p-12 text-center opacity-75 italic">
              No book exchanges have been completed yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#3E2723]/10 border-b border-[#8C6D53]/30 text-[11px] font-extrabold uppercase tracking-wider">
                    <th className="py-4 px-6">Book Title & Author</th>
                    <th className="py-4 px-6">Original Owner</th>
                    <th className="py-4 px-6">Handover Zone</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Archive Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#8C6D53]/20 text-sm">
                  {exchangedBooks.map((book) => {
                    const req = completedExchanges.find((e) => e.bookId === book.id);
                    return (
                      <tr key={book.id} className="hover:bg-[#3E2723]/5">
                        <td className="py-4 px-6">
                          <div className="flex items-center space-x-3">
                            <img
                              src={book.processedImage}
                              alt=""
                              className="w-10 h-12 object-cover rounded-lg border border-[#8C6D53]/40"
                            />
                            <div>
                              <div className="font-extrabold">{book.title}</div>
                              <div className="text-xs opacity-75 italic">{book.author}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-xs font-semibold">
                          <div>{book.student}</div>
                          {req && (
                            <div className="text-[11px] opacity-75">
                              To: {req.requesterName}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 text-xs">
                          {req?.pickupZone || book.pickupZone || 'Central Library Desk'}
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-950/15 text-emerald-900 border border-emerald-900/30 inline-flex items-center space-x-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Handed Over</span>
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right text-xs font-mono opacity-80">
                          {book.id}
                          {req?.pickupPin ? ` • PIN #${req.pickupPin}` : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CAMPUS NOTICEBOARD & BOUNTY MODERATION */}
      {adminTab === 'noticeboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Publish Announcement */}
          <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-7 space-y-5 shadow-xl">
            <div className="flex items-center space-x-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#3E2723] text-[#C19A6B] flex items-center justify-center">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold">Publish Campus Notice</h3>
                <p className="text-xs opacity-80 italic">
                  Appears live on Student Reading Salon & triggers campus alerts.
                </p>
              </div>
            </div>

            <form onSubmit={handlePublish} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Notice Headline</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="E.g., Semester 4 VTU Book Swap Fair"
                  className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">Category</label>
                  <select
                    value={annCategory}
                    onChange={(e) =>
                      setAnnCategory(e.target.value as CampusAnnouncement['category'])
                    }
                    className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-xs font-bold"
                  >
                    <option value="Book Drive">Book Drive</option>
                    <option value="Library Notice">Library Notice</option>
                    <option value="Exam Week">Exam Week</option>
                    <option value="Reading Event">Reading Event</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">Campus Venue</label>
                  <select
                    value={annLocation}
                    onChange={(e) => setAnnLocation(e.target.value)}
                    className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-xs font-bold"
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
                <label className="block text-xs font-bold uppercase mb-1">Announcement Body</label>
                <textarea
                  rows={3}
                  required
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Share schedule, desk instructions, or book drive guidelines..."
                  className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-xs font-semibold"
                />
              </div>

              <label className="flex items-center space-x-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={annPinned}
                  onChange={(e) => setAnnPinned(e.target.checked)}
                />
                <span>Pin to top of Student Reading Salon</span>
              </label>

              <button
                type="submit"
                className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-3 rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md"
              >
                Publish Campus Bulletin
              </button>
            </form>
          </div>

          {/* Active Announcements & Student Bounties */}
          <div className="space-y-6">
            <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-4 shadow-xl">
              <h3 className="text-lg font-extrabold">Active Campus Bulletins ({announcements.length})</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#3E2723]/10 text-[#3E2723]">
                          {ann.category}
                        </span>
                        <h4 className="font-extrabold text-sm mt-1">{ann.title}</h4>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => onTogglePinAnnouncement(ann.id)}
                          className={`p-1.5 rounded-lg border ${
                            ann.pinned
                              ? 'bg-[#3E2723] text-[#C19A6B] border-[#3E2723]'
                              : 'bg-white border-[#8C6D53]/30'
                          }`}
                          title="Toggle Pin"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteAnnouncement(ann.id)}
                          className="p-1.5 rounded-lg bg-red-950/10 text-red-900 border border-red-900/20"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs opacity-85">{ann.message}</p>
                    <div className="text-[10px] opacity-65">
                      {ann.location} • {ann.publishedAt}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 space-y-3 shadow-xl">
              <h3 className="text-lg font-extrabold">Student Book Bounties ({bounties.length})</h3>
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {bounties.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl bg-[#FAF6ED] border border-[#8C6D53]/35 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-xs truncate">
                        {b.title} {b.urgent ? '🔥' : ''}
                      </div>
                      <div className="text-[11px] opacity-75">
                        Requested by {b.requestedBy} • {b.status}
                      </div>
                    </div>
                    <button
                      onClick={() => onDeleteBounty(b.id)}
                      className="p-1.5 rounded-lg bg-red-950/10 text-red-900 border border-red-900/20 shrink-0"
                      title="Remove Bounty"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SCHOLAR DIRECTORY */}
      {adminTab === 'students' && (
        <div className="space-y-6">
          {dbStudents.length > 0 && (
            <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl overflow-hidden shadow-xl">
              <div className="p-6 border-b border-[#8C6D53]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-extrabold">
                    Official Institutional Roster (`public.students`)
                  </h3>
                  <p className="text-xs opacity-85 italic font-semibold">
                    Parent contact fields and eligibility controls are restricted to authenticated librarians/faculty.
                  </p>
                </div>
                <span className="px-3.5 py-1.5 bg-[#EFE8DC] text-[#3E2723] rounded-full text-xs font-extrabold border border-[#8C6D53]/40 w-fit">
                  {dbStudents.length} Records
                </span>
              </div>

              <div className="overflow-x-auto max-h-[420px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#EFE8DC] border-b border-[#8C6D53]/30 text-[10px] font-extrabold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-5">Student & USN</th>
                      <th className="py-3 px-5">Institutional Email</th>
                      <th className="py-3 px-5">Academic</th>
                      <th className="py-3 px-5">Parent Contact (Admin Only)</th>
                      <th className="py-3 px-5">Auth Status</th>
                      <th className="py-3 px-5 text-right">Eligibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8C6D53]/20">
                    {dbStudents.map((st) => (
                      <tr key={st.ctid} className="hover:bg-[#3E2723]/5">
                        <td className="py-3 px-5">
                          <div className="font-extrabold">{st.full_name || 'Unnamed Student'}</div>
                          <div className="font-mono text-[11px] opacity-75">{st.usn || '—'}</div>
                        </td>
                        <td className="py-3 px-5">
                          {st.has_valid_email ? (
                            <span className="font-mono">{st.email}</span>
                          ) : (
                            <span className="text-red-800 font-bold italic">Missing / Invalid Email</span>
                          )}
                        </td>
                        <td className="py-3 px-5">
                          <div>{st.department || '—'} {st.semester ? `• Sem ${st.semester}` : ''}</div>
                          <div className="text-[11px] opacity-75">
                            Arrears: {st.arrears || '0'} {st.is_dropout ? '• DROPOUT' : ''}
                          </div>
                        </td>
                        <td className="py-3 px-5">
                          <div>{st.parent_name || '—'}</div>
                          <div className="font-mono text-[11px] opacity-75">{st.parent_phone || '—'}</div>
                        </td>
                        <td className="py-3 px-5">
                          {st.is_dropout ? (
                            <span className="px-2 py-0.5 rounded-full bg-red-950/15 text-red-900 font-bold">
                              Dropout Blocked
                            </span>
                          ) : st.auth_user_id ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-950/15 text-emerald-900 font-bold">
                              Verified & Linked
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-950/15 text-amber-900 font-bold">
                              Awaiting Signup
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-5 text-right">
                          {!st.is_dropout && st.has_valid_email && onToggleDbStudentAccess && (
                            <button
                              onClick={() =>
                                onToggleDbStudentAccess(st.email, !st.is_account_active)
                              }
                              className={`px-3 py-1 rounded-xl font-bold border ${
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
              <div>
                <h3 className="text-xl font-extrabold">Campus Scholar Registry</h3>
                <p className="text-xs opacity-85 italic font-semibold">
                  Verify college USNs and inspect circulation activity across KSIT departments.
                </p>
              </div>
              <span className="px-3.5 py-1.5 bg-emerald-950/15 text-emerald-900 rounded-full text-xs font-bold border border-emerald-900/25 w-fit">
                {verifiedScholarsCount} Verified / {scholars.length} Registered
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
                      <div className="w-10 h-10 rounded-full bg-[#3E2723] text-[#C19A6B] flex items-center justify-center font-extrabold text-sm shrink-0">
                        {scholar.name[0]}
                      </div>
                      <div>
                        <div className="font-extrabold text-sm flex items-center space-x-1">
                          <span>{scholar.name}</span>
                          {scholar.verified && (
                            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] font-mono opacity-75">{scholar.studentId}</div>
                      </div>
                    </div>
                  </div>

                  <div className="text-xs space-y-1 opacity-90">
                    <div>{scholar.department}</div>
                    <div className="opacity-75">{scholar.email}</div>
                    <div className="font-bold text-[#3E2723] pt-1">
                      {scholar.booksShared} Shared • {scholar.booksBorrowed} Borrowed
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleVerifyScholar(scholar.id)}
                    className={`w-full py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center space-x-1.5 ${
                      scholar.verified
                        ? 'bg-white text-emerald-900 border-emerald-900/30 hover:bg-red-950/10 hover:text-red-900'
                        : 'bg-[#3E2723] text-[#F5F2EC] border-[#3E2723]'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{scholar.verified ? 'Verified Scholar ✓' : 'Verify Campus ID'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Register Scholar Manually */}
          <form
            onSubmit={handleCreateScholar}
            className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-6 shadow-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">Student Name</label>
              <input
                type="text"
                required
                placeholder="Ananya Rao (CS '27)"
                value={newScholarName}
                onChange={(e) => setNewScholarName(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">College Email</label>
              <input
                type="email"
                required
                placeholder="ananya@campus.edu"
                value={newScholarEmail}
                onChange={(e) => setNewScholarEmail(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">USN / Student ID</label>
              <input
                type="text"
                required
                placeholder="1KS23CS021"
                value={newScholarUsn}
                onChange={(e) => setNewScholarUsn(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase mb-1">Department</label>
              <input
                type="text"
                value={newScholarDept}
                onChange={(e) => setNewScholarDept(e.target.value)}
                className="w-full bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-semibold"
              />
            </div>
            <button
              type="submit"
              className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-[#C19A6B]" />
              <span>Add Scholar</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 6: LIVE METRICS */}
      {adminTab === 'analytics' && (
        <div className="bg-white border-2 border-[#8C6D53]/40 rounded-3xl p-8 space-y-6 shadow-xl">
          <div>
            <h3 className="text-xl font-extrabold">Live Circulation & Sustainability Metrics</h3>
            <p className="text-xs opacity-80 italic">
              Calculated directly from verified campus volumes and completed peer handovers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FAF6ED] p-6 rounded-2xl text-center space-y-1 border border-[#8C6D53]/40">
              <span className="text-3xl font-extrabold text-emerald-900">{paperSavedKg} kg</span>
              <p className="text-xs opacity-80 italic font-semibold">Paper Waste Prevented</p>
            </div>
            <div className="bg-[#FAF6ED] p-6 rounded-2xl text-center space-y-1 border border-[#8C6D53]/40">
              <span className="text-3xl font-extrabold text-[#3E2723]">₹{moneySavedInr}</span>
              <p className="text-xs opacity-80 italic font-semibold">Saved by Campus Scholars</p>
            </div>
            <div className="bg-[#FAF6ED] p-6 rounded-2xl text-center space-y-1 border border-[#8C6D53]/40">
              <span className="text-3xl font-extrabold">
                {books.length > 0
                  ? Math.round((books.filter((b) => b.status === 'Approved').length / books.length) * 100)
                  : 100}
                %
              </span>
              <p className="text-xs opacity-80 italic font-semibold">Catalogue Verification Rate</p>
            </div>
          </div>

          <div className="bg-[#FAF6ED] p-6 rounded-2xl border border-[#8C6D53]/35 space-y-3">
            <h4 className="text-sm font-extrabold uppercase tracking-wider">
              Volumes by Campus Genre
            </h4>
            <div className="space-y-2.5">
              {Object.entries(genreCounts).map(([genreName, count]) => {
                const pct = Math.round((count / Math.max(1, books.length)) * 100);
                return (
                  <div key={genreName} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{genreName}</span>
                      <span>
                        {count} volumes ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#8C6D53]/20 rounded-full overflow-hidden">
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
      )}
    </div>
  );
}
