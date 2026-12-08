import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { BookCard } from '@/components/books/BookCard';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/common/Button';
import { Book as BookType } from '@/types';
import { 
  Search, 
  SlidersHorizontal, 
  X 
} from 'lucide-react';

const INITIAL_BOOKS: BookType[] = [
  {
    id: 'sample-1',
    owner_id: 'user-ksit-1',
    title: 'Operating System Concepts (Silberschatz)',
    author: 'Abraham Silberschatz, Peter B. Galvin',
    isbn: '978-1118063330',
    edition: '10th Edition',
    category_name: 'Computer Science',
    condition: 'very_good',
    exchange_type: 'exchange',
    is_available: true,
    description: 'Essential textbook for 4th sem CSE. Highlighted in pencil only, all pages intact.',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-1',
      email: 'rohit.cse@ksit.edu.in',
      full_name: 'Rohit Sharma',
      department: 'Computer Science & Engg',
      year_of_study: 3,
      is_verified: true,
      created_at: '2026-01-10',
    },
  },
  {
    id: 'sample-2',
    owner_id: 'user-ksit-2',
    title: 'Atomic Habits',
    author: 'James Clear',
    isbn: '978-0735211292',
    edition: 'Paperback Edition',
    category_name: 'Self Help',
    condition: 'like_new',
    exchange_type: 'borrow',
    is_available: true,
    description: 'An easy & proven way to build good habits and break bad ones. Looking to exchange for Deep Work or Psychology of Money.',
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-2',
      email: 'ananya.ece@ksit.edu.in',
      full_name: 'Ananya Rao',
      department: 'Electronics & Comm Engg',
      year_of_study: 4,
      is_verified: true,
      created_at: '2026-02-01',
    },
  },
  {
    id: 'sample-3',
    owner_id: 'user-ksit-3',
    title: 'GATE 2026 Computer Science & IT Handbook',
    author: 'Made Easy Publications',
    edition: '2026 Latest',
    category_name: 'Competitive Exams',
    condition: 'good',
    exchange_type: 'exchange',
    is_available: true,
    description: 'Formula handbook and previous 15 years solved questions. Highly useful for competitive exam prep.',
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-3',
      email: 'vikram.ise@ksit.edu.in',
      full_name: 'Vikram Joshi',
      department: 'Information Science & Engg',
      year_of_study: 4,
      is_verified: true,
      created_at: '2026-01-15',
    },
  },
  {
    id: 'sample-4',
    owner_id: 'user-ksit-4',
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin (Uncle Bob)',
    edition: '1st Edition',
    category_name: 'Computer Science',
    condition: 'new',
    exchange_type: 'borrow',
    is_available: true,
    description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees.',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-4',
      email: 'priya.ai@ksit.edu.in',
      full_name: 'Priya Sundaram',
      department: 'AIML',
      year_of_study: 2,
      is_verified: true,
      created_at: '2026-02-10',
    },
  },
  {
    id: 'sample-5',
    owner_id: 'user-ksit-5',
    title: 'Higher Engineering Mathematics',
    author: 'B.S. Grewal',
    edition: '44th Edition',
    category_name: 'Mathematics',
    condition: 'good',
    exchange_type: 'exchange',
    is_available: true,
    description: 'The standard math textbook for VTU 1st and 2nd year engineering. All chapters covered with solved exercises.',
    created_at: new Date(Date.now() - 3600000 * 72).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-5',
      email: 'karthik.me@ksit.edu.in',
      full_name: 'Karthik N',
      department: 'Mechanical Engg',
      year_of_study: 3,
      is_verified: true,
      created_at: '2026-01-20',
    },
  },
  {
    id: 'sample-6',
    owner_id: 'user-ksit-6',
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    edition: '50th Anniversary Edition',
    category_name: 'Fiction',
    condition: 'like_new',
    exchange_type: 'giveaway',
    is_available: true,
    description: 'A masterpiece of American literature. Giving away freely to an enthusiastic campus reader!',
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-6',
      email: 'sneha.ise@ksit.edu.in',
      full_name: 'Sneha Kulkarni',
      department: 'Information Science & Engg',
      year_of_study: 4,
      is_verified: true,
      created_at: '2026-02-05',
    },
  },
];

const CATEGORIES = [
  'All Categories',
  'Computer Science',
  'Engineering',
  'Mathematics',
  'Science',
  'Competitive Exams',
  'Fiction',
  'Non-fiction',
  'Literature',
  'Self Help',
  'Management',
  'Arts',
  'Other',
];

const CONDITIONS = [
  { value: 'all', label: 'All Conditions' },
  { value: 'new', label: 'Brand New' },
  { value: 'like_new', label: 'Like New' },
  { value: 'very_good', label: 'Very Good' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
];

export const Explore: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All Categories';
  const initialSearch = searchParams.get('search') || '';

  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedCondition, setSelectedCondition] = useState('all');
  const [exchangeTypeFilter, setExchangeTypeFilter] = useState('all');
  const [availableOnly, setAvailableOnly] = useState(true);
  const [sortBy, setSortBy] = useState<'newest' | 'alphabetical'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  // Filter books
  const filteredBooks = useMemo(() => {
    return INITIAL_BOOKS.filter((book) => {
      // Search filter
      const matchesSearch =
        !search ||
        book.title.toLowerCase().includes(search.toLowerCase()) ||
        book.author.toLowerCase().includes(search.toLowerCase()) ||
        (book.isbn && book.isbn.includes(search));

      // Category filter
      const matchesCategory =
        selectedCategory === 'All Categories' ||
        book.category_name?.toLowerCase() === selectedCategory.toLowerCase();

      // Condition filter
      const matchesCondition =
        selectedCondition === 'all' || book.condition === selectedCondition;

      // Exchange type filter
      const matchesExchangeType =
        exchangeTypeFilter === 'all' || book.exchange_type === exchangeTypeFilter;

      // Availability filter
      const matchesAvailability = !availableOnly || book.is_available;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesCondition &&
        matchesExchangeType &&
        matchesAvailability
      );
    }).sort((a, b) => {
      if (sortBy === 'alphabetical') {
        return a.title.localeCompare(b.title);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [search, selectedCategory, selectedCondition, exchangeTypeFilter, availableOnly, sortBy]);

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('All Categories');
    setSelectedCondition('all');
    setExchangeTypeFilter('all');
    setAvailableOnly(false);
    setSearchParams({});
  };

  const hasActiveFilters =
    search ||
    selectedCategory !== 'All Categories' ||
    selectedCondition !== 'all' ||
    exchangeTypeFilter !== 'all' ||
    availableOnly;

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className="text-left mb-8 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-forest-700">
              Campus Book Exchange
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-950">
              Explore Available Books
            </h1>
            <p className="text-sm text-charcoal-600 max-w-2xl">
              Search through textbooks, competitive exam guides, and novels available for swap or borrow from fellow students.
            </p>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-sage-200 shadow-sm mb-6 space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search Bar */}
              <div className="relative flex-grow">
                <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title, author, or ISBN..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-sage-300 text-sm text-charcoal-900 placeholder-charcoal-400 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'newest' | 'alphabetical')}
                  className="px-3.5 py-2.5 rounded-xl border border-sage-300 bg-white text-sm text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-forest-700/20"
                >
                  <option value="newest">Sort: Newest First</option>
                  <option value="alphabetical">Sort: Alphabetical (A-Z)</option>
                </select>

                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setShowFilters(!showFilters)}
                  leftIcon={<SlidersHorizontal className="w-4 h-4" />}
                  className="shrink-0"
                >
                  {showFilters ? 'Hide Filters' : 'Filters'}
                </Button>
              </div>
            </div>

            {/* Expandable Filter Panel */}
            {showFilters && (
              <div className="pt-4 border-t border-sage-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                {/* Condition Filter */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1.5 uppercase">
                    Condition
                  </label>
                  <select
                    value={selectedCondition}
                    onChange={(e) => setSelectedCondition(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-sage-300 text-sm bg-white"
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Exchange Type Filter */}
                <div>
                  <label className="block text-xs font-semibold text-charcoal-700 mb-1.5 uppercase">
                    Exchange Type
                  </label>
                  <select
                    value={exchangeTypeFilter}
                    onChange={(e) => setExchangeTypeFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-sage-300 text-sm bg-white"
                  >
                    <option value="all">All Types</option>
                    <option value="exchange">Book for Book Swap</option>
                    <option value="borrow">Temporary Borrow</option>
                    <option value="giveaway">Free Giveaway</option>
                  </select>
                </div>

                {/* Availability Toggle */}
                <div className="flex flex-col justify-end">
                  <label className="flex items-center gap-2 cursor-pointer pb-2 text-sm text-charcoal-800">
                    <input
                      type="checkbox"
                      checked={availableOnly}
                      onChange={(e) => setAvailableOnly(e.target.checked)}
                      className="w-4 h-4 text-forest-800 rounded border-sage-300 focus:ring-forest-700"
                    />
                    <span>Available books only</span>
                  </label>
                </div>
              </div>
            )}

            {/* Category Chips Horizontal Scroll */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-all border ${
                      isSelected
                        ? 'bg-forest-800 text-white border-forest-800 shadow-xs'
                        : 'bg-ivory-100 text-charcoal-700 border-sage-200 hover:border-forest-700 hover:bg-forest-50'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results Info & Active Filter Badges */}
          <div className="flex items-center justify-between text-xs text-charcoal-500 mb-6">
            <span>Showing <strong>{filteredBooks.length}</strong> books available on campus</span>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-forest-800 hover:underline font-semibold flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset all filters</span>
              </button>
            )}
          </div>

          {/* Book Cards Grid */}
          {filteredBooks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No books match your criteria"
              description="Try adjusting your keywords, switching categories, or clearing condition filters."
              actionLabel="Reset Filters"
              onAction={clearFilters}
            />
          )}

        </div>
      </div>
    </Layout>
  );
};
