import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { 
  BookOpen, 
  User, 
  Mail, 
  Lock, 
  Hash, 
  GraduationCap, 
  ShieldCheck, 
  Sparkles
} from 'lucide-react';

const DEPARTMENTS = [
  'Computer Science & Engineering',
  'Information Science & Engineering',
  'Electronics & Communication Engineering',
  'Artificial Intelligence & Machine Learning (AIML)',
  'Artificial Intelligence & Data Science (AIDS)',
  'Mechanical Engineering',
  'Civil Engineering',
  'Computer Science & Design',
  'Basic Sciences / 1st Year',
  'MBA / Management',
];

export const Register: React.FC = () => {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [yearOfStudy, setYearOfStudy] = useState('3');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName || !email || !studentId || !password || !confirmPassword) {
      setError('Please fill in all required registration fields.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (!agreeTerms) {
      setError('You must agree to the Campus Community Code of Conduct.');
      return;
    }

    setIsLoading(true);
    // In Phase 1 & 2 before Supabase is connected:
    setTimeout(() => {
      setIsLoading(false);
      navigate('/dashboard');
    }, 1200);
  };

  return (
    <Layout showFooter={false}>
      <div className="min-h-[90vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-hero-pattern">
        <div className="max-w-xl w-full space-y-6 bg-white p-8 sm:p-10 rounded-3xl border border-sage-200 shadow-book text-left">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-forest-800 text-gold-400 flex items-center justify-center mx-auto shadow-sm">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-forest-950">
              Join ALMANAK
            </h2>
            <p className="text-xs text-charcoal-500">
              Create your campus book sharing account and connect with peers
            </p>
          </div>

          {/* Campus Notice */}
          <div className="p-3 bg-forest-50 border border-forest-100 rounded-xl flex items-center gap-2.5 text-xs text-forest-900">
            <GraduationCap className="w-4 h-4 text-forest-700 shrink-0" />
            <span>Dedicated initially to <strong>KSIT</strong> students. Use your official college ID.</span>
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Full Name *"
                  placeholder="e.g. Rohit Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  leftIcon={<User className="w-4 h-4" />}
                  required
                />
              </div>

              <div>
                <Input
                  label="College Email *"
                  type="email"
                  placeholder="e.g. rohit.cse@ksit.edu.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                />
              </div>

              <div>
                <Input
                  label="Student USN / Roll No. *"
                  placeholder="e.g. 1KS22CS089"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  leftIcon={<Hash className="w-4 h-4" />}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                  Department *
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-white border border-sage-300 rounded-xl px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                  Year of Study *
                </label>
                <select
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value)}
                  className="w-full bg-white border border-sage-300 rounded-xl px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                >
                  <option value="1">1st Year (Freshman)</option>
                  <option value="2">2nd Year (Sophomore)</option>
                  <option value="3">3rd Year (Pre-Final)</option>
                  <option value="4">4th Year (Final Year)</option>
                </select>
              </div>

              <div>
                <Input
                  label="Password *"
                  type="password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                  required
                />
              </div>

              <div>
                <Input
                  label="Confirm Password *"
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  leftIcon={<Lock className="w-4 h-4" />}
                  required
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-charcoal-600">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="rounded border-sage-300 text-forest-800 focus:ring-forest-700 mt-0.5"
                />
                <span>
                  I agree to ALMANAK&apos;s campus exchange rules, zero-commercial policy, and agree to handle college peer books with utmost care.
                </span>
              </label>
            </div>

            <Button
              type="submit"
              variant="accent"
              fullWidth
              size="lg"
              isLoading={isLoading}
              rightIcon={<Sparkles className="w-4 h-4 text-charcoal-900" />}
            >
              Complete Registration
            </Button>
          </form>

          <div className="pt-4 border-t border-sage-100 text-center text-xs text-charcoal-500 space-y-3">
            <p>
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-forest-800 hover:underline">
                Sign In
              </Link>
            </p>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-charcoal-400">
              <ShieldCheck className="w-3.5 h-3.5 text-forest-700" />
              <span>Campus student verification on registration</span>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
};
