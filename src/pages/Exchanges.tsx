import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { 
  CheckCircle2, 
  Calendar, 
  MessageSquare, 
  MapPin 
} from 'lucide-react';

export const Exchanges: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'received' | 'sent' | 'active' | 'completed'>('received');

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left space-y-6">
          
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-forest-700">
              Campus Transactions
            </span>
            <h1 className="font-serif text-3xl font-bold text-forest-950">
              Book Exchanges & Requests
            </h1>
            <p className="text-xs text-charcoal-500">
              Review incoming swap requests, manage active handovers, and coordinate with campus peers.
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-sage-200 gap-2 sm:gap-6 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('received')}
              className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors relative ${
                activeTab === 'received'
                  ? 'text-forest-900 border-b-2 border-forest-800'
                  : 'text-charcoal-500 hover:text-charcoal-800'
              }`}
            >
              Received Requests (1)
            </button>

            <button
              onClick={() => setActiveTab('sent')}
              className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors relative ${
                activeTab === 'sent'
                  ? 'text-forest-900 border-b-2 border-forest-800'
                  : 'text-charcoal-500 hover:text-charcoal-800'
              }`}
            >
              Sent Requests (0)
            </button>

            <button
              onClick={() => setActiveTab('active')}
              className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors relative ${
                activeTab === 'active'
                  ? 'text-forest-900 border-b-2 border-forest-800'
                  : 'text-charcoal-500 hover:text-charcoal-800'
              }`}
            >
              Active Handover (1)
            </button>

            <button
              onClick={() => setActiveTab('completed')}
              className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors relative ${
                activeTab === 'completed'
                  ? 'text-forest-900 border-b-2 border-forest-800'
                  : 'text-charcoal-500 hover:text-charcoal-800'
              }`}
            >
              Completed Exchanges (5)
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'received' && (
            <div className="space-y-4">
              <div className="bg-white p-6 rounded-2xl border border-sage-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-gold-500 animate-pulse" />
                    <span className="text-xs font-semibold text-charcoal-800">
                      Request received 15 mins ago
                    </span>
                  </div>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-gold-100 text-gold-800 font-semibold border border-gold-200">
                    Pending Decision
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-start pt-2">
                  <div className="w-16 h-22 rounded-lg bg-forest-900/5 shrink-0 overflow-hidden border border-sage-200">
                    <img
                      src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=200"
                      alt="book"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="space-y-1 text-left flex-grow">
                    <h3 className="font-serif font-bold text-base text-charcoal-900">
                      Operating System Concepts (Silberschatz)
                    </h3>
                    <p className="text-xs text-charcoal-500">
                      Requested by <strong className="text-charcoal-800">Ananya Rao</strong> (ECE, 4th Year)
                    </p>
                    <p className="text-xs text-charcoal-600 bg-ivory-100 p-3 rounded-xl border border-sage-200 mt-2">
                      &ldquo;Hi Rohit, I need this for my elective exam revision next week! Can I borrow it for 10 days? I can return it right at KSIT library.&rdquo;
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-sage-100 flex items-center justify-end gap-3">
                  <Button variant="outline" size="sm">
                    Decline
                  </Button>
                  <Button variant="primary" size="sm" rightIcon={<MessageSquare className="w-3.5 h-3.5" />}>
                    Accept & Open Chat
                  </Button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sent' && (
            <EmptyState
              title="No pending sent requests"
              description="Browse the book collection and send exchange requests to other campus readers."
              actionLabel="Explore Books"
              onAction={() => { window.location.href = '/explore'; }}
            />
          )}

          {activeTab === 'active' && (
            <div className="bg-white p-6 rounded-2xl border border-sage-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-forest-100 text-forest-800 font-semibold border border-forest-200">
                  Scheduled Meeting
                </span>
                <span className="text-xs text-charcoal-400">
                  Transaction #EX-2026-081
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="font-serif font-bold text-base text-charcoal-900">
                  GATE 2026 CS & IT Handbook
                </h3>
                <p className="text-xs text-charcoal-500">
                  Exchange partner: <strong>Vikram Joshi</strong> (ISE, 4th Year)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-forest-50 p-4 rounded-xl border border-forest-100">
                <div className="flex items-center gap-2 text-forest-900">
                  <Calendar className="w-4 h-4 text-forest-700" />
                  <span>Meeting: <strong>Today, 1:30 PM</strong></span>
                </div>
                <div className="flex items-center gap-2 text-forest-900">
                  <MapPin className="w-4 h-4 text-forest-700" />
                  <span>Location: <strong>KSIT Main Canteen Quadrangle</strong></span>
                </div>
              </div>

              <div className="pt-3 border-t border-sage-100 flex items-center justify-between">
                <Link to="/messages">
                  <Button variant="outline" size="sm" leftIcon={<MessageSquare className="w-3.5 h-3.5" />}>
                    Chat with Vikram
                  </Button>
                </Link>

                <Button variant="primary" size="sm" rightIcon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                  Mark Handover Completed
                </Button>
              </div>
            </div>
          )}

          {activeTab === 'completed' && (
            <div className="space-y-3">
              <div className="bg-white p-4 rounded-xl border border-sage-200 text-xs flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-charcoal-900">Clean Code (Uncle Bob)</h4>
                  <p className="text-charcoal-500">Exchanged with Priya Sundaram (AIML) • Completed on Feb 12, 2026</p>
                </div>
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                </span>
              </div>
            </div>
          )}

        </div>
      </div>
    </Layout>
  );
};
