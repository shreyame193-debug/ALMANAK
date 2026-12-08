import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminAuth } from '@/services/adminAuth';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { 
  ShieldCheck, 
  Lock, 
  ArrowRight, 
  Sparkles, 
  ArrowLeft,
  GraduationCap
} from 'lucide-react';

export const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!passcode) {
      setError('Please provide the librarian security passcode.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      const ok = adminAuth.login(passcode);
      setIsLoading(false);
      if (ok) {
        navigate('/admin');
      } else {
        setError('Invalid security passcode. Hint: Use "ksit-books-2026" or click Quick Access below.');
      }
    }, 600);
  };

  const handleDemoAccess = () => {
    adminAuth.loginDirectDemo();
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-[#F4EDE4] flex flex-col justify-between selection:bg-[#2C1810] selection:text-[#F4EDE4]">
      {/* Top Bar */}
      <header className="p-6 max-w-7xl mx-auto w-full flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-serif font-bold text-[#4A3B32] hover:text-[#2C1810] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Campus Library Front</span>
        </Link>
        <span className="text-[11px] font-mono tracking-widest text-[#7D6C59] uppercase">
          KSIT Central Library Archives
        </span>
      </header>

      {/* Main Card */}
      <main className="flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-[#EAE0D2]/70 backdrop-blur-md p-8 sm:p-10 rounded-3xl border border-[#CDBDA5] shadow-book text-center space-y-6">
          
          {/* Emblem */}
          <div className="w-16 h-16 rounded-2xl bg-[#2C1810] text-[#C4983A] flex items-center justify-center mx-auto shadow-md border border-[#442E1E]">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DDD0BD] border border-[#C4B08C] text-[10px] font-serif font-bold uppercase tracking-[0.2em] text-[#2C1810] mb-2">
              <GraduationCap className="w-3.5 h-3.5 text-[#C4983A]" />
              <span>Restricted Administration</span>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#1E1410] tracking-tight">
              Librarian Audit Portal
            </h1>
            <p className="text-xs text-[#574838] mt-2 font-sans leading-relaxed">
              Verify submitted volumes, audit physical conditions, and authorize campus circulation.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-[#FDF5F6] border border-[#D4909A] rounded-xl text-xs text-[#7D3645] font-sans text-left">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-left">
            <Input
              label="Librarian Passcode"
              type="password"
              placeholder="Enter passcode (e.g. ksit-books-2026)"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              leftIcon={<Lock className="w-4 h-4 text-[#7D6C59]" />}
              helperText="Authorizes admission to review student book submissions."
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4 text-[#C4983A]" />}
            >
              Sign In as Librarian
            </Button>
          </form>

          {/* Quick Demo Access */}
          <div className="pt-4 border-t border-[#CDBDA5]/80 space-y-3">
            <div className="text-[11px] text-[#574838] font-sans">
              Looking for quick demonstration access?
            </div>
            <button
              onClick={handleDemoAccess}
              type="button"
              className="w-full py-2.5 px-4 rounded-xl bg-[#2C1810]/5 hover:bg-[#2C1810]/10 border border-[#C4B08C] text-xs font-serif font-bold text-[#2C1810] flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
            >
              <Sparkles className="w-4 h-4 text-[#C4983A]" />
              <span>One-Click Demo Entrance (Head Librarian)</span>
            </button>
          </div>

          <div className="text-[10px] text-[#7D6C59] font-sans pt-2">
            Every submission requires librarian validation before public listing.
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="p-6 text-center text-xs text-[#7D6C59] font-sans">
        ALMANAK Campus Library Governance · KSIT Academic Community
      </footer>
    </div>
  );
};
