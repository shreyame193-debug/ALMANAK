import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { formatCondition, formatExchangeType, getCategoryBadgeColor } from '@/utils';
import { Book as BookType } from '@/types';
import { 
  ArrowLeft, 
  BookOpen, 
  Bookmark, 
  Share2, 
  ShieldCheck, 
  MessageSquare, 
  Send, 
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';

const SAMPLE_BOOK_DETAILS: Record<string, BookType> = {
  'sample-1': {
    id: 'sample-1',
    owner_id: 'user-ksit-1',
    title: 'Operating System Concepts (Silberschatz)',
    author: 'Abraham Silberschatz, Peter B. Galvin, Greg Gagne',
    isbn: '978-1118063330',
    edition: '10th Edition (Global Edition)',
    publisher: 'John Wiley & Sons',
    publication_year: 2018,
    language: 'English',
    category_name: 'Computer Science',
    condition: 'very_good',
    exchange_type: 'exchange',
    is_available: true,
    description: 'This is the comprehensive textbook for VTU 4th sem Computer Science Engineering. Covers process synchronization, deadlocks, memory management, and virtualization. The book is gently used with minor pencil annotations in chapter 3. No torn or missing pages.',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=800',
    owner: {
      id: 'user-ksit-1',
      email: 'rohit.cse@ksit.edu.in',
      full_name: 'Rohit Sharma',
      department: 'Computer Science & Engg',
      year_of_study: 3,
      student_id: '1KS22CS089',
      is_verified: true,
      bio: 'Pre-final year CSE student. Interested in systems programming and cloud architecture. Happy to swap books at the library lawn.',
      created_at: '2026-01-10',
    },
  },
};

export const BookDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  // Fallback to sample book if id matches or show default sample
  const book = (id && SAMPLE_BOOK_DETAILS[id]) || SAMPLE_BOOK_DETAILS['sample-1'];

  const conditionInfo = formatCondition(book.condition);
  const exchangeInfo = formatExchangeType(book.exchange_type);
  const categoryBadgeClass = getCategoryBadgeColor(book.category_name || 'Other');

  const handleSendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setRequestSubmitted(true);
    setTimeout(() => {
      setRequestModalOpen(false);
      setRequestSubmitted(false);
      setRequestMessage('');
    }, 2000);
  };

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Back Navigation */}
          <div className="mb-6">
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-600 hover:text-forest-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Explore Books</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Book Cover & Quick Badges */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white p-5 rounded-3xl border border-sage-200/80 shadow-book overflow-hidden">
                <div className="aspect-[3/4] w-full rounded-2xl bg-forest-900/5 overflow-hidden flex items-center justify-center relative">
                  {book.primary_image_url ? (
                    <img
                      src={book.primary_image_url}
                      alt={book.title}
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <div className="w-full h-full rounded-xl bg-forest-900 text-white p-8 flex flex-col justify-between">
                      <div className="flex justify-between items-start">
                        <span className="font-mono text-xs text-gold-400">ALMANAK</span>
                        <BookOpen className="w-6 h-6 text-gold-400" />
                      </div>
                      <div>
                        <h2 className="font-serif text-2xl font-bold">{book.title}</h2>
                        <p className="text-sm text-sage-300 mt-1">{book.author}</p>
                      </div>
                      <div className="text-xs text-sage-400">
                        {book.category_name}
                      </div>
                    </div>
                  )}

                  {/* Availability Badge */}
                  {!book.is_available && (
                    <div className="absolute inset-0 bg-charcoal-900/70 backdrop-blur-xs flex items-center justify-center z-10">
                      <span className="bg-rose-600 text-white text-xs font-semibold px-4 py-1.5 rounded-full uppercase tracking-wider flex items-center gap-1.5 shadow-md">
                        <Clock className="w-4 h-4" /> Currently in Active Exchange
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-charcoal-500 pt-3 border-t border-sage-100">
                  <span>Listed on {new Date(book.created_at).toLocaleDateString()}</span>
                  <div className="flex items-center gap-2">
                    <button className="p-1.5 hover:bg-sage-100 rounded-lg text-charcoal-600 transition-colors" title="Bookmark">
                      <Bookmark className="w-4 h-4" />
                    </button>
                    <button className="p-1.5 hover:bg-sage-100 rounded-lg text-charcoal-600 transition-colors" title="Share">
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Owner Profile Card */}
              <div className="bg-white p-6 rounded-2xl border border-sage-200/80 shadow-sm text-left space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-forest-700 block">
                  Book Listed By
                </span>

                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-full bg-forest-100 text-forest-900 flex items-center justify-center font-bold text-base shrink-0">
                    {book.owner?.full_name?.charAt(0) || 'S'}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-serif font-bold text-base text-charcoal-900">
                        {book.owner?.full_name}
                      </h4>
                      {book.owner?.is_verified && (
                        <span title="Verified Campus Student">
                          <CheckCircle2 className="w-4 h-4 text-forest-700" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-charcoal-600">
                      {book.owner?.department} • Year {book.owner?.year_of_study}
                    </p>
                    <p className="text-[11px] text-forest-800 font-medium mt-0.5">
                      KSIT Campus Community
                    </p>
                  </div>
                </div>

                {book.owner?.bio && (
                  <p className="text-xs text-charcoal-500 bg-ivory-100 p-3 rounded-xl border border-sage-200/60 leading-relaxed">
                    &ldquo;{book.owner.bio}&rdquo;
                  </p>
                )}

                <div className="pt-2">
                  <div className="inline-flex items-center gap-1.5 text-xs text-forest-800 font-semibold bg-forest-50 px-3 py-1.5 rounded-lg border border-forest-100">
                    <ShieldCheck className="w-4 h-4 text-forest-700" />
                    <span>College Email Verified</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Book Information & Actions */}
            <div className="lg:col-span-7 space-y-6 text-left">
              
              {/* Badges & Header */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sage-200/80 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${categoryBadgeClass}`}>
                    {book.category_name}
                  </span>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${conditionInfo.color}`}>
                    {conditionInfo.label}
                  </span>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-md shadow-xs ${exchangeInfo.badgeClass}`}>
                    {exchangeInfo.label}
                  </span>
                </div>

                <div>
                  <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal-950 leading-tight">
                    {book.title}
                  </h1>
                  <p className="text-sm sm:text-base text-charcoal-600 mt-1">
                    Written by <span className="font-semibold text-charcoal-900">{book.author}</span>
                  </p>
                </div>

                {/* Primary CTA Buttons */}
                <div className="pt-4 border-t border-sage-100 flex flex-wrap gap-3">
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={!book.is_available}
                    onClick={() => setRequestModalOpen(true)}
                    rightIcon={<Send className="w-4 h-4 text-gold-400" />}
                  >
                    Request Book Exchange
                  </Button>

                  <Link to="/messages">
                    <Button variant="outline" size="lg" leftIcon={<MessageSquare className="w-4 h-4" />}>
                      Contact Owner
                    </Button>
                  </Link>
                </div>

                {!book.is_available && (
                  <p className="text-xs text-amber-700 flex items-center gap-1.5 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>This book currently has an accepted exchange in progress and cannot accept new requests.</span>
                  </p>
                )}
              </div>

              {/* Book Metadata Grid */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sage-200/80 shadow-sm space-y-6">
                <h3 className="font-serif font-bold text-lg text-charcoal-900">
                  Book Specifications
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="p-3.5 rounded-xl bg-ivory-100/80 border border-sage-200/60">
                    <span className="text-[11px] font-semibold uppercase text-charcoal-400 block">
                      ISBN
                    </span>
                    <span className="text-xs font-mono font-bold text-charcoal-800 mt-0.5 block truncate">
                      {book.isbn || 'Not specified'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-ivory-100/80 border border-sage-200/60">
                    <span className="text-[11px] font-semibold uppercase text-charcoal-400 block">
                      Edition
                    </span>
                    <span className="text-xs font-semibold text-charcoal-800 mt-0.5 block truncate">
                      {book.edition || 'Standard Edition'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-ivory-100/80 border border-sage-200/60">
                    <span className="text-[11px] font-semibold uppercase text-charcoal-400 block">
                      Publisher
                    </span>
                    <span className="text-xs font-semibold text-charcoal-800 mt-0.5 block truncate">
                      {book.publisher || 'Not listed'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-ivory-100/80 border border-sage-200/60">
                    <span className="text-[11px] font-semibold uppercase text-charcoal-400 block">
                      Publication Year
                    </span>
                    <span className="text-xs font-semibold text-charcoal-800 mt-0.5 block">
                      {book.publication_year || 'Recent'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-ivory-100/80 border border-sage-200/60">
                    <span className="text-[11px] font-semibold uppercase text-charcoal-400 block">
                      Language
                    </span>
                    <span className="text-xs font-semibold text-charcoal-800 mt-0.5 block">
                      {book.language || 'English'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-ivory-100/80 border border-sage-200/60">
                    <span className="text-[11px] font-semibold uppercase text-charcoal-400 block">
                      Exchange Mode
                    </span>
                    <span className="text-xs font-semibold text-charcoal-800 mt-0.5 block capitalize">
                      {book.exchange_type}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <div className="pt-4 border-t border-sage-100 space-y-2">
                  <h4 className="font-serif font-bold text-base text-charcoal-900">
                    Owner Description & Book Condition Notes
                  </h4>
                  <p className="text-sm text-charcoal-600 leading-relaxed whitespace-pre-line">
                    {book.description || 'No additional description provided by the owner.'}
                  </p>
                </div>
              </div>

              {/* Handover & Safety Advice */}
              <div className="bg-forest-50 p-6 rounded-2xl border border-forest-100 text-xs text-forest-900 space-y-2">
                <span className="font-bold uppercase tracking-wider block text-forest-800">
                  KSIT Campus Handover Guidelines
                </span>
                <p className="text-charcoal-600 leading-relaxed">
                  Always arrange book inspection and handovers in well-lit public campus spaces such as the Central Library ground floor, college quadrangle, or student cafeteria.
                </p>
              </div>

            </div>

          </div>

        </div>
      </div>

      {/* Request Modal */}
      {requestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-sage-200 shadow-2xl animate-in zoom-in-95 duration-150 text-left">
            <h3 className="font-serif text-2xl font-bold text-forest-950 mb-1">
              Request Book Exchange
            </h3>
            <p className="text-xs text-charcoal-600 mb-4">
              Send a request to <strong>{book.owner?.full_name}</strong> for <em>{book.title}</em>.
            </p>

            {requestSubmitted ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-forest-700 mx-auto animate-bounce" />
                <h4 className="font-bold text-forest-900">Exchange Request Sent!</h4>
                <p className="text-xs text-charcoal-500">
                  The owner has been notified. You can track this in your Exchanges tab once Supabase is connected.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendRequest} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-charcoal-700 mb-1">
                    Optional Message to Owner
                  </label>
                  <textarea
                    rows={4}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder="Hi Rohit, I have a 4th sem DBMS book I can swap with your OS book, or I'd love to borrow it for 2 weeks..."
                    className="w-full p-3 rounded-xl border border-sage-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    onClick={() => setRequestModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="md">
                    Send Request
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
};
