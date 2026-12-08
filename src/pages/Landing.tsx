import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { BookCard } from '@/components/books/BookCard';
import { CategoryCard } from '@/components/books/CategoryCard';
import { EmptyState } from '@/components/common/EmptyState';
import { Book as BookType } from '@/types';
import {
  BookOpen,
  Search,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Repeat,
  ScanLine,
  CheckCircle2
} from 'lucide-react';

// Sample preview books representing realistic campus community books
const SAMPLE_FEATURED_BOOKS: BookType[] = [
  {
    id: 'sample-1',
    owner_id: 'user-ksit-1',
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
    owner: {
      id: 'user-ksit-1', email: 'rohit.cse@ksit.edu.in', full_name: 'Rohit Sharma',
      department: 'Computer Science & Engg', year_of_study: 3, is_verified: true, created_at: '2026-01-10',
    },
  },
  {
    id: 'sample-2',
    owner_id: 'user-ksit-2',
    title: 'Atomic Habits',
    author: 'James Clear',
    edition: 'Paperback Edition',
    category_name: 'Self Help',
    condition: 'like_new',
    exchange_type: 'borrow',
    is_available: true,
    description: 'An easy & proven way to build good habits and break bad ones.',
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-2', email: 'ananya.ece@ksit.edu.in', full_name: 'Ananya Rao',
      department: 'Electronics & Comm Engg', year_of_study: 4, is_verified: true, created_at: '2026-02-01',
    },
  },
  {
    id: 'sample-3',
    owner_id: 'user-ksit-3',
    title: 'GATE 2026 CS & IT Handbook',
    author: 'Made Easy Publications',
    edition: '2026 Latest',
    category_name: 'Competitive Exams',
    condition: 'good',
    exchange_type: 'exchange',
    is_available: true,
    description: 'Formula handbook and previous 15 years solved questions.',
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-3', email: 'vikram.ise@ksit.edu.in', full_name: 'Vikram Joshi',
      department: 'Information Science & Engg', year_of_study: 4, is_verified: true, created_at: '2026-01-15',
    },
  },
  {
    id: 'sample-4',
    owner_id: 'user-ksit-4',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    edition: '1st Edition',
    category_name: 'Computer Science',
    condition: 'new',
    exchange_type: 'borrow',
    is_available: true,
    description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees.',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-4', email: 'priya.ai@ksit.edu.in', full_name: 'Priya Sundaram',
      department: 'AIML', year_of_study: 2, is_verified: true, created_at: '2026-02-10',
    },
  },
];

const CATEGORIES = [
  { name: 'Computer Science', count: 48, description: 'Algorithms, OS, Networks, DBMS & AI' },
  { name: 'Engineering', count: 72, description: 'Mech, Civil, ECE, EEE & Core Sciences' },
  { name: 'Competitive Exams', count: 34, description: 'GATE, GRE, CAT & Placement Guides' },
  { name: 'Fiction', count: 29, description: 'Novels, Sci-Fi, Classics & Thrillers' },
  { name: 'Non-fiction', count: 22, description: 'Biographies, History & Science' },
  { name: 'Mathematics', count: 18, description: 'Calculus, Linear Algebra & Discrete Math' },
  { name: 'Self Help', count: 31, description: 'Productivity, Habits & Mindset' },
  { name: 'Management', count: 15, description: 'Entrepreneurship, Finance & Strategy' },
  { name: 'Literature', count: 14, description: 'Poetry, Plays, Indian & World Classics' },
  { name: 'Science', count: 19, description: 'Physics, Chemistry & Applied Sciences' },
  { name: 'Arts', count: 11, description: 'Design, Architecture & Visual Arts' },
  { name: 'Other', count: 8, description: 'General Knowledge, Hobbies & Magazines' },
];

export const Landing: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredBooks] = useState<BookType[]>(SAMPLE_FEATURED_BOOKS);

  return (
    <Layout>
      {/* ═══════ 1. HERO — Dark Academia ═══════ */}
      <section className="relative overflow-hidden bg-hero-pattern pt-14 pb-24 lg:pt-24 lg:pb-32">
        {/* Warm ambient blurs */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gold-200/20 rounded-full blur-3xl -z-10 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-forest-200/15 rounded-full blur-3xl -z-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

            {/* Hero Left */}
            <div className="lg:col-span-7 space-y-7 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sage-100 border border-sage-300 text-xs font-semibold text-forest-800">
                <span className="w-2 h-2 rounded-full bg-gold-400 animate-pulse" />
                <span>KSIT Campus Book Sharing & Exchange Network</span>
              </div>

              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-forest-950 leading-[1.08]">
                Your Next Great Read
                <br className="hidden sm:inline" />
                <span className="italic text-forest-700">
                  Is Closer Than You Think.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-charcoal-400 max-w-2xl leading-relaxed font-sans">
                Discover, share, and exchange books within your campus community.
                Give your books a new story and find your next favorite read — without spending a fortune.
              </p>

              {/* Quick Search */}
              <div className="pt-1 max-w-xl">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (searchQuery.trim()) {
                      window.location.href = `/explore?search=${encodeURIComponent(searchQuery)}`;
                    }
                  }}
                  className="flex items-center bg-white p-2 rounded-2xl border border-sage-300 shadow-book focus-within:border-forest-700 focus-within:ring-2 focus-within:ring-forest-700/15 transition-all"
                >
                  <Search className="w-5 h-5 text-charcoal-300 ml-2.5 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by title, author, course, or ISBN…"
                    className="w-full px-3 py-2 text-sm text-charcoal-800 placeholder-charcoal-300 bg-transparent focus:outline-none font-sans"
                  />
                  <Button type="submit" variant="primary" size="sm" className="shrink-0">
                    Search
                  </Button>
                </form>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link to="/explore">
                  <Button variant="primary" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                    Explore Books
                  </Button>
                </Link>

                <Link to="/add-book">
                  <Button variant="outline" size="lg" leftIcon={<Sparkles className="w-4 h-4 text-gold-400" />}>
                    Share a Book
                  </Button>
                </Link>
              </div>

              {/* Trust Badges */}
              <div className="pt-6 border-t border-sage-300/60 flex flex-wrap items-center gap-6 text-xs text-charcoal-400 font-sans">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-forest-600" />
                  <span>100% Student Verified</span>
                </div>
                <div className="flex items-center gap-2">
                  <Repeat className="w-4 h-4 text-gold-500" />
                  <span>Direct Campus Handover</span>
                </div>
                <div className="flex items-center gap-2">
                  <ScanLine className="w-4 h-4 text-forest-600" />
                  <span>AI Cover Extraction</span>
                </div>
              </div>
            </div>

            {/* Hero Right — Dark Academia Book Visual */}
            <div className="lg:col-span-5 relative flex justify-center">
              <div className="relative w-full max-w-sm sm:max-w-md">
                {/* Warm ambient glow */}
                <div className="absolute -inset-4 bg-gradient-to-tr from-forest-800/15 to-gold-400/15 rounded-3xl blur-2xl -z-10" />

                <div className="bg-white p-5 rounded-3xl border border-sage-300/70 shadow-2xl relative">
                  <div className="aspect-[4/5] rounded-2xl bg-gradient-to-br from-forest-900 to-forest-950 p-6 text-ivory-100 flex flex-col justify-between shadow-book relative overflow-hidden">
                    {/* Subtle leather texture grain */}
                    <div className="absolute inset-0 opacity-[0.05] bg-paper-grain" />

                    <div className="relative z-10 flex justify-between items-start">
                      <span className="text-xs uppercase tracking-[0.3em] font-mono text-gold-400 opacity-90">
                        Campus Favorite
                      </span>
                      <BookOpen className="w-6 h-6 text-gold-400" />
                    </div>

                    <div className="relative z-10 space-y-2 py-4">
                      <span className="text-[11px] font-semibold uppercase tracking-widest px-2 py-0.5 rounded bg-forest-800/70 text-sage-200 font-sans">
                        Computer Science
                      </span>
                      <h3 className="font-display text-3xl font-bold leading-snug text-ivory-100">
                        Operating System Concepts
                      </h3>
                      <p className="text-sm text-sage-300 font-sans">
                        by Abraham Silberschatz, Peter Galvin
                      </p>
                    </div>

                    <div className="relative z-10 pt-3 border-t border-forest-800/80 flex items-center justify-between text-xs font-sans">
                      <span className="text-sage-400">Available at KSIT Library lawn</span>
                      <span className="font-bold text-gold-400">Free Exchange</span>
                    </div>
                  </div>

                  {/* Floating notification */}
                  <div className="absolute -bottom-6 -left-6 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-sage-200 shadow-warm flex items-center gap-3 max-w-xs">
                    <div className="w-10 h-10 rounded-full bg-forest-100 text-forest-800 flex items-center justify-center font-bold text-xs font-sans shrink-0">
                      RS
                    </div>
                    <div className="text-left text-xs font-sans">
                      <p className="font-semibold text-charcoal-800">Exchange Requested!</p>
                      <p className="text-charcoal-400 text-[11px]">Rohit (CSE) accepted your swap</p>
                    </div>
                  </div>

                  {/* Floating AI Scanner */}
                  <div className="absolute -top-4 -right-4 bg-forest-800 text-ivory-100 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-md flex items-center gap-1.5 font-sans">
                    <ScanLine className="w-3.5 h-3.5 text-gold-400" />
                    <span>OpenCV AI Scanner</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ═══════ 2. HOW IT WORKS ═══════ */}
      <section id="how-it-works" className="py-24 bg-white border-y border-sage-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-2xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold-500 font-sans">
              Simple & Student-Friendly
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest-950">
              How Almanak Works
            </h2>
            <p className="text-sm sm:text-base text-charcoal-400 leading-relaxed font-sans">
              We eliminated the friction of buying expensive books each semester. Connect with students in your own campus in four easy steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { n: '01', title: 'List or Scan Your Book', desc: 'Take a quick photo of your book cover. Our OpenCV & OCR pipeline auto-fills title, author, and edition in seconds.' },
              { n: '02', title: 'Discover Across Departments', desc: 'Filter by department, condition, semester, or literary genre. Check owner profiles and verified status.' },
              { n: '03', title: 'Request & Private Chat', desc: 'Click Request Book. Once accepted, coordinate handover location through encrypted peer messaging.' },
              { n: '04', title: 'Meet on Campus & Exchange', desc: 'Meet at designated safe campus spots like the canteen or library. Mark exchange completed and keep reading!' },
            ].map((step) => (
              <div key={step.n} className="bg-ivory-100 p-6 rounded-2xl border border-sage-200/80 text-left relative group hover:border-gold-400/40 hover:shadow-warm transition-all">
                <div className="font-display text-5xl font-bold text-sage-200 absolute top-4 right-5">
                  {step.n}
                </div>
                <div className="w-11 h-11 rounded-xl bg-forest-800 text-gold-400 flex items-center justify-center font-bold text-sm mb-5 shadow-sm font-sans">
                  {step.n}
                </div>
                <h3 className="font-display font-bold text-xl text-charcoal-800 mb-2">
                  {step.title}
                </h3>
                <p className="text-xs text-charcoal-400 leading-relaxed font-sans">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ 3. CATEGORIES ═══════ */}
      <section className="py-24 bg-ivory-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14">
            <div className="space-y-2 text-left">
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold-500 font-sans">
                Curated Collections
              </span>
              <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest-950">
                Explore Categories
              </h2>
              <p className="text-sm text-charcoal-400 font-sans">
                From core VTU engineering textbooks to world literature and exam prep.
              </p>
            </div>

            <Link to="/explore" className="mt-4 md:mt-0 text-sm font-semibold text-forest-700 hover:text-forest-900 flex items-center gap-1 group font-sans">
              <span>View all categories</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CATEGORIES.map((cat) => (
              <CategoryCard key={cat.name} name={cat.name} count={cat.count} description={cat.description} />
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ 4. FEATURED BOOKS ═══════ */}
      <section className="py-24 bg-white border-t border-sage-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14">
            <div className="space-y-2 text-left">
              <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold-500 font-sans">
                Freshly Listed
              </span>
              <h2 className="font-display text-4xl sm:text-5xl font-bold text-forest-950">
                Featured Campus Books
              </h2>
              <p className="text-sm text-charcoal-400 font-sans">
                Recently shared by scholars looking for their next reading trade.
              </p>
            </div>

            <Link to="/explore">
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Browse All Books
              </Button>
            </Link>
          </div>

          {featuredBooks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featuredBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No Books Listed Yet"
              description="Be the first student to list a book from your bookshelf and kick off the campus exchange!"
              actionLabel="Share a Book Now"
              onAction={() => { window.location.href = '/add-book'; }}
            />
          )}
        </div>
      </section>

      {/* ═══════ 5. WHY ALMANAK — Dark Academia Feature Cards ═══════ */}
      <section id="about" className="py-24 bg-forest-950 text-ivory-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-forest-800 rounded-full blur-3xl opacity-30 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-gold-400 rounded-full blur-3xl opacity-[0.06] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-2xl mx-auto text-center space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold-400 font-sans">
              Campus Built · Scholar Driven
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-ivory-100">
              Why Choose Almanak?
            </h2>
            <p className="text-sm sm:text-base text-sage-300 leading-relaxed font-sans">
              Designed specifically to solve real campus challenges: textbook costs, unused bookshelves, and wasted paper.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: <ShieldCheck className="w-6 h-6" />, title: 'Verified Campus Peers', desc: 'No strangers or sketchy meetups. Every user is a verified college student with their department and student ID on record.' },
              { icon: <ScanLine className="w-6 h-6" />, title: 'Smart AI Book Scanning', desc: 'Listing a book takes under 30 seconds. Snap a cover picture and our Python/OpenCV engine extracts the title and author automatically.' },
              { icon: <Repeat className="w-6 h-6" />, title: '100% Free & Sustainable', desc: 'Zero commission, zero listing charges. Keep semester textbook expenses close to zero while saving hundreds of trees.' },
            ].map((card) => (
              <div key={card.title} className="bg-forest-900/60 backdrop-blur-sm p-8 rounded-2xl border border-forest-800/80 text-left space-y-4 hover:border-gold-400/30 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-forest-800 text-gold-400 flex items-center justify-center">
                  {card.icon}
                </div>
                <h3 className="font-display font-bold text-2xl text-ivory-100">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm text-sage-300 leading-relaxed font-sans">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════ 6. COMMUNITY IMPACT ═══════ */}
      <section className="py-24 bg-ivory-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-sage-200 p-8 sm:p-12 shadow-card-subtle">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

              <div className="lg:col-span-5 text-left space-y-4">
                <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold-500 font-sans">
                  Campus Impact
                </span>
                <h3 className="font-display text-4xl font-bold text-forest-950 leading-tight">
                  Transforming the Reading Culture at KSIT
                </h3>
                <p className="text-sm text-charcoal-400 leading-relaxed font-sans">
                  Every semester, hundreds of engineering and management textbooks sit dormant in lockers. Almanak activates this dormant knowledge for juniors and fellow book lovers.
                </p>
                <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-forest-700 font-sans">
                  <CheckCircle2 className="w-4 h-4 text-gold-500" />
                  <span>Safe campus handovers at library & cafeteria</span>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-2 gap-6">
                {[
                  { stat: '500+', label: 'Books Recirculated', sub: 'Avoiding textbook repurchase' },
                  { stat: '₹1.8L+', label: 'Saved by Students', sub: 'Total financial relief' },
                  { stat: '8', label: 'Academic Departments', sub: 'CSE, ECE, ISE, ME, AIML, Civil…' },
                  { stat: '100%', label: 'Student-to-Student', sub: 'Direct trust network' },
                ].map((item) => (
                  <div key={item.label} className="bg-ivory-100 p-6 rounded-2xl border border-sage-200 text-left">
                    <span className="font-display text-4xl font-black text-forest-800 block">
                      {item.stat}
                    </span>
                    <span className="text-xs font-semibold text-forest-700 mt-1 block font-sans">
                      {item.label}
                    </span>
                    <p className="text-[11px] text-charcoal-400 mt-1 font-sans">
                      {item.sub}
                    </p>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* ═══════ 7. CALL TO ACTION ═══════ */}
      <section className="py-24 bg-forest-950 text-ivory-100 relative">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-forest-800 text-gold-400 flex items-center justify-center mx-auto shadow-md">
            <BookOpen className="w-7 h-7" />
          </div>

          <h2 className="font-display text-4xl sm:text-6xl font-bold text-ivory-100 tracking-tight leading-tight">
            Ready to Give Your Books a Second Life?
          </h2>

          <p className="text-sm sm:text-base text-sage-300 max-w-xl mx-auto leading-relaxed font-sans">
            Join hundreds of fellow students sharing notes, textbooks, and novels across campus. It takes less than a minute to register.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link to="/register">
              <Button variant="accent" size="lg" rightIcon={<ArrowRight className="w-4 h-4 text-charcoal-900" />}>
                Join Almanak Today
              </Button>
            </Link>

            <Link to="/explore">
              <Button variant="outline" size="lg" className="border-sage-400 text-sage-200 hover:bg-forest-900">
                Explore Available Books
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
};
