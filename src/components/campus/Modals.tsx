import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { BookItem, ExchangeRequest, UserSession } from '@/types/campus';

const FALLBACK_COVER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420"><rect width="300" height="420" fill="#2C1810"/><rect x="18" y="18" width="264" height="384" rx="14" fill="none" stroke="#C19A6B" stroke-width="2" stroke-opacity="0.5"/><text x="150" y="205" font-family="Georgia,serif" font-size="22" font-weight="bold" fill="#F5F2EC" text-anchor="middle">ALMANAK</text><text x="150" y="232" font-family="sans-serif" font-size="11" fill="#C19A6B" text-anchor="middle">CAMPUS BOOK</text></svg>`
  );

export function BookDetailModal({
  book,
  currentUser,
  exchanges,
  onClose,
  onSubmitBorrowRequest,
}: {
  book: BookItem;
  currentUser: UserSession;
  exchanges: ExchangeRequest[];
  onClose: () => void;
  onSubmitBorrowRequest: (
    bookId: string,
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedOk, setSubmittedOk] = useState(false);

  const isOwnBook =
    (book.ownerAuthId && currentUser.authUserId && book.ownerAuthId === currentUser.authUserId) ||
    (book.studentEmail && book.studentEmail.toLowerCase() === currentUser.email.toLowerCase());

  const existingMyRequest = exchanges.find(
    (ex) =>
      ex.bookId === book.id &&
      ex.requesterEmail.toLowerCase() === currentUser.email.toLowerCase() &&
      ['Pending', 'Accepted', 'Active'].includes(ex.status)
  );

  const canBorrow =
    book.status === 'Approved' &&
    book.availability === 'Available' &&
    !isOwnBook &&
    !existingMyRequest &&
    !submittedOk;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);
    const res = await onSubmitBorrowRequest(book.id, note);
    setIsSubmitting(false);
    if (res.ok) {
      setSubmittedOk(true);
    } else {
      setSubmitError(res.error || 'Could not submit borrow request.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-sans">
      <div className="bg-[#FAF6ED] text-[#1E1410] rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border-2 border-[#8C6D53]/50 shadow-2xl">
        <div className="sticky top-0 bg-[#FAF6ED]/95 backdrop-blur-sm border-b border-[#8C6D53]/25 px-5 py-4 flex items-center justify-between gap-3 z-10">
          <div className="min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8C6D53]">
              Campus Book Details
            </span>
            <h3 className="text-lg sm:text-xl font-serif font-extrabold truncate">{book.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#EFE8DC] hover:bg-[#E5DBCA] text-[#2C1810] min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="w-36 sm:w-44 shrink-0 mx-auto sm:mx-0">
              <img
                src={book.processedImage || book.originalImage || FALLBACK_COVER}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                }}
                alt={book.title}
                className="w-full aspect-[3/4] object-cover rounded-2xl border-2 border-[#8C6D53]/40 shadow-md bg-[#2C1810]"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-3">
              <div>
                <h2 className="text-2xl font-serif font-extrabold text-[#1E1410] break-words">
                  {book.title}
                </h2>
                <p className="text-sm sm:text-base font-semibold text-[#4A3B31] mt-0.5">
                  by {book.author}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#3E2723] text-[#F5F2EC]">
                  {book.genre}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    book.availability === 'Available'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : 'bg-amber-100 text-amber-900 border-amber-300'
                  }`}
                >
                  {book.availability}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EFE8DC] text-[#2C1810] border border-[#8C6D53]/35">
                  Condition: {book.condition}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#EFE8DC] border border-[#8C6D53]/30 space-y-1.5 text-sm">
                <div className="flex items-center gap-2 font-semibold text-[#2C1810]">
                  <User className="w-4 h-4 text-[#8C6D53] shrink-0" />
                  <span>
                    Owner: {book.student}
                    {book.ownerDepartment ? ` • ${book.ownerDepartment}` : ''}
                  </span>
                </div>
                {book.pickupZone && (
                  <div className="flex items-center gap-2 text-[#4A3B31]">
                    <MapPin className="w-4 h-4 text-[#8C6D53] shrink-0" />
                    <span>Pickup Area: {book.pickupZone}</span>
                  </div>
                )}
              </div>

              {book.description && (
                <p className="text-sm text-[#31261E] leading-relaxed">{book.description}</p>
              )}

              {(book.isbn || book.publisher || book.pageCount) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4A3B31] pt-1">
                  {book.publisher && <span>Publisher: {book.publisher}</span>}
                  {book.publishedDate && <span>Published: {book.publishedDate}</span>}
                  {book.pageCount && <span>{book.pageCount} pages</span>}
                  {book.isbn && <span className="font-mono">ISBN: {book.isbn}</span>}
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-[#8C6D53]/25 pt-5">
            {isOwnBook ? (
              <div className="p-4 rounded-2xl bg-[#EFE8DC] border border-[#8C6D53]/35 text-sm font-semibold text-[#2C1810]">
                This book belongs to your shelf. Manage incoming requests for it in{' '}
                <span className="font-extrabold">My Requests</span> or edit it in{' '}
                <span className="font-extrabold">My Books</span>.
              </div>
            ) : existingMyRequest || submittedOk ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-1">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>
                    Borrow Request {existingMyRequest ? existingMyRequest.status : 'Pending'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-900">
                  Your request goes directly to {book.student} in first-come, first-served order.
                  Track updates and meetup details in <span className="font-bold">My Requests</span>.
                </p>
              </div>
            ) : book.availability !== 'Available' || book.status !== 'Approved' ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-sm font-semibold">
                This book is currently {book.availability.toLowerCase()} and not open for new borrow
                requests.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-base text-[#1E1410]">
                    Request to Borrow from Owner
                  </h4>
                  <span className="text-xs font-semibold text-[#4A3B31]">
                    First-come, first-served queue
                  </span>
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B31] mb-1.5">
                    Message to Owner (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={`Hi ${book.student.split(' ')[0]}, I'd love to borrow "${book.title}" for a couple of weeks.`}
                    className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#3E2723]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!canBorrow || isSubmitting}
                  className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-60 text-[#F5F2EC] font-bold py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2 transition-all min-h-[46px]"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#C19A6B]" />
                  ) : (
                    <Send className="w-4 h-4 text-[#C19A6B]" />
                  )}
                  <span>{isSubmitting ? 'Sending Request...' : 'Request to Borrow'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminOriginalModal({
  book,
  onClose,
  onDecision,
}: {
  book: BookItem;
  onClose: () => void;
  onDecision: (id: string, status: 'Approved' | 'Rejected', notes?: string) => void;
}) {
  const [notes, setNotes] = useState(book.adminNotes || '');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleAction = async (status: 'Approved' | 'Rejected') => {
    setIsProcessing(true);
    await onDecision(book.id, status, notes.trim() || undefined);
    setIsProcessing(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-sans">
      <div className="bg-[#FAF6ED] text-[#1E1410] rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto border-2 border-[#8C6D53]/50 shadow-2xl">
        <div className="sticky top-0 bg-[#FAF6ED]/95 backdrop-blur-sm border-b border-[#8C6D53]/25 px-5 py-4 flex items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#8C6D53] shrink-0" />
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8C6D53] block">
                Admin Listing Inspection
              </span>
              <h3 className="text-lg font-serif font-extrabold truncate">{book.title}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#EFE8DC] hover:bg-[#E5DBCA] text-[#2C1810] min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Close inspection"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="w-40 shrink-0 mx-auto sm:mx-0">
              <img
                src={book.originalImage || book.processedImage || FALLBACK_COVER}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_COVER;
                }}
                alt={book.title}
                className="w-full aspect-[3/4] object-cover rounded-2xl border-2 border-[#8C6D53]/40 shadow-md bg-[#2C1810]"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-2.5 text-sm">
              <h4 className="text-xl font-serif font-extrabold">{book.title}</h4>
              <p className="font-semibold text-[#4A3B31]">by {book.author}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs sm:text-sm">
                <div className="p-2.5 rounded-xl bg-[#EFE8DC] border border-[#8C6D53]/25">
                  <span className="text-[11px] uppercase font-bold text-[#8C6D53] block">
                    Uploaded By
                  </span>
                  <span className="font-bold">{book.student}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#EFE8DC] border border-[#8C6D53]/25">
                  <span className="text-[11px] uppercase font-bold text-[#8C6D53] block">
                    Department & Date
                  </span>
                  <span className="font-bold">
                    {book.ownerDepartment || 'Campus Student'} • {book.uploadDate}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#EFE8DC] border border-[#8C6D53]/25">
                  <span className="text-[11px] uppercase font-bold text-[#8C6D53] block">
                    Genre & Condition
                  </span>
                  <span className="font-bold">
                    {book.genre} • {book.condition}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#EFE8DC] border border-[#8C6D53]/25">
                  <span className="text-[11px] uppercase font-bold text-[#8C6D53] block">
                    Pickup Area
                  </span>
                  <span className="font-bold">{book.pickupZone || 'Not specified'}</span>
                </div>
              </div>

              {book.description && (
                <div className="p-3 rounded-xl bg-white border border-[#8C6D53]/25 text-xs sm:text-sm leading-relaxed">
                  {book.description}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3 border-t border-[#8C6D53]/25 pt-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4A3B31] mb-1.5">
                Admin Review Note (Optional — visible if rejected)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Cover image verified / Please upload a clearer cover photo"
                className="w-full bg-white border-2 border-[#8C6D53]/35 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#3E2723]"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleAction('Approved')}
                className="flex-1 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 min-h-[46px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve Listing</span>
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => handleAction('Rejected')}
                className="flex-1 bg-red-900 hover:bg-red-950 disabled:opacity-60 text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 min-h-[46px]"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject Listing</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
