import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { Book as BookType } from '@/types';
import { formatCondition, formatExchangeType } from '@/utils';
import { 
  BookOpen, 
  PlusCircle, 
  Trash2, 
  Eye, 
  CheckCircle2
} from 'lucide-react';

export const MyBooks: React.FC = () => {
  const [books, setBooks] = useState<BookType[]>([
    {
      id: 'sample-1',
      owner_id: 'user-me',
      title: 'Operating System Concepts (Silberschatz)',
      author: 'Abraham Silberschatz, Peter B. Galvin',
      edition: '10th Edition',
      category_name: 'Computer Science',
      condition: 'very_good',
      exchange_type: 'exchange',
      is_available: true,
      description: 'Essential textbook for 4th sem CSE. Highlighted in pencil only, all pages intact.',
      created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
      primary_image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600',
    },
  ]);

  const handleDelete = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete the listing for "${title}"?`)) {
      setBooks((prev) => prev.filter((b) => b.id !== id));
    }
  };

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-forest-700">
                Inventory
              </span>
              <h1 className="font-serif text-3xl font-bold text-forest-950">
                My Listed Books
              </h1>
              <p className="text-xs text-charcoal-500">
                Manage your active campus book listings, edit condition notes, or adjust availability.
              </p>
            </div>

            <Link to="/add-book">
              <Button variant="primary" size="md" leftIcon={<PlusCircle className="w-4 h-4 text-gold-400" />}>
                List Another Book
              </Button>
            </Link>
          </div>

          {books.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {books.map((book) => {
                const condition = formatCondition(book.condition);
                const exchange = formatExchangeType(book.exchange_type);

                return (
                  <div key={book.id} className="bg-white rounded-2xl border border-sage-200 p-5 shadow-sm space-y-4 flex flex-col justify-between">
                    <div className="flex gap-4">
                      <div className="w-20 h-28 rounded-lg overflow-hidden bg-forest-900/5 shrink-0 border border-sage-200">
                        {book.primary_image_url ? (
                          <img src={book.primary_image_url} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-forest-900 text-gold-400 flex items-center justify-center">
                            <BookOpen className="w-6 h-6" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${condition.color}`}>
                            {condition.label}
                          </span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${exchange.badgeClass}`}>
                            {exchange.label}
                          </span>
                        </div>
                        <h3 className="font-serif font-bold text-sm text-charcoal-900 line-clamp-2">
                          {book.title}
                        </h3>
                        <p className="text-xs text-charcoal-500 line-clamp-1">
                          {book.author}
                        </p>
                        <p className="text-[11px] text-forest-800 font-medium">
                          {book.category_name}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-sage-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1 text-forest-800 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-forest-700" />
                        <span>Active Listing</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link to={`/books/${book.id}`}>
                          <button className="p-1.5 rounded-lg hover:bg-sage-100 text-charcoal-600 transition-colors" title="View details">
                            <Eye className="w-4 h-4" />
                          </button>
                        </Link>
                        <button
                          onClick={() => handleDelete(book.id, book.title)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors"
                          title="Delete listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="You haven't listed any books yet"
              description="Have textbooks from last semester or books you've already read? Share them with fellow KSIT students."
              actionLabel="Share a Book"
              onAction={() => { window.location.href = '/add-book'; }}
            />
          )}

        </div>
      </div>
    </Layout>
  );
};
