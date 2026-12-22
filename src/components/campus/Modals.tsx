import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  Lock,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  Heart,
  X,
} from 'lucide-react';
import { CAMPUS_PICKUP_ZONES } from '@/data/campusSeed';
import { BookItem, ExchangeRequest, UserSession } from '@/types/campus';

const MODAL_COVER_FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="533" viewBox="0 0 400 533"><rect width="400" height="533" fill="#EFE8DC"/><rect x="24" y="24" width="352" height="485" rx="18" fill="#FAF6ED" stroke="#8C6D53" stroke-width="3"/><text x="200" y="245" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="bold" fill="#2C1810">ALMANAK</text><text x="200" y="280" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#4A3B31">Cover Unavailable</text></svg>'
  );

interface BookDetailModalProps {
  book: BookItem;
  books: BookItem[];
  currentUser: UserSession;
  exchanges: ExchangeRequest[];
  wishlist: string[];
  toggleWishlist: (id: string, e?: React.MouseEvent) => void;
  onClose: () => void;
  onSelectBook: (b: BookItem) => void;
  onSubmitRequest: (payload: {
    book: BookItem;
    pickupZone: string;
    preferredSlot: string;
    exchangeType: 'Borrow' | 'Book Swap';
    offeredBookTitle?: string;
    note: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function BookDetailModal({
  book,
  books,
  currentUser,
  exchanges,
  wishlist,
  toggleWishlist,
  onClose,
  onSelectBook,
  onSubmitRequest,
}: BookDetailModalProps) {
  const isWishlisted = wishlist.includes(book.id);
  const isOwner =
    (book.studentEmail && book.studentEmail.toLowerCase() === currentUser.email.toLowerCase()) ||
    book.student === currentUser.name;
  const activeRequest = exchanges.find(
    (ex) =>
      ex.bookId === book.id &&
      ex.requesterEmail.toLowerCase() === currentUser.email.toLowerCase() &&
      ex.status !== 'Declined' &&
      ex.status !== 'Returned' &&
      !ex.returnedAt
  );
  const latestRejectedRequest = !activeRequest
    ? exchanges.find(
        (ex) =>
          ex.bookId === book.id &&
          ex.requesterEmail.toLowerCase() === currentUser.email.toLowerCase() &&
          ex.status === 'Declined'
      )
    : undefined;

  const [showRequestForm, setShowRequestForm] = useState(false);
  const [pickupZone, setPickupZone] = useState(
    book.pickupZone || CAMPUS_PICKUP_ZONES[0]
  );
  const [preferredSlot, setPreferredSlot] = useState('Today • 1:15 PM (Lunch Break)');
  const [exchangeType, setExchangeType] = useState<'Borrow' | 'Book Swap'>('Borrow');
  const [offeredBookTitle, setOfferedBookTitle] = useState('');
  const [note, setNote] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const borrowAllowed =
    book.borrowAvailable ??
    (book.lendingMode !== 'Exchange Only' && book.lendingMode !== 'Permanent Swap');
  const exchangeAllowed =
    book.exchangeAvailable ?? book.lendingMode !== 'Borrow Only';

  const studentBooks = books.filter(
    (b) => b.status === 'Approved' && b.student === book.student && b.id !== book.id
  );

  const openRequestAs = (type: 'Borrow' | 'Book Swap') => {
    setExchangeType(type);
    setRequestError(null);
    setShowRequestForm(true);
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingRequest(true);
    setRequestError(null);
    const result = await onSubmitRequest({
      book,
      pickupZone,
      preferredSlot,
      exchangeType,
      offeredBookTitle:
        exchangeType === 'Book Swap' ? offeredBookTitle.trim() || undefined : undefined,
      note:
        note.trim() ||
        (exchangeType === 'Book Swap'
          ? `Hi! I'd like to propose a book exchange for "${book.title}"${
              offeredBookTitle.trim() ? ` (offering "${offeredBookTitle.trim()}")` : ''
            }.`
          : `Hi! I'd like to borrow "${book.title}" and coordinate return with you.`),
    });
    setIsSubmittingRequest(false);

    if (!result.ok) {
      setRequestError(
        result.error || 'Unable to save request in Supabase. Please check your connection and account status.'
      );
      return;
    }

    setNote('');
    setOfferedBookTitle('');
    setShowRequestForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4 overflow-y-auto font-sans">
      <div className="bg-white border-2 border-[#8C6D53]/60 rounded-3xl sm:rounded-[2.5rem] max-w-3xl w-full p-4 sm:p-7 md:p-10 space-y-5 sm:space-y-6 shadow-2xl relative my-2 sm:my-8 text-[#1E1410] max-h-[92dvh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-6 sm:right-6 p-2.5 rounded-full bg-[#3E2723]/10 hover:bg-[#3E2723]/20 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label="Close book details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col md:flex-row gap-5 sm:gap-8">
          <div className="w-40 sm:w-52 md:w-64 mx-auto md:mx-0 aspect-[3/4] bg-[#2C221E]/10 rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-[#8C6D53]/40 shadow-lg flex items-center justify-center shrink-0">
            <img
              src={book.processedImage}
              alt={book.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = MODAL_COVER_FALLBACK;
                }
              }}
            />
          </div>

          <div className="space-y-4 sm:space-y-5 flex-1 min-w-0">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-10 sm:pr-8">
                <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#3E2723] break-words">
                  {book.genre} {book.semesterTag ? `• ${book.semesterTag}` : ''}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs sm:text-sm font-bold border ${
                    book.availability === 'Available'
                      ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                      : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                  }`}
                >
                  {book.availability}
                </span>
              </div>
              <h2 className="text-[clamp(1.35rem,4.5vw,1.875rem)] font-serif font-extrabold break-words pr-6 md:pr-0">
                {book.title}
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#4A3B31] break-words">
                by {book.author}
              </p>
            </div>

            <div className="space-y-2.5 bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-2xl p-3.5 sm:p-4 text-xs sm:text-sm shadow-inner font-medium">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[#4A3B31]">Book Owner:</span>
                <span className="font-bold text-right break-words">{book.student}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[#4A3B31]">Physical Condition:</span>
                <span className="font-bold text-right break-words">{book.condition}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <span className="text-[#4A3B31]">Campus Meetup Spot:</span>
                <span className="font-bold text-right flex items-center space-x-1 break-words max-w-full">
                  <MapPin className="w-4 h-4 text-[#8C6D53] shrink-0" />
                  <span className="break-words">{book.pickupZone || CAMPUS_PICKUP_ZONES[0]}</span>
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#4A3B31]">Sharing Options:</span>
                <span className="font-bold text-right">
                  {borrowAllowed && exchangeAllowed
                    ? 'Borrow or Exchange'
                    : borrowAllowed
                    ? 'Borrow Only'
                    : 'Exchange Only'}
                </span>
              </div>
              {(book.isbn13 || book.isbn10 || book.isbn) && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#4A3B31]">ISBN:</span>
                  <span className="font-mono font-bold text-right">
                    {book.isbn13 || book.isbn10 || book.isbn}
                  </span>
                </div>
              )}
              {book.publisher && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#4A3B31]">Publisher:</span>
                  <span className="font-bold text-right">{book.publisher}</span>
                </div>
              )}
              {book.publishedDate && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#4A3B31]">Published:</span>
                  <span className="font-bold text-right">{book.publishedDate}</span>
                </div>
              )}
              {(book.pageCount || book.language) && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#4A3B31]">Edition Details:</span>
                  <span className="font-bold text-right">
                    {[
                      book.pageCount ? `${book.pageCount} pages` : null,
                      book.language || null,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </span>
                </div>
              )}
              {book.status === 'Approved' && (
                <div className="pt-2 border-t border-[#8C6D53]/20 flex items-center justify-between gap-2 text-emerald-900 font-semibold">
                  <span className="flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verified Student Listing • Admin Supervised</span>
                  </span>
                  {book.source && (
                    <span className="text-xs text-[#4A3B31] font-semibold">
                      Data: {book.source}
                    </span>
                  )}
                </div>
              )}
            </div>

            {book.subjects && book.subjects.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {book.subjects.slice(0, 5).map((subj) => (
                  <span
                    key={subj}
                    className="px-2.5 py-1 rounded-full bg-[#EFE8DC] border border-[#8C6D53]/30 text-xs font-semibold text-[#2C1810]"
                  >
                    {subj}
                  </span>
                ))}
              </div>
            )}

            {book.description && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#3E2723]">
                  About This Book
                </h4>
                <p className="text-sm leading-relaxed bg-[#FAF6ED] border border-[#8C6D53]/40 p-4 rounded-2xl font-medium">
                  {book.description}
                </p>
              </div>
            )}

            {/* Action Area */}
            {!showRequestForm ? (
              <div className="space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  {isOwner ? (
                    <div className="flex-1 bg-[#EFE8DC] text-[#2C1810] font-bold py-3.5 px-4 rounded-2xl text-sm text-center border border-[#8C6D53]/40">
                      This is your listed book ({book.status})
                    </div>
                  ) : activeRequest ? (
                    <div
                      className={`flex-1 font-bold py-3.5 px-4 rounded-2xl text-sm text-center border ${
                        activeRequest.status === 'Approved for Pickup' ||
                        activeRequest.status === 'Completed'
                          ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                          : 'bg-amber-950/15 text-amber-950 border-amber-900/30'
                      }`}
                    >
                      Request Status:{' '}
                      {activeRequest.status === 'Approved for Pickup'
                        ? 'Approved'
                        : activeRequest.status}
                      {activeRequest.pickupPin
                        ? ` • Handover PIN #${activeRequest.pickupPin}`
                        : ''}
                    </div>
                  ) : book.availability !== 'Available' ? (
                    <button
                      disabled
                      className="flex-1 bg-gray-200 text-gray-500 font-bold py-3.5 rounded-2xl text-sm uppercase tracking-wider cursor-not-allowed"
                    >
                      Currently {book.availability}
                    </button>
                  ) : (
                    <>
                      {borrowAllowed && (
                        <button
                          onClick={() => openRequestAs('Borrow')}
                          className="w-full sm:flex-1 bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] font-bold py-3.5 px-4 rounded-2xl shadow-lg text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center space-x-2 border border-[#8C6D53]/50 transition-all min-h-[44px]"
                        >
                          <BookOpen className="w-4 h-4 text-[#C19A6B] shrink-0" />
                          <span>Request to Borrow</span>
                        </button>
                      )}
                      {exchangeAllowed && (
                        <button
                          onClick={() => openRequestAs('Book Swap')}
                          className="w-full sm:flex-1 bg-[#EFE8DC] hover:bg-[#E4D9C7] text-[#2C1810] font-bold py-3.5 px-4 rounded-2xl shadow-sm text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center space-x-2 border-2 border-[#8C6D53]/50 transition-all min-h-[44px]"
                        >
                          <ArrowLeftRight className="w-4 h-4 text-[#3E2723] shrink-0" />
                          <span>Propose Exchange</span>
                        </button>
                      )}
                    </>
                  )}

                  <button
                    onClick={(e) => toggleWishlist(book.id, e)}
                    className={`p-3.5 rounded-2xl border-2 border-[#8C6D53]/50 transition-all ${
                      isWishlisted ? 'bg-[#3E2723] text-[#C19A6B]' : 'bg-[#FAF6ED]'
                    }`}
                    title={isWishlisted ? 'Remove from Saved Books' : 'Save for Later'}
                  >
                    <Heart
                      className={`w-5 h-5 ${isWishlisted ? 'fill-[#C19A6B] text-[#C19A6B]' : ''}`}
                    />
                  </button>
                </div>
                {latestRejectedRequest && !activeRequest && (
                  <p className="text-xs text-red-900 font-semibold bg-red-950/10 border border-red-900/25 rounded-xl px-3 py-2">
                    Your earlier request ({latestRejectedRequest.id}) was rejected. You may submit a new request if the book is available.
                  </p>
                )}
                {!isOwner && !activeRequest && book.availability === 'Available' && (
                  <p className="text-xs text-[#4A3B31] font-medium">
                    Submit a borrowing or exchange request to send it directly to the Admin Portal and the book owner. Track status updates in <strong>My Books &amp; Requests</strong>.
                  </p>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleRequestSubmit}
                className="bg-[#FAF6ED] border-2 border-[#8C6D53]/50 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold uppercase tracking-wider text-[#2C1810]">
                    {exchangeType === 'Borrow'
                      ? 'Submit Borrowing Request'
                      : 'Propose Peer Book Exchange'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowRequestForm(false)}
                    className="text-sm underline font-semibold text-[#3E2723]"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#2C1810] mb-1">
                      Request Type
                    </label>
                    <select
                      value={exchangeType}
                      onChange={(e) => setExchangeType(e.target.value as 'Borrow' | 'Book Swap')}
                      className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-bold"
                    >
                      {borrowAllowed && <option value="Borrow">Borrow from Owner</option>}
                      {exchangeAllowed && <option value="Book Swap">Book-for-Book Exchange</option>}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#2C1810] mb-1">
                      Preferred Meetup Time
                    </label>
                    <select
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-bold"
                    >
                      <option>Today • 1:15 PM (Lunch Break)</option>
                      <option>Today • 4:30 PM (After Classes)</option>
                      <option>Tomorrow • 10:45 AM (Tea Break)</option>
                      <option>Flexible — Coordinate with Owner</option>
                    </select>
                  </div>
                </div>

                {exchangeType === 'Book Swap' && (
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#2C1810] mb-1">
                      Book You Are Offering in Exchange
                    </label>
                    <input
                      type="text"
                      value={offeredBookTitle}
                      onChange={(e) => setOfferedBookTitle(e.target.value)}
                      placeholder="E.g., Clean Code or Norwegian Wood (or let owner pick from your shelf)"
                      className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-medium"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase text-[#2C1810] mb-1">
                    Campus Meetup Spot
                  </label>
                  <select
                    value={pickupZone}
                    onChange={(e) => setPickupZone(e.target.value)}
                    className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3 py-2.5 text-sm font-bold"
                  >
                    {CAMPUS_PICKUP_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#2C1810] mb-1">
                    Message to Book Owner &amp; Admin
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                      exchangeType === 'Borrow'
                        ? 'E.g., Need this for 2 weeks before internals; will return in same condition.'
                        : 'E.g., Happy to swap permanently or for this semester!'
                    }
                    className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3.5 py-2.5 text-sm font-medium"
                  />
                </div>

                {requestError && (
                  <div className="p-3 rounded-xl bg-red-950/15 border border-red-900/30 text-xs sm:text-sm font-bold text-red-900">
                    {requestError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingRequest}
                  className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] disabled:opacity-60 text-[#F5F2EC] py-3 rounded-xl text-sm font-bold uppercase tracking-wider flex items-center justify-center space-x-2 min-h-[44px]"
                >
                  <Send className="w-4 h-4 text-[#C19A6B]" />
                  <span>
                    {isSubmittingRequest
                      ? 'Saving Request...'
                      : exchangeType === 'Borrow'
                      ? 'Send Borrowing Request'
                      : 'Send Exchange Proposal'}
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>

        {studentBooks.length > 0 && (
          <div className="pt-5 border-t border-[#8C6D53]/40 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#3E2723]">
              More books shared by {book.student.split(' ')[0]}
            </h4>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 gap-3">
              {studentBooks.slice(0, 6).map((b) => (
                <div
                  key={b.id}
                  onClick={() => onSelectBook(b)}
                  className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-2xl p-3 flex items-center space-x-3 cursor-pointer hover:border-[#3E2723] transition-all min-w-0"
                >
                  <img
                    src={b.processedImage}
                    alt={b.title}
                    className="w-10 h-14 object-cover rounded-lg border border-[#8C6D53]/30 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold truncate">{b.title}</div>
                    <div className="text-xs text-[#4A3B31] font-semibold truncate">{b.genre}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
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
  onDecision: (id: string, status: 'Approved' | 'Rejected', notes: string) => void;
}) {
  const [auditNote, setAuditNote] = useState(
    book.adminNotes || 'Listing details and cover photo verified for campus exchange.'
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-2 sm:p-4 font-sans text-[#1E1410]">
      <div className="bg-white border-2 border-[#8C6D53]/60 rounded-3xl sm:rounded-[2.5rem] max-w-4xl w-full p-4 sm:p-7 md:p-10 space-y-5 sm:space-y-6 shadow-2xl relative max-h-[92dvh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-6 sm:right-6 p-2.5 rounded-full bg-[#3E2723]/10 hover:bg-[#3E2723]/20 transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label="Close review modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1.5 pr-12">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#3E2723]">
            Admin Listing Review &amp; Quality Check
          </span>
          <h2 className="text-[clamp(1.35rem,4.5vw,1.875rem)] font-serif font-extrabold break-words">
            {book.title}
          </h2>
          <p className="text-xs sm:text-sm text-[#4A3B31] font-medium break-words">
            Listed by {book.student} • Meetup Spot: {book.pickupZone || CAMPUS_PICKUP_ZONES[0]}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-2.5 bg-[#FAF6ED] p-4 rounded-3xl border border-[#8C6D53]/40 shadow-inner">
            <div className="flex items-center space-x-2 text-sm font-bold text-[#2C1810]">
              <Lock className="w-4 h-4" />
              <span>Submitted Book Cover (Admin Review)</span>
            </div>
            <div className="w-full aspect-[4/3] bg-gray-900 rounded-2xl overflow-hidden border border-[#8C6D53]/40">
              <img
                src={book.originalImage}
                alt="Submitted Cover"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-sm text-[#4A3B31] font-medium">
              Owner-reported condition: {book.condition}.
            </p>
          </div>

          <div className="space-y-2.5 bg-[#FAF6ED] p-4 rounded-3xl border border-[#8C6D53]/40 shadow-inner">
            <div className="flex items-center space-x-2 text-sm font-bold text-emerald-800">
              <Sparkles className="w-4 h-4" />
              <span>Student-Facing Listing Preview</span>
            </div>
            <div className="w-full aspect-[4/3] bg-gray-900 rounded-2xl overflow-hidden border border-[#8C6D53]/40 flex items-center justify-center">
              <img
                src={book.processedImage}
                alt="Listing Preview"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-sm text-[#4A3B31] font-medium">
              Appears in campus discovery once approved by an admin.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[#2C1810]">
            Admin Review Note (Visible to Book Owner)
          </label>
          <input
            type="text"
            value={auditNote}
            onChange={(e) => setAuditNote(e.target.value)}
            placeholder="Add verification note or reason for removal/rejection..."
            className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#3E2723]"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-4 border-t border-[#8C6D53]/40">
          <button
            onClick={() => onDecision(book.id, 'Rejected', auditNote)}
            className="w-full sm:w-auto px-5 py-3 rounded-2xl border-2 border-red-900/40 text-red-900 font-bold text-sm hover:bg-red-950/15 min-h-[44px]"
          >
            Reject Listing
          </button>
          <button
            onClick={() => onDecision(book.id, 'Approved', auditNote)}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm uppercase tracking-wider shadow-lg flex items-center justify-center space-x-2 min-h-[44px]"
          >
            <Check className="w-4 h-4" />
            <span>Approve Listing</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ConciergeMessage {
  role: 'assistant' | 'user';
  text: string;
  matchedBooks?: BookItem[];
}

export function BookConciergeModal({
  books,
  onSelectBook,
  onClose,
}: {
  books: BookItem[];
  onSelectBook: (b: BookItem) => void;
  onClose: () => void;
}) {
  const approvedBooks = books.filter((b) => b.status === 'Approved');
  const [messages, setMessages] = useState<ConciergeMessage[]>([
    {
      role: 'assistant',
      text: `Hi! I search books currently shared by students on ALMANAK (${approvedBooks.length} listed books). Ask me for a textbook, semester subject, manga, mystery thriller, or ISBN!`,
    },
  ]);
  const [inputVal, setInputVal] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    const query = inputVal.trim();
    const q = query.toLowerCase();
    setInputVal('');

    const matches = approvedBooks.filter((b) => {
      const hay = `${b.title} ${b.author} ${b.genre} ${b.description} ${b.isbn || ''} ${b.semesterTag || ''} ${b.pickupZone || ''}`.toLowerCase();
      const tokens = q.split(/\s+/).filter((t) => t.length > 2);
      return tokens.some((tok) => hay.includes(tok));
    });

    let replyText = '';
    if (matches.length > 0) {
      replyText = `Found ${matches.length} student-listed book${matches.length > 1 ? 's' : ''} matching your query. Click any card below to view details, borrow, or propose an exchange:`;
    } else if (q.includes('available') || q.includes('recommend') || q.includes('pick')) {
      const available = approvedBooks.filter((b) => b.availability === 'Available').slice(0, 4);
      setMessages((prev) => [
        ...prev,
        { role: 'user', text: query },
        {
          role: 'assistant',
          text: 'Here are books shared by students that are available to borrow or exchange right now:',
          matchedBooks: available,
        },
      ]);
      return;
    } else {
      replyText =
        'No student has listed a matching copy yet. Open Browse & Requests → Wanted Book Requests to ask your campus community if someone owns a copy!';
    }

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: query },
      { role: 'assistant', text: replyText, matchedBooks: matches.slice(0, 4) },
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-2 sm:p-4 font-sans">
      <div className="bg-white border-2 border-[#8C6D53]/60 rounded-3xl sm:rounded-[2.5rem] max-w-2xl w-full p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-5 shadow-2xl relative text-[#1E1410] flex flex-col h-[88dvh] sm:h-[580px]">
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 sm:top-6 sm:right-6 p-2 rounded-full bg-[#3E2723]/10 hover:bg-[#3E2723]/20 min-w-[40px] min-h-[40px] flex items-center justify-center"
          aria-label="Close book finder"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 pb-3 sm:pb-4 border-b border-[#8C6D53]/30 pr-12">
          <div className="w-10 h-10 rounded-2xl bg-[#3E2723] text-[#C19A6B] flex items-center justify-center shadow-md shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg sm:text-2xl font-serif font-extrabold truncate">Campus Book Finder</h3>
            <p className="text-xs sm:text-sm text-[#4A3B31] font-medium truncate">
              Search books shared by students across campus meetup spots
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} space-y-2`}
            >
              <div
                className={`max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed font-medium ${
                  m.role === 'user'
                    ? 'bg-[#3E2723] text-[#F5F2EC] rounded-br-none shadow-md font-semibold'
                    : 'bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-bl-none shadow-sm text-[#1E1410]'
                }`}
              >
                {m.text}
              </div>

              {m.matchedBooks && m.matchedBooks.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-[90%]">
                  {m.matchedBooks.map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        onClose();
                        onSelectBook(b);
                      }}
                      className="text-left bg-[#FAF6ED] hover:bg-[#EFE8DC] border border-[#8C6D53]/40 rounded-2xl p-2.5 flex items-center space-x-3 transition-colors"
                    >
                      <img
                        src={b.processedImage}
                        alt=""
                        className="w-10 h-12 object-cover rounded-lg shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">{b.title}</div>
                        <div className="text-xs text-[#4A3B31] truncate">
                          {b.genre} • {b.availability}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {['Algorithms', 'Manga', 'Mystery', 'Recommend available'].map((chip) => (
            <button
              key={chip}
              onClick={() => setInputVal(chip)}
              className="px-3.5 py-1.5 rounded-full bg-[#EFE8DC] hover:bg-[#E4D9C7] text-xs font-bold border border-[#8C6D53]/30"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center space-x-2 pt-2 border-t border-[#8C6D53]/30"
        >
          <input
            type="text"
            placeholder="Search by title, subject, genre, or author..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            className="flex-1 min-w-0 bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-2xl px-3.5 sm:px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
          />
          <button
            type="submit"
            className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-4 sm:px-5 py-3 rounded-2xl text-sm font-bold uppercase tracking-wider shadow-md shrink-0 min-h-[44px]"
          >
            Find
          </button>
        </form>
      </div>
    </div>
  );
}
