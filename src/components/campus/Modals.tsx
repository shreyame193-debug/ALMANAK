import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Heart,
  Lock,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { CAMPUS_PICKUP_ZONES } from '@/data/campusSeed';
import { BookItem, ExchangeRequest, UserSession } from '@/types/campus';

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
    note: string;
  }) => void;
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
    book.studentEmail === currentUser.email || book.student === currentUser.name;
  const existingRequest = exchanges.find(
    (ex) =>
      ex.bookId === book.id &&
      ex.requesterEmail === currentUser.email &&
      ex.status !== 'Declined'
  );

  const [showRequestForm, setShowRequestForm] = useState(false);
  const [pickupZone, setPickupZone] = useState(
    book.pickupZone || CAMPUS_PICKUP_ZONES[0]
  );
  const [preferredSlot, setPreferredSlot] = useState('Today • 1:15 PM (Lunch Break)');
  const [exchangeType, setExchangeType] = useState<'Borrow' | 'Book Swap'>('Borrow');
  const [note, setNote] = useState('');

  const studentBooks = books.filter(
    (b) => b.status === 'Approved' && b.student === book.student && b.id !== book.id
  );

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitRequest({
      book,
      pickupZone,
      preferredSlot,
      exchangeType,
      note:
        note.trim() ||
        `Hi! I'd love to ${exchangeType === 'Book Swap' ? 'swap for' : 'borrow'} "${book.title}".`,
    });
    setShowRequestForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto font-serif">
      <div className="bg-white border-2 border-[#8C6D53]/60 rounded-[2.5rem] max-w-3xl w-full p-7 md:p-10 space-y-6 shadow-2xl relative my-8 text-[#221814] max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2.5 rounded-full bg-[#3E2723]/10 hover:bg-[#3E2723]/20 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-64 aspect-[3/4] bg-[#2C221E]/10 rounded-3xl overflow-hidden border-2 border-[#8C6D53]/40 shadow-lg flex items-center justify-center shrink-0">
            <img
              src={book.processedImage}
              alt={book.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-5 flex-1">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E2723]">
                  {book.genre} {book.semesterTag ? `• ${book.semesterTag}` : ''}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    book.availability === 'Available'
                      ? 'bg-emerald-950/15 text-emerald-900 border-emerald-900/30'
                      : 'bg-amber-950/15 text-amber-900 border-amber-900/30'
                  }`}
                >
                  {book.availability}
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold">{book.title}</h2>
              <p className="text-sm font-semibold italic opacity-85">by {book.author}</p>
            </div>

            <div className="space-y-2.5 bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-2xl p-4 text-xs shadow-inner font-semibold">
              <div className="flex justify-between gap-2">
                <span className="opacity-75">Physical Condition:</span>
                <span className="font-extrabold text-right">{book.condition}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-75">Shared By:</span>
                <span className="font-extrabold">{book.student}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-75">Pickup Zone:</span>
                <span className="font-extrabold text-right flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-[#8C6D53]" />
                  <span>{book.pickupZone || CAMPUS_PICKUP_ZONES[0]}</span>
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="opacity-75">Sharing Mode:</span>
                <span className="font-extrabold">{book.lendingMode || 'Semester Loan'}</span>
              </div>
              {book.status === 'Approved' && (
                <div className="pt-1.5 border-t border-[#8C6D53]/20 flex items-center space-x-1.5 text-emerald-900">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Condition audited by Campus Librarian</span>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider opacity-85">
                Scholar's Note
              </h4>
              <p className="text-xs leading-relaxed bg-[#FAF6ED] border border-[#8C6D53]/40 p-3.5 rounded-2xl italic font-medium">
                "{book.description}"
              </p>
            </div>

            {/* Action Area */}
            {!showRequestForm ? (
              <div className="flex items-center space-x-3 pt-1">
                {isOwner ? (
                  <div className="flex-1 bg-[#EFE8DC] text-[#3E2723] font-bold py-3.5 px-4 rounded-2xl text-xs text-center border border-[#8C6D53]/40">
                    You listed this volume ({book.status})
                  </div>
                ) : existingRequest ? (
                  <div className="flex-1 bg-emerald-950/15 text-emerald-900 font-bold py-3.5 px-4 rounded-2xl text-xs text-center border border-emerald-900/30">
                    Request Status: {existingRequest.status}
                    {existingRequest.pickupPin ? ` • PIN #${existingRequest.pickupPin}` : ''}
                  </div>
                ) : book.availability !== 'Available' ? (
                  <button
                    disabled
                    className="flex-1 bg-gray-200 text-gray-500 font-bold py-3.5 rounded-2xl text-xs uppercase tracking-wider cursor-not-allowed"
                  >
                    Currently {book.availability}
                  </button>
                ) : (
                  <button
                    onClick={() => setShowRequestForm(true)}
                    className="flex-1 bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] font-bold py-3.5 rounded-2xl shadow-xl text-xs uppercase tracking-wider flex items-center justify-center space-x-2 border border-[#8C6D53]/50 transition-all"
                  >
                    <BookOpen className="w-4 h-4 text-[#C19A6B]" />
                    <span>Request Book / Swap</span>
                  </button>
                )}

                <button
                  onClick={(e) => toggleWishlist(book.id, e)}
                  className={`p-3.5 rounded-2xl border-2 border-[#8C6D53]/50 transition-all ${
                    isWishlisted ? 'bg-[#3E2723] text-[#C19A6B]' : 'bg-[#FAF6ED]'
                  }`}
                  title={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
                >
                  <Heart
                    className={`w-5 h-5 ${isWishlisted ? 'fill-[#C19A6B] text-[#C19A6B]' : ''}`}
                  />
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleRequestSubmit}
                className="bg-[#FAF6ED] border-2 border-[#8C6D53]/50 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#3E2723]">
                    Schedule Campus Handover
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowRequestForm(false)}
                    className="text-xs underline opacity-75"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase mb-1">
                      Exchange Type
                    </label>
                    <select
                      value={exchangeType}
                      onChange={(e) => setExchangeType(e.target.value as 'Borrow' | 'Book Swap')}
                      className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      <option value="Borrow">Semester / Short Borrow</option>
                      <option value="Book Swap">Peer Book Swap</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase mb-1">
                      Preferred Time Slot
                    </label>
                    <select
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      <option>Today • 1:15 PM (Lunch Break)</option>
                      <option>Today • 4:30 PM (After Classes)</option>
                      <option>Tomorrow • 10:45 AM (Tea Break)</option>
                      <option>Library Locker Drop-off</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase mb-1">
                    Campus Handover Zone
                  </label>
                  <select
                    value={pickupZone}
                    onChange={(e) => setPickupZone(e.target.value)}
                    className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    {CAMPUS_PICKUP_ZONES.map((z) => (
                      <option key={z} value={z}>
                        {z}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase mb-1">
                    Message to Owner / Librarian
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="E.g., Need for 4th sem internals, can return after exams..."
                    className="w-full bg-white border border-[#8C6D53]/40 rounded-xl px-3 py-2 text-xs font-semibold"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-[#C19A6B]" />
                  <span>Confirm Borrow Request</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {studentBooks.length > 0 && (
          <div className="pt-5 border-t border-[#8C6D53]/40 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider opacity-85">
              More volumes shared by {book.student.split(' ')[0]}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {studentBooks.map((b) => (
                <div
                  key={b.id}
                  onClick={() => onSelectBook(b)}
                  className="bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-2xl p-3 flex items-center space-x-3 cursor-pointer hover:border-[#3E2723] transition-all"
                >
                  <img
                    src={b.processedImage}
                    alt=""
                    className="w-10 h-14 object-cover rounded-lg border border-[#8C6D53]/30"
                  />
                  <div className="overflow-hidden">
                    <div className="text-xs font-extrabold truncate">{b.title}</div>
                    <div className="text-[10px] text-[#3E2723] italic font-bold">{b.genre}</div>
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
    book.adminNotes || 'Physical condition matches raw photo; cover framing verified.'
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 font-serif text-[#221814]">
      <div className="bg-white border-2 border-[#8C6D53]/60 rounded-[2.5rem] max-w-4xl w-full p-7 md:p-10 space-y-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2.5 rounded-full bg-[#3E2723]/10 hover:bg-[#3E2723]/20 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1 pr-10">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#3E2723]">
            Librarian Security & Condition Audit
          </span>
          <h2 className="text-2xl font-extrabold">{book.title}</h2>
          <p className="text-xs opacity-90 italic font-semibold">
            Submitted by {book.student} • Pickup Zone: {book.pickupZone || 'Campus Central Library'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2 bg-[#FAF6ED] p-4 rounded-3xl border border-[#8C6D53]/40 shadow-inner">
            <div className="flex items-center space-x-2 text-xs font-bold text-[#3E2723]">
              <Lock className="w-4 h-4" />
              <span>Original Uploaded Image (Librarian Only)</span>
            </div>
            <div className="w-full aspect-[4/3] bg-gray-900 rounded-2xl overflow-hidden border border-[#8C6D53]/40">
              <img
                src={book.originalImage}
                alt="Original Raw"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs opacity-90 italic font-medium">
              Raw upload showing authentic background, lighting, and wear ({book.condition}).
            </p>
          </div>

          <div className="space-y-2 bg-[#FAF6ED] p-4 rounded-3xl border border-[#8C6D53]/40 shadow-inner">
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-800">
              <Sparkles className="w-4 h-4" />
              <span>Processed Catalogue Presentation</span>
            </div>
            <div className="w-full aspect-[4/3] bg-gray-900 rounded-2xl overflow-hidden border border-[#8C6D53]/40 flex items-center justify-center">
              <img
                src={book.processedImage}
                alt="Processed"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs opacity-90 italic font-medium">
              Standardized portrait presentation shown to students after approval.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#3E2723]">
            Librarian Audit Remarks (Visible to Submitting Student)
          </label>
          <input
            type="text"
            value={auditNote}
            onChange={(e) => setAuditNote(e.target.value)}
            placeholder="Add condition verification note or rejection reason..."
            className="w-full bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#3E2723]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#8C6D53]/40">
          <button
            onClick={() => onDecision(book.id, 'Rejected', auditNote)}
            className="px-5 py-3 rounded-2xl border-2 border-red-900/40 text-red-900 font-bold text-xs hover:bg-red-950/15"
          >
            Reject Submission
          </button>
          <button
            onClick={() => onDecision(book.id, 'Approved', auditNote)}
            className="px-6 py-3 rounded-2xl bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg flex items-center space-x-2"
          >
            <Check className="w-4 h-4" />
            <span>Approve & Publish to Archive</span>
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
      text: `Greetings, scholar. I search our live campus archive (${approvedBooks.length} verified volumes). Ask me for a textbook, semester subject, manga, mystery thriller, or mood!`,
    },
  ]);
  const [inputVal, setInputVal] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    const query = inputVal.trim();
    const q = query.toLowerCase();
    setInputVal('');

    // Search actual live approved campus inventory
    const matches = approvedBooks.filter((b) => {
      const hay = `${b.title} ${b.author} ${b.genre} ${b.description} ${b.semesterTag || ''} ${b.pickupZone || ''}`.toLowerCase();
      const tokens = q.split(/\s+/).filter((t) => t.length > 2);
      return tokens.some((tok) => hay.includes(tok));
    });

    let replyText = '';
    if (matches.length > 0) {
      replyText = `I found ${matches.length} matching volume${matches.length > 1 ? 's' : ''} right here on campus. Click any card below to inspect or request a handover:`;
    } else if (q.includes('available') || q.includes('recommend') || q.includes('pick')) {
      const available = approvedBooks.filter((b) => b.availability === 'Available').slice(0, 3);
      setMessages((prev) => [
        ...prev,
        { role: 'user', text: query },
        {
          role: 'assistant',
          text: 'Here are top available reads currently ready for pickup across campus:',
          matchedBooks: available,
        },
      ]);
      return;
    } else {
      replyText =
        'I did not find an exact match in the live campus shelves yet. You can post a request on the "Wanted on Campus" Bounty Board in Explore so a classmate can share their copy!';
    }

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: query },
      { role: 'assistant', text: replyText, matchedBooks: matches.slice(0, 4) },
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 font-serif">
      <div className="bg-white border-2 border-[#8C6D53]/60 rounded-[2.5rem] max-w-2xl w-full p-6 md:p-8 space-y-5 shadow-2xl relative text-[#221814] flex flex-col h-[580px]">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full bg-[#3E2723]/10 hover:bg-[#3E2723]/20"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 pb-4 border-b border-[#8C6D53]/30">
          <div className="w-10 h-10 rounded-2xl bg-[#3E2723] text-[#C19A6B] flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold">Campus Book Concierge</h3>
            <p className="text-xs opacity-85 italic font-semibold">
              Live inventory lookup across KSIT study zones & genres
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
                className={`max-w-[85%] p-4 rounded-2xl text-xs leading-relaxed font-medium ${
                  m.role === 'user'
                    ? 'bg-[#3E2723] text-[#F5F2EC] rounded-br-none shadow-md font-semibold'
                    : 'bg-[#FAF6ED] border border-[#8C6D53]/40 rounded-bl-none shadow-sm text-[#221814]'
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
                        <div className="text-xs font-extrabold truncate">{b.title}</div>
                        <div className="text-[10px] opacity-75 italic truncate">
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

        <div className="flex flex-wrap gap-1.5">
          {['Algorithms', 'Manga', 'Mystery', 'Recommend available'].map((chip) => (
            <button
              key={chip}
              onClick={() => setInputVal(chip)}
              className="px-3 py-1 rounded-full bg-[#EFE8DC] hover:bg-[#E4D9C7] text-[11px] font-bold border border-[#8C6D53]/30"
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
            placeholder="Search by subject, genre, author, or mood..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            className="flex-1 bg-[#FAF6ED] border-2 border-[#8C6D53]/40 rounded-2xl px-4 py-3 text-xs font-semibold focus:ring-2 focus:ring-[#3E2723] focus:outline-none"
          />
          <button
            type="submit"
            className="bg-[#3E2723] hover:bg-[#2C1E1B] text-[#F5F2EC] px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider shadow-md"
          >
            Ask ✒️
          </button>
        </form>
      </div>
    </div>
  );
}
