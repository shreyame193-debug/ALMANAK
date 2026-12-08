import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import {
  BookOpen,
  Menu,
  X,
  PlusCircle,
  Compass,
  LogIn,
  Sparkles,
  GraduationCap
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Explore Books', path: '/explore' },
    { label: 'How It Works', path: '/#how-it-works' },
    { label: 'About', path: '/#about' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-ivory-100/92 backdrop-blur-md border-b border-sage-300/50 transition-all duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Logo & Campus Tag */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-11 h-11 rounded-xl bg-forest-800 text-gold-400 flex items-center justify-center shadow-warm group-hover:bg-forest-900 group-hover:scale-105 transition-all">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="text-left">
                <span className="font-display text-2xl font-bold tracking-tight text-forest-950 group-hover:text-forest-800 transition-colors" style={{ fontVariant: 'small-caps' }}>
                  Almanak
                </span>
                <span className="block text-[10px] uppercase font-semibold tracking-[0.2em] text-forest-600/80 -mt-0.5 font-sans">
                  Book Exchange
                </span>
              </div>
            </Link>

            {/* Campus Edition Badge */}
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage-100 border border-sage-300 text-[11px] font-medium text-forest-800 ml-2">
              <GraduationCap className="w-3.5 h-3.5 text-forest-600" />
              <span>KSIT Campus</span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              const isAnchor = link.path.startsWith('/#');

              return isAnchor ? (
                <a
                  key={link.path}
                  href={link.path.replace('/', '')}
                  className="text-sm font-medium text-charcoal-500 hover:text-forest-800 transition-colors"
                >
                  {link.label}
                </a>
              ) : (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`text-sm font-medium transition-colors relative py-1 ${
                    active
                      ? 'text-forest-800 font-semibold'
                      : 'text-charcoal-500 hover:text-forest-800'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold-400 rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Auth / Action Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/explore">
              <Button variant="ghost" size="sm" leftIcon={<Compass className="w-4 h-4" />}>
                Browse
              </Button>
            </Link>

            <Link to="/login">
              <Button variant="outline" size="sm" leftIcon={<LogIn className="w-4 h-4" />}>
                Login
              </Button>
            </Link>

            <Link to="/add-book">
              <Button variant="primary" size="sm" leftIcon={<PlusCircle className="w-4 h-4 text-gold-400" />}>
                Share a Book
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <Link to="/add-book">
              <Button variant="primary" size="sm" className="px-3 py-1.5 text-xs">
                <PlusCircle className="w-3.5 h-3.5 text-gold-400 mr-1" />
                Share
              </Button>
            </Link>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-charcoal-700 hover:text-forest-800 hover:bg-sage-100 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-sage-300/50 bg-ivory-100/98 px-5 pt-3 pb-6 space-y-4 shadow-warm animate-in slide-in-from-top duration-200">
          <div className="flex items-center gap-2 py-2 px-1 text-xs font-semibold text-forest-800 bg-sage-100 rounded-lg">
            <GraduationCap className="w-4 h-4 text-forest-600 ml-2" />
            <span>KSIT Campus Community Edition</span>
          </div>

          <div className="flex flex-col space-y-2">
            {navLinks.map((link) => (
              <a
                key={link.path}
                href={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive(link.path)
                    ? 'bg-forest-100 text-forest-900 font-semibold'
                    : 'text-charcoal-500 hover:bg-sage-100'
                }`}
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-sage-200 flex flex-col gap-2.5">
            <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="outline" fullWidth size="md" leftIcon={<LogIn className="w-4 h-4" />}>
                Student Login
              </Button>
            </Link>
            <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
              <Button variant="accent" fullWidth size="md" leftIcon={<Sparkles className="w-4 h-4 text-forest-900" />}>
                Get Started (Register)
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
