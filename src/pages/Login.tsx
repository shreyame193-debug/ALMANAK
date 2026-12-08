import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { BookOpen, LogIn, Mail, Lock, ShieldCheck, GraduationCap } from 'lucide-react';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please provide your college email and password.');
      return;
    }

    setIsLoading(true);
    // In Phase 1 & 2 before Supabase is connected:
    setTimeout(() => {
      setIsLoading(false);
      // Navigate to dashboard
      navigate('/dashboard');
    }, 1000);
  };

  return (
    <Layout showFooter={false}>
      <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-hero-pattern">
        <div className="max-w-md w-full space-y-6 bg-white p-8 sm:p-10 rounded-3xl border border-sage-200 shadow-book text-left">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-forest-800 text-gold-400 flex items-center justify-center mx-auto shadow-sm">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
              Welcome Back to ALMANAK
            </h2>
            <p className="text-xs text-charcoal-500">
              Sign in with your campus account to manage books & exchanges
            </p>
          </div>

          {/* Campus Notice */}
          <div className="p-3 bg-forest-50 border border-forest-100 rounded-xl flex items-center gap-2.5 text-xs text-forest-900">
            <GraduationCap className="w-4 h-4 text-forest-700 shrink-0" />
            <span>Initially configured for the <strong>KSIT</strong> student community.</span>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="College Email"
              type="email"
              placeholder="e.g. yourname.dept@ksit.edu.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-charcoal-600">
                <input type="checkbox" className="rounded border-sage-300 text-forest-800 focus:ring-forest-700" />
                <span>Remember me</span>
              </label>

              <a href="#" className="font-medium text-forest-800 hover:underline">
                Forgot password?
              </a>
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              isLoading={isLoading}
              leftIcon={<LogIn className="w-4 h-4" />}
            >
              Sign In
            </Button>
          </form>

          <div className="pt-4 border-t border-sage-100 text-center text-xs text-charcoal-500 space-y-3">
            <p>
              Don&apos;t have an account yet?{' '}
              <Link to="/register" className="font-bold text-forest-800 hover:underline">
                Register as a Student
              </Link>
            </p>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-charcoal-400">
              <ShieldCheck className="w-3.5 h-3.5 text-forest-700" />
              <span>Campus verification enabled</span>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
};
