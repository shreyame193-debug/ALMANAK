import React, { useState } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { 
  ShieldCheck, 
  CheckCircle2, 
  Edit3, 
  BookOpen, 
  Repeat, 
  Save
} from 'lucide-react';

export const Profile: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('Rohit Sharma');
  const [bio, setBio] = useState('Pre-final year CSE student at KSIT. Passionate about computer systems, Linux, and backend architectures. Always looking to exchange engineering textbooks and good non-fiction.');
  const [yearOfStudy, setYearOfStudy] = useState('3');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setIsEditing(false);
    }, 800);
  };

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 text-left">
          
          {/* Header */}
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-forest-700">
              Campus Profile
            </span>
            <h1 className="font-serif text-3xl font-bold text-forest-950">
              Student Profile & Verification
            </h1>
          </div>

          {/* Profile Card */}
          <div className="bg-white rounded-3xl border border-sage-200 p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-sage-100">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-forest-800 text-gold-400 flex items-center justify-center font-bold text-2xl shadow-sm">
                  RS
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-2xl font-bold text-charcoal-900">
                      {fullName}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-forest-100 text-forest-800 px-2.5 py-0.5 rounded-full border border-forest-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-forest-700" />
                      <span>Verified Student</span>
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-500 mt-0.5">
                    Computer Science & Engineering • KSIT Campus Community
                  </p>
                </div>
              </div>

              <div>
                <Button
                  variant={isEditing ? 'ghost' : 'outline'}
                  size="sm"
                  onClick={() => setIsEditing(!isEditing)}
                  leftIcon={<Edit3 className="w-4 h-4" />}
                >
                  {isEditing ? 'Cancel Editing' : 'Edit Profile'}
                </Button>
              </div>
            </div>

            {/* Read / Edit Form */}
            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                      Year of Study
                    </label>
                    <select
                      value={yearOfStudy}
                      onChange={(e) => setYearOfStudy(e.target.value)}
                      className="w-full bg-white border border-sage-300 rounded-xl px-3.5 py-2.5 text-sm text-charcoal-900"
                    >
                      <option value="1">1st Year</option>
                      <option value="2">2nd Year</option>
                      <option value="3">3rd Year</option>
                      <option value="4">4th Year</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                      Bio & Reading Interests
                    </label>
                    <textarea
                      rows={4}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className="w-full p-3.5 rounded-xl border border-sage-300 text-sm focus:outline-none focus:ring-2 focus:ring-forest-700/20"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" variant="primary" size="md" isLoading={isSaving} leftIcon={<Save className="w-4 h-4" />}>
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-2">
                    Bio & Interests
                  </h4>
                  <p className="text-sm text-charcoal-700 bg-ivory-100 p-4 rounded-2xl border border-sage-200/70 leading-relaxed">
                    {bio}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-ivory-100 border border-sage-200/70">
                    <span className="text-[11px] font-semibold text-charcoal-400 uppercase block">College Email</span>
                    <span className="text-xs font-semibold text-charcoal-800 mt-1 block">rohit.cse@ksit.edu.in</span>
                  </div>
                  <div className="p-4 rounded-xl bg-ivory-100 border border-sage-200/70">
                    <span className="text-[11px] font-semibold text-charcoal-400 uppercase block">Student USN</span>
                    <span className="text-xs font-mono font-semibold text-charcoal-800 mt-1 block">1KS22CS089</span>
                  </div>
                  <div className="p-4 rounded-xl bg-ivory-100 border border-sage-200/70">
                    <span className="text-[11px] font-semibold text-charcoal-400 uppercase block">College Institution</span>
                    <span className="text-xs font-semibold text-charcoal-800 mt-1 block">KSIT, Bengaluru</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Stats & Trust Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-sage-200 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-forest-100 text-forest-800 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-bold text-forest-950 block">3 Books</span>
                <span className="text-xs text-charcoal-500">Currently Listed</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-sage-200 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center">
                <Repeat className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-bold text-forest-950 block">5 Exchanges</span>
                <span className="text-xs text-charcoal-500">Completed on Campus</span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-sage-200 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-bold text-forest-950 block">100% Trust</span>
                <span className="text-xs text-charcoal-500">KSIT Verified Student</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
};
