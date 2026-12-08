import React from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { BookCard } from '@/components/books/BookCard';
import { Book as BookType } from '@/types';
import { 
  BookOpen, 
  Repeat, 
  CheckCircle2, 
  Bookmark, 
  PlusCircle, 
  Bell, 
  ArrowRight, 
  GraduationCap,
  MessageSquare
} from 'lucide-react';

const DASHBOARD_BOOKS: BookType[] = [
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
    edition: 'Paperback Edition',
    category_name: 'Self Help',
    condition: 'like_new',
    exchange_type: 'borrow',
    is_available: true,
    description: 'An easy & proven way to build good habits and break bad ones.',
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
    description: 'Formula handbook and previous 15 years solved questions.',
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
];

export const Dashboard: React.FC = () => {
  // Sample student profile info for demonstration
  const student = {
    name: 'Rohit Sharma',
    department: 'Computer Science & Engineering',
    year: '3rd Year (Sem 6)',
    usn: '1KS22CS089',
    isVerified: true,
  };

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          
          {/* Welcome Banner */}
          <div className="bg-gradient-to-r from-forest-900 to-forest-800 text-white rounded-3xl p-6 sm:p-8 shadow-book border border-forest-700 text-left relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-800/80 border border-gold-400/40 text-[11px] font-semibold text-gold-400">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>KSIT Student Dashboard</span>
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ivory-100">
                  Welcome back, {student.name}!
                </h1>
                <p className="text-xs sm:text-sm text-sage-300">
                  {student.department} • {student.year} • USN: {student.usn}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link to="/add-book">
                  <Button variant="accent" size="md" leftIcon={<PlusCircle className="w-4 h-4 text-charcoal-900" />}>
                    Share a New Book
                  </Button>
                </Link>
                <Link to="/messages">
                  <Button variant="outline" size="md" className="border-sage-300 text-white hover:bg-forest-800" leftIcon={<MessageSquare className="w-4 h-4" />}>
                    Messages
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Statistics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="bg-white p-5 rounded-2xl border border-sage-200 shadow-sm text-left flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider block">
                  My Listed Books
                </span>
                <span className="font-serif text-2xl sm:text-3xl font-black text-forest-950 mt-1 block">
                  3
                </span>
                <Link to="/my-books" className="text-[11px] font-semibold text-forest-800 hover:underline mt-1 inline-block">
                  Manage listings &rarr;
                </Link>
              </div>
              <div className="w-12 h-12 rounded-xl bg-forest-50 text-forest-800 flex items-center justify-center shrink-0">
                <BookOpen className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-sage-200 shadow-sm text-left flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider block">
                  Active Requests
                </span>
                <span className="font-serif text-2xl sm:text-3xl font-black text-forest-950 mt-1 block">
                  2
                </span>
                <Link to="/exchanges" className="text-[11px] font-semibold text-forest-800 hover:underline mt-1 inline-block">
                  View requests &rarr;
                </Link>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gold-50 text-gold-600 flex items-center justify-center shrink-0">
                <Repeat className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-sage-200 shadow-sm text-left flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider block">
                  Completed Swaps
                </span>
                <span className="font-serif text-2xl sm:text-3xl font-black text-forest-950 mt-1 block">
                  5
                </span>
                <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">
                  100% positive rating
                </span>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-sage-200 shadow-sm text-left flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider block">
                  Saved Books
                </span>
                <span className="font-serif text-2xl sm:text-3xl font-black text-forest-950 mt-1 block">
                  4
                </span>
                <Link to="/explore" className="text-[11px] font-semibold text-forest-800 hover:underline mt-1 inline-block">
                  Explore wishlist &rarr;
                </Link>
              </div>
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Bookmark className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Quick Search & Notification Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left 8 Cols: Featured Campus Books */}
            <div className="lg:col-span-8 space-y-6 text-left">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-xl font-bold text-charcoal-900">
                    Recommended Campus Reads
                  </h3>
                  <p className="text-xs text-charcoal-500">
                    Tailored to your branch: Computer Science & Engineering
                  </p>
                </div>
                <Link to="/explore" className="text-xs font-semibold text-forest-800 hover:underline flex items-center gap-1">
                  <span>View all</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {DASHBOARD_BOOKS.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            </div>

            {/* Right 4 Cols: Quick Notifications & Exchange Alerts */}
            <div className="lg:col-span-4 space-y-6 text-left">
              <div className="bg-white p-6 rounded-3xl border border-sage-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-sage-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-forest-800" />
                    <h4 className="font-serif font-bold text-base text-charcoal-900">
                      Recent Alerts
                    </h4>
                  </div>
                  <span className="text-[11px] font-semibold bg-forest-100 text-forest-800 px-2 py-0.5 rounded-full">
                    2 New
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="p-3 bg-forest-50/60 rounded-xl border border-forest-100/70 text-xs space-y-1">
                    <div className="flex items-center justify-between text-forest-900 font-semibold">
                      <span>New Exchange Request!</span>
                      <span className="text-[10px] text-charcoal-400">10m ago</span>
                    </div>
                    <p className="text-charcoal-600">
                      <strong>Ananya Rao</strong> requested to borrow your <em>Operating System Concepts</em> book.
                    </p>
                    <Link to="/exchanges" className="text-forest-800 font-bold hover:underline inline-block pt-1">
                      Respond to request &rarr;
                    </Link>
                  </div>

                  <div className="p-3 bg-ivory-100 rounded-xl border border-sage-200 text-xs space-y-1">
                    <div className="flex items-center justify-between text-charcoal-900 font-semibold">
                      <span>Message Received</span>
                      <span className="text-[10px] text-charcoal-400">2h ago</span>
                    </div>
                    <p className="text-charcoal-600">
                      <strong>Vikram Joshi:</strong> &ldquo;Can we meet at the KSIT canteen around 1:30 PM?&rdquo;
                    </p>
                    <Link to="/messages" className="text-forest-800 font-bold hover:underline inline-block pt-1">
                      Reply in Chat &rarr;
                    </Link>
                  </div>
                </div>
              </div>

              {/* Handover Safety Card */}
              <div className="bg-sage-50 p-5 rounded-2xl border border-sage-200 text-xs text-forest-900 space-y-2">
                <span className="font-bold uppercase tracking-wider block text-forest-800">
                  Campus Quick Tip
                </span>
                <p className="text-charcoal-600 leading-relaxed">
                  Make sure to verify book physical condition together before confirming an exchange in the ALMANAK portal.
                </p>
              </div>

            </div>

          </div>

        </div>
      </div>
    </Layout>
  );
};
