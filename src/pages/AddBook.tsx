import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { 
  ScanLine, 
  UploadCloud, 
  X, 
  CheckCircle2, 
  Sparkles, 
  BookOpen, 
  Loader2
} from 'lucide-react';

const CATEGORIES = [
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

export const AddBook: React.FC = () => {
  const navigate = useNavigate();

  // Form states
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState('Computer Science');
  const [edition, setEdition] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publicationYear, setPublicationYear] = useState('');
  const [language, setLanguage] = useState('English');
  const [condition, setCondition] = useState('very_good');
  const [exchangeType, setExchangeType] = useState('exchange');
  const [description, setDescription] = useState('');

  // Image upload states
  const [imageFiles, setImageFiles] = useState<{ id: string; preview: string; name: string }[]>([]);
  
  // AI Scan state
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState<string>('');
  const [scanSuccess, setScanSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle local image file selection
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files).map((file) => ({
        id: Math.random().toString(),
        preview: URL.createObjectURL(file),
        name: file.name,
      }));
      setImageFiles((prev) => [...prev, ...filesArray]);
    }
  };

  const removeImage = (id: string) => {
    setImageFiles((prev) => prev.filter((img) => img.id !== id));
  };

  // Simulated AI Book Scanner workflow for Phase 1 & 2
  const handleAIScan = () => {
    setIsScanning(true);
    setScanSuccess(false);

    setScanStep('Preprocessing cover image with OpenCV (contrast enhancement & noise reduction)...');
    setTimeout(() => {
      setScanStep('Running OCR and text-region segmentation...');
      setTimeout(() => {
        setScanStep('Extracting book title, author, and edition metadata...');
        setTimeout(() => {
          // Prefill extracted information
          setTitle('Database System Concepts');
          setAuthor('Abraham Silberschatz, Henry F. Korth, S. Sudarshan');
          setIsbn('978-0078022159');
          setCategory('Computer Science');
          setEdition('7th Edition');
          setPublisher('McGraw-Hill Education');
          setPublicationYear('2019');
          setDescription('Standard database textbook for VTU CSE 5th sem. Covers relational model, SQL, transactions, and indexing.');
          
          setIsScanning(false);
          setScanSuccess(true);
        }, 800);
      }, 900);
    }, 900);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !author) {
      alert('Please fill in at least the Title and Author.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      alert('Book listed successfully! In Phase 3 & 5, this will be saved directly into your Supabase database.');
      navigate('/explore');
    }, 1200);
  };

  return (
    <Layout>
      <div className="bg-ivory-100 min-h-screen py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header */}
          <div className="text-left mb-8 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-forest-700">
              Campus Sharing
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-forest-950">
              Share a Book with Campus Peers
            </h1>
            <p className="text-sm text-charcoal-600 max-w-xl">
              List academic textbooks, competitive exam materials, novels, or self-help books. Give your books another reader.
            </p>
          </div>

          {/* AI Book Scanner Banner */}
          <div className="mb-8 bg-gradient-to-r from-forest-900 to-forest-800 text-white rounded-3xl p-6 sm:p-8 shadow-book border border-forest-700 text-left relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gold-400/10 blur-2xl pointer-events-none" />
            
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-lg">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-800 border border-gold-400/40 text-[11px] font-semibold text-gold-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI-Assisted Book Identification</span>
                </div>
                <h3 className="font-serif text-2xl font-bold text-ivory-100">
                  Scan Your Book Cover with AI
                </h3>
                <p className="text-xs sm:text-sm text-sage-300 leading-relaxed">
                  Save time typing! Upload or snap a cover photo. Our OpenCV & OCR pipeline automatically extracts the book title, author, and edition.
                </p>
              </div>

              <div className="shrink-0">
                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  onClick={handleAIScan}
                  disabled={isScanning}
                  leftIcon={isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanLine className="w-4 h-4" />}
                >
                  {isScanning ? 'Analyzing Cover...' : 'Try AI Auto-Fill'}
                </Button>
              </div>
            </div>

            {/* Scanning Progress feedback */}
            {isScanning && (
              <div className="mt-4 pt-4 border-t border-forest-700/80 flex items-center gap-3 text-xs text-gold-300 animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{scanStep}</span>
              </div>
            )}

            {scanSuccess && (
              <div className="mt-4 pt-4 border-t border-forest-700/80 flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>AI successfully extracted book details! Review and adjust the form fields below before saving.</span>
              </div>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8 text-left">
            
            {/* 1. Images Upload Section */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sage-200 shadow-sm space-y-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-charcoal-900">
                  1. Book Cover & Photos
                </h3>
                <p className="text-xs text-charcoal-500">
                  Upload clear photos of the front cover and spine. Clear covers help students verify the edition.
                </p>
              </div>

              {/* Upload Dropzone */}
              <div className="border-2 border-dashed border-sage-300 hover:border-forest-700 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-ivory-50 group">
                <label className="cursor-pointer flex flex-col items-center justify-center space-y-2">
                  <div className="w-12 h-12 rounded-xl bg-forest-50 text-forest-800 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-forest-900">Click to upload photos</span>
                    <span className="text-xs text-charcoal-500 block">PNG, JPG, WEBP up to 10MB</span>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Uploaded Previews */}
              {imageFiles.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                  {imageFiles.map((img, index) => (
                    <div key={img.id} className="relative aspect-[3/4] rounded-xl overflow-hidden border border-sage-200 group">
                      <img src={img.preview} alt="preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(img.id)}
                        className="absolute top-2 right-2 p-1 rounded-full bg-charcoal-900/70 text-white hover:bg-rose-600 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      {index === 0 && (
                        <span className="absolute bottom-2 left-2 text-[10px] bg-forest-800 text-white font-semibold px-2 py-0.5 rounded-md">
                          Primary Cover
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Primary Book Details */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sage-200 shadow-sm space-y-5">
              <div>
                <h3 className="font-serif text-lg font-bold text-charcoal-900">
                  2. Essential Information
                </h3>
                <p className="text-xs text-charcoal-500">
                  Basic book details for discovery and cataloging.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <Input
                    label="Book Title *"
                    placeholder="e.g. Operating System Concepts"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Input
                    label="Author(s) *"
                    placeholder="e.g. Abraham Silberschatz, Peter Galvin"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Input
                    label="ISBN / Barcode (Optional)"
                    placeholder="e.g. 978-1118063330"
                    value={isbn}
                    onChange={(e) => setIsbn(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white border border-sage-300 rounded-xl px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Input
                    label="Edition"
                    placeholder="e.g. 10th Edition, Global Edition"
                    value={edition}
                    onChange={(e) => setEdition(e.target.value)}
                  />
                </div>

                <div>
                  <Input
                    label="Publisher"
                    placeholder="e.g. Wiley, Pearson, Penguin"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                  />
                </div>

                <div>
                  <Input
                    label="Publication Year"
                    placeholder="e.g. 2021"
                    value={publicationYear}
                    onChange={(e) => setPublicationYear(e.target.value)}
                  />
                </div>

                <div>
                  <Input
                    label="Language"
                    placeholder="e.g. English, Kannada, Hindi"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* 3. Condition & Exchange Type */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sage-200 shadow-sm space-y-5">
              <div>
                <h3 className="font-serif text-lg font-bold text-charcoal-900">
                  3. Book Condition & Sharing Terms
                </h3>
                <p className="text-xs text-charcoal-500">
                  Be honest about book condition to maintain campus trust.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                    Book Condition *
                  </label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full bg-white border border-sage-300 rounded-xl px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                  >
                    <option value="new">Brand New (Unused, flawless)</option>
                    <option value="like_new">Like New (Mint condition, no marks)</option>
                    <option value="very_good">Very Good (Light use, no highlights)</option>
                    <option value="good">Good (Clean pages, minor pencil notes)</option>
                    <option value="fair">Fair (Noticeable wear, highlighted)</option>
                    <option value="poor">Well-Used (Dog-eared or worn cover)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                    Exchange Type *
                  </label>
                  <select
                    value={exchangeType}
                    onChange={(e) => setExchangeType(e.target.value)}
                    className="w-full bg-white border border-sage-300 rounded-xl px-3.5 py-2.5 text-sm text-charcoal-900 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                  >
                    <option value="exchange">Exchange (Swap for another book)</option>
                    <option value="borrow">Temporary Borrow / Lend</option>
                    <option value="giveaway">Free Campus Giveaway</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                    Condition Notes & Description
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide details about pen markings, pencil highlights, missing CD/keys, or specific books you are hoping to trade for..."
                    className="w-full p-3.5 rounded-xl border border-sage-300 text-sm text-charcoal-900 placeholder-charcoal-400 focus:outline-none focus:ring-2 focus:ring-forest-700/20 focus:border-forest-700"
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-4 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={() => navigate(-1)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                rightIcon={<BookOpen className="w-4 h-4 text-gold-400" />}
              >
                Publish Book Listing
              </Button>
            </div>

          </form>

        </div>
      </div>
    </Layout>
  );
};
