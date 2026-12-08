import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Heart, ShieldCheck, Sparkles, GraduationCap } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-forest-950 text-sage-300 border-t border-forest-900 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">

          {/* Brand & Purpose */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-forest-800 text-gold-400 flex items-center justify-center border border-forest-700 shadow-sm">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="font-display text-2xl font-bold text-ivory-100 tracking-tight" style={{ fontVariant: 'small-caps' }}>
                Almanak
              </span>
            </div>

            <p className="text-sm text-sage-300 leading-relaxed max-w-sm font-sans">
              <strong className="text-ivory-200 font-semibold">Every Book Deserves Another Reader.</strong>
              <br />
              A student-driven book discovery and exchange network — connecting campus readers, reducing education costs, and recirculating knowledge between generations of scholars.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-forest-900/80 border border-forest-800 text-xs text-sage-300 font-sans">
              <GraduationCap className="w-4 h-4 text-gold-400" />
              <span>Dedicated to the <strong>KSIT</strong> campus community</span>
            </div>
          </div>

          {/* Column 1: Explore */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-ivory-100 uppercase tracking-widest">
              Explore Books
            </h4>
            <ul className="space-y-2 text-xs font-sans">
              <li>
                <Link to="/explore?category=Computer+Science" className="text-sage-400 hover:text-gold-400 transition-colors">
                  Computer Science & IT
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Engineering" className="text-sage-400 hover:text-gold-400 transition-colors">
                  Engineering & Tech
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Competitive+Exams" className="text-sage-400 hover:text-gold-400 transition-colors">
                  Competitive Exams (GATE, GRE)
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Fiction" className="text-sage-400 hover:text-gold-400 transition-colors">
                  Fiction & Novels
                </Link>
              </li>
              <li>
                <Link to="/explore?category=Self+Help" className="text-sage-400 hover:text-gold-400 transition-colors">
                  Self-Help & Growth
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2 */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-ivory-100 uppercase tracking-widest">
              Platform
            </h4>
            <ul className="space-y-2 text-xs font-sans">
              <li>
                <a href="#how-it-works" className="text-sage-400 hover:text-gold-400 transition-colors">
                  How Book Exchange Works
                </a>
              </li>
              <li>
                <Link to="/add-book" className="text-sage-400 hover:text-gold-400 transition-colors flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-gold-400" />
                  <span>AI Cover Scanner (OpenCV)</span>
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-sage-400 hover:text-gold-400 transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link to="/exchanges" className="text-sage-400 hover:text-gold-400 transition-colors">
                  Exchange Coordination & Chat
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 */}
          <div className="space-y-3">
            <h4 className="font-display font-bold text-sm text-ivory-100 uppercase tracking-widest">
              Campus Trust
            </h4>
            <ul className="space-y-2 text-xs font-sans">
              <li className="flex items-center gap-1.5 text-sage-400">
                <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
                <span>Verified Student Profiles</span>
              </li>
              <li className="text-sage-400">
                Safe Campus Handover Points
              </li>
              <li className="text-sage-400">
                Community Guidelines
              </li>
              <li className="text-sage-400">
                Zero Listing Fees
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-10 mt-12 border-t border-forest-900/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-sage-400 font-sans">
          <p>© {new Date().getFullYear()} ALMANAK. All rights reserved. KSIT Student Community Project.</p>
          <div className="flex items-center gap-2">
            <span>Built with care for students</span>
            <Heart className="w-3.5 h-3.5 text-burgundy-400 fill-burgundy-400" />
            <span>by campus readers</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
