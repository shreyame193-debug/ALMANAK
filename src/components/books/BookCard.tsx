import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Book as BookType } from '@/types';
import { formatCondition, formatExchangeType, getCategoryBadgeColor } from '@/utils';
import { BookOpen, User, ArrowRight, CheckCircle2, Clock } from 'lucide-react';

export interface BookCardProps {
  book: BookType;
}

export const BookCard: React.FC<BookCardProps> = ({ book }) => {
  const [imageError, setImageError] = useState(false);
  const conditionInfo = formatCondition(book.condition);
  const exchangeInfo = formatExchangeType(book.exchange_type);
  const categoryBadgeClass = getCategoryBadgeColor(book.category_name || book.category?.name || 'Other');

  const coverUrl = book.primary_image_url || book.images?.find((img) => img.is_primary)?.image_url || book.images?.[0]?.image_url;

  return (
    <div className="group relative bg-white rounded-2xl border border-sage-200/70 overflow-hidden shadow-card-subtle hover:shadow-book hover:-translate-y-1 transition-all duration-300 flex flex-col h-full">
      {/* Cover Image */}
      <div className="relative aspect-[3/4] w-full bg-sage-100/50 overflow-hidden flex items-center justify-center p-3">
        {coverUrl && !imageError ? (
          <img
            src={coverUrl}
            alt={book.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover rounded-lg shadow-sm group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          /* Dark Academia styled fallback cover */
          <div className="w-full h-full rounded-lg bg-gradient-to-br from-forest-900 to-forest-950 text-ivory-100 p-4 flex flex-col justify-between shadow-inner-spine relative overflow-hidden">
            <div className="absolute inset-0 opacity-[0.04] bg-paper-grain" />
            <div className="relative z-10 flex justify-between items-start">
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-gold-400/80">Almanak</span>
              <BookOpen className="w-5 h-5 text-gold-400 opacity-80" />
            </div>
            <div className="relative z-10 my-auto py-2">
              <h4 className="font-display text-sm font-semibold line-clamp-3 leading-snug text-ivory-100">
                {book.title}
              </h4>
              <p className="text-xs text-sage-300 line-clamp-1 mt-1 font-sans">
                {book.author}
              </p>
            </div>
            <div className="relative z-10 text-[10px] text-sage-400/95 font-sans border-t border-forest-700/60 pt-2">
              {book.category_name || book.category?.name || 'General Reading'}
            </div>
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-10">
          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border backdrop-blur-md shadow-xs ${conditionInfo.color}`}>
            {conditionInfo.label}
          </span>
        </div>

        <div className="absolute top-4 right-4 z-10">
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md shadow-xs ${exchangeInfo.badgeClass}`}>
            {book.exchange_type === 'exchange' ? 'Exchange' : book.exchange_type === 'borrow' ? 'Borrow' : 'Free'}
          </span>
        </div>

        {!book.is_available && (
          <div className="absolute inset-0 bg-charcoal-900/60 backdrop-blur-xs flex items-center justify-center z-20">
            <span className="bg-burgundy-600 text-ivory-50 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-md font-sans">
              <Clock className="w-3.5 h-3.5" /> In Exchange
            </span>
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="p-4 flex flex-col flex-grow justify-between bg-white">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border font-sans ${categoryBadgeClass}`}>
              {book.category_name || book.category?.name || 'Book'}
            </span>
            {book.edition && (
              <span className="text-[10px] text-charcoal-400 font-medium font-sans">
                {book.edition}
              </span>
            )}
          </div>

          <h3 className="font-display font-bold text-base text-charcoal-800 line-clamp-1 group-hover:text-forest-700 transition-colors" title={book.title}>
            {book.title}
          </h3>
          <p className="text-xs text-charcoal-500 line-clamp-1 mt-0.5 font-sans" title={book.author}>
            by <span className="font-medium text-charcoal-700">{book.author}</span>
          </p>

          {book.description && (
            <p className="text-xs text-charcoal-400 line-clamp-2 mt-2 leading-relaxed font-sans">
              {book.description}
            </p>
          )}
        </div>

        <div className="pt-4 mt-3 border-t border-sage-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-forest-100 text-forest-800 flex items-center justify-center text-[10px] font-bold shrink-0 font-sans">
              {book.owner?.full_name ? book.owner.full_name.charAt(0) : <User className="w-3 h-3" />}
            </div>
            <div className="truncate text-left">
              <div className="text-[11px] font-medium text-charcoal-700 truncate flex items-center gap-1 font-sans">
                <span>{book.owner?.full_name || 'KSIT Student'}</span>
                {book.owner?.is_verified && (
                  <span title="Verified Campus Student">
                    <CheckCircle2 className="w-3 h-3 text-gold-500 shrink-0" />
                  </span>
                )}
              </div>
              <p className="text-[10px] text-charcoal-400 truncate font-sans">
                {book.owner?.department ? `${book.owner.department}` : 'Campus Member'}
              </p>
            </div>
          </div>

          <Link
            to={`/books/${book.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:text-forest-900 pl-2 shrink-0 group-hover:translate-x-0.5 transition-transform font-sans"
          >
            <span>Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
