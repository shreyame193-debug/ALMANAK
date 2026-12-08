import { Book } from '@/types';

const STORAGE_KEY = 'almanak_campus_books_v2';
const EVENT_NAME = 'almanak_books_state_changed';

// Initial rich curated catalog with approved books and realistic pending submissions
const SEED_BOOKS: Book[] = [
  // 1. ACADEMICS
  {
    id: 'acad-1',
    owner_id: 'user-ksit-1',
    title: 'Operating System Concepts (Silberschatz)',
    author: 'Abraham Silberschatz, Peter B. Galvin',
    isbn: '978-1118063330',
    edition: '10th Global Edition',
    category_name: 'Computer Science',
    genre: 'academics',
    condition: 'very_good',
    exchange_type: 'exchange',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-14T10:30:00Z',
    description: 'Essential textbook for 4th sem CSE VTU syllabus. Highlighted in pencil only, clean spine, all pages intact.',
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-1',
      email: 'rohit.cse@ksit.edu.in',
      full_name: 'Rohit Sharma',
      department: 'Computer Science & Engg',
      year_of_study: 3,
      student_id: '1KS22CS089',
      is_verified: true,
      created_at: '2026-01-10',
    },
  },
  {
    id: 'acad-2',
    owner_id: 'user-ksit-3',
    title: 'GATE 2026 Computer Science & IT Handbook',
    author: 'Made Easy Publications',
    isbn: '978-9386345112',
    edition: '2026 Edition',
    category_name: 'Competitive Exams',
    genre: 'academics',
    condition: 'good',
    exchange_type: 'exchange',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-15T12:00:00Z',
    description: 'Formula handbook and past 15 years solved questions. Highly useful for GATE and technical placements.',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-3',
      email: 'vikram.ise@ksit.edu.in',
      full_name: 'Vikram Joshi',
      department: 'Information Science & Engg',
      year_of_study: 4,
      student_id: '1KS21IS045',
      is_verified: true,
      created_at: '2026-01-15',
    },
  },

  // 2. MANGA & GRAPHIC NOVELS
  {
    id: 'manga-1',
    owner_id: 'user-ksit-4',
    title: 'Death Note: Black Edition, Vol. 1',
    author: 'Tsugumi Ohba & Takeshi Obata',
    isbn: '978-1421539645',
    edition: 'Collector Omnibus (Vol 1-2)',
    category_name: 'Arts',
    genre: 'manga',
    condition: 'like_new',
    exchange_type: 'borrow',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-16T14:15:00Z',
    description: 'The iconic psychological battle of wits between Light Yagami and L. Stunning black edge trim, immaculate condition.',
    created_at: new Date(Date.now() - 3600000 * 18).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-4',
      email: 'priya.ai@ksit.edu.in',
      full_name: 'Priya Sundaram',
      department: 'AIML',
      year_of_study: 2,
      student_id: '1KS23AI023',
      is_verified: true,
      created_at: '2026-02-10',
    },
  },
  {
    id: 'manga-2',
    owner_id: 'user-ksit-2',
    title: 'Monster: The Perfect Edition, Vol. 1',
    author: 'Naoki Urasawa',
    isbn: '978-1421569062',
    edition: 'Deluxe Perfect Edition',
    category_name: 'Arts',
    genre: 'manga',
    condition: 'new',
    exchange_type: 'exchange',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-16T15:00:00Z',
    description: 'A masterpiece suspense thriller set in Germany. Dr. Kenzo Tenma saves a boy who grows into an unthinkable prodigy.',
    created_at: new Date(Date.now() - 3600000 * 10).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1569317002804-ab77bcf1bce4?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-2',
      email: 'ananya.ece@ksit.edu.in',
      full_name: 'Ananya Rao',
      department: 'Electronics & Comm Engg',
      year_of_study: 4,
      student_id: '1KS21EC012',
      is_verified: true,
      created_at: '2026-02-01',
    },
  },

  // 3. FICTION & LITERATURE
  {
    id: 'fict-1',
    owner_id: 'user-ksit-5',
    title: 'The Secret History',
    author: 'Donna Tartt',
    isbn: '978-1400031702',
    edition: 'Vintage Contemporaries',
    category_name: 'Fiction',
    genre: 'fiction',
    condition: 'very_good',
    exchange_type: 'exchange',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-17T09:00:00Z',
    description: 'The defining Dark Academia novel. Under the influence of a charismatic classics professor, a group of eccentric misfits discovers a way of thinking that is both thrilling and dangerous.',
    created_at: new Date(Date.now() - 3600000 * 30).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-5',
      email: 'sneha.ise@ksit.edu.in',
      full_name: 'Sneha Kulkarni',
      department: 'Information Science',
      year_of_study: 4,
      student_id: '1KS21IS090',
      is_verified: true,
      created_at: '2026-02-05',
    },
  },
  {
    id: 'fict-2',
    owner_id: 'user-ksit-6',
    title: 'Norwegian Wood',
    author: 'Haruki Murakami',
    isbn: '978-0375704024',
    edition: 'Vintage International',
    category_name: 'Fiction',
    genre: 'fiction',
    condition: 'like_new',
    exchange_type: 'borrow',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-17T11:20:00Z',
    description: 'A nostalgic, poignant story of student loss, intimacy, and music in late-1960s Tokyo.',
    created_at: new Date(Date.now() - 3600000 * 14).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-6',
      email: 'karthik.me@ksit.edu.in',
      full_name: 'Karthik N',
      department: 'Mechanical Engg',
      year_of_study: 3,
      student_id: '1KS22ME034',
      is_verified: true,
      created_at: '2026-01-20',
    },
  },

  // 4. MYSTERY & NOIR
  {
    id: 'myst-1',
    owner_id: 'user-ksit-1',
    title: 'The Name of the Rose',
    author: 'Umberto Eco',
    isbn: '978-0544176560',
    edition: 'Harvest Book Special Edition',
    category_name: 'Literature',
    genre: 'mystery',
    condition: 'very_good',
    exchange_type: 'exchange',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-17T16:00:00Z',
    description: 'Medieval abbey murders, forbidden books in a labyrinthine monastery library, and Franciscan friar William of Baskerville unraveling secrets.',
    created_at: new Date(Date.now() - 3600000 * 8).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-1',
      email: 'rohit.cse@ksit.edu.in',
      full_name: 'Rohit Sharma',
      department: 'Computer Science & Engg',
      year_of_study: 3,
      student_id: '1KS22CS089',
      is_verified: true,
      created_at: '2026-01-10',
    },
  },
  {
    id: 'myst-2',
    owner_id: 'user-ksit-4',
    title: 'The Hound of the Baskervilles',
    author: 'Sir Arthur Conan Doyle',
    isbn: '978-0141040318',
    edition: 'Penguin Classics Clothbound',
    category_name: 'Literature',
    genre: 'mystery',
    condition: 'like_new',
    exchange_type: 'giveaway',
    is_available: true,
    approval_status: 'approved',
    reviewed_by: 'Head Librarian Sharma',
    reviewed_at: '2026-02-17T18:00:00Z',
    description: 'Sherlock Holmes faces the ghostly beast upon the foggy Devonshire moors. Beautiful clothbound edition.',
    created_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-4',
      email: 'priya.ai@ksit.edu.in',
      full_name: 'Priya Sundaram',
      department: 'AIML',
      year_of_study: 2,
      student_id: '1KS23AI023',
      is_verified: true,
      created_at: '2026-02-10',
    },
  },

  // 5. PENDING REVIEW BOOKS (Ready for Librarian Audit in Admin Portal!)
  {
    id: 'pending-1',
    owner_id: 'user-ksit-2',
    title: 'Introduction to Algorithms (CLRS)',
    author: 'Thomas H. Cormen, Charles E. Leiserson',
    isbn: '978-0262033848',
    edition: '3rd Edition',
    category_name: 'Computer Science',
    genre: 'academics',
    condition: 'good',
    exchange_type: 'exchange',
    is_available: true,
    approval_status: 'pending_review',
    description: 'Submitted 1 hour ago by student. The bible of algorithms. Minor highlighting on dynamic programming chapters.',
    created_at: new Date(Date.now() - 3600000 * 1).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1532012164546-f432f2e3777f?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-2',
      email: 'ananya.ece@ksit.edu.in',
      full_name: 'Ananya Rao',
      department: 'Electronics & Comm Engg',
      year_of_study: 4,
      student_id: '1KS21EC012',
      is_verified: true,
      created_at: '2026-02-01',
    },
  },
  {
    id: 'pending-2',
    owner_id: 'user-ksit-6',
    title: 'Chainsaw Man, Vol. 1',
    author: 'Tatsuki Fujimoto',
    isbn: '978-1974709939',
    edition: '1st Shonen Jump Print',
    category_name: 'Arts',
    genre: 'manga',
    condition: 'like_new',
    exchange_type: 'exchange',
    is_available: true,
    approval_status: 'pending_review',
    description: 'Submitted 2 hours ago. Mint condition manga volume. Looking to trade for Jujutsu Kaisen or Berserk.',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-6',
      email: 'karthik.me@ksit.edu.in',
      full_name: 'Karthik N',
      department: 'Mechanical Engg',
      year_of_study: 3,
      student_id: '1KS22ME034',
      is_verified: true,
      created_at: '2026-01-20',
    },
  },
  {
    id: 'pending-3',
    owner_id: 'user-ksit-3',
    title: 'And Then There Were None',
    author: 'Agatha Christie',
    isbn: '978-0062073488',
    edition: 'HarperCollins Masterpiece Ed.',
    category_name: 'Fiction',
    genre: 'mystery',
    condition: 'very_good',
    exchange_type: 'borrow',
    is_available: true,
    approval_status: 'pending_review',
    description: 'Ten strangers lured to an isolated island mansion. Unmarked pages, solid spine.',
    created_at: new Date(Date.now() - 3600000 * 3).toISOString(),
    primary_image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600',
    owner: {
      id: 'user-ksit-3',
      email: 'vikram.ise@ksit.edu.in',
      full_name: 'Vikram Joshi',
      department: 'Information Science & Engg',
      year_of_study: 4,
      student_id: '1KS21IS045',
      is_verified: true,
      created_at: '2026-01-15',
    },
  },
];

// Initialize storage safely
function initStorage(): Book[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_BOOKS));
      return SEED_BOOKS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_BOOKS));
      return SEED_BOOKS;
    }
    return parsed;
  } catch {
    return SEED_BOOKS;
  }
}

function saveBooks(books: Book[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: books }));
  } catch (err) {
    console.error('Failed to persist books to storage:', err);
  }
}

export const bookStore = {
  // Get all books
  getAllBooks(): Book[] {
    return initStorage();
  },

  // Get only approved books (for public library & explore)
  getApprovedBooks(): Book[] {
    return initStorage().filter((b) => b.approval_status === 'approved');
  },

  // Get books by genre (only approved)
  getApprovedByGenre(genre: string): Book[] {
    const books = this.getApprovedBooks();
    if (genre === 'all') return books;
    return books.filter((b) => b.genre === genre || b.category_name?.toLowerCase() === genre.toLowerCase());
  },

  // Get pending books (for admin queue)
  getPendingBooks(): Book[] {
    return initStorage().filter((b) => b.approval_status === 'pending_review');
  },

  // Get book by ID
  getBookById(id: string): Book | undefined {
    return initStorage().find((b) => b.id === id);
  },

  // Add a new book from student submission (defaults to pending_review)
  addBook(bookData: Omit<Book, 'id' | 'created_at' | 'approval_status'> & { id?: string }): Book {
    const books = initStorage();
    const newBook: Book = {
      ...bookData,
      id: bookData.id || `book-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      created_at: new Date().toISOString(),
      approval_status: 'pending_review', // ALWAYS requires admin audit
      is_available: true,
    };

    const updated = [newBook, ...books];
    saveBooks(updated);
    return newBook;
  },

  // Admin action: Approve
  approveBook(id: string, notes?: string): boolean {
    const books = initStorage();
    const target = books.find((b) => b.id === id);
    if (!target) return false;

    target.approval_status = 'approved';
    target.admin_notes = notes || 'Volume inspected and approved for campus circulation.';
    target.reviewed_by = 'Chief Campus Librarian';
    target.reviewed_at = new Date().toISOString();

    saveBooks([...books]);
    return true;
  },

  // Admin action: Reject
  rejectBook(id: string, reason: string): boolean {
    const books = initStorage();
    const target = books.find((b) => b.id === id);
    if (!target) return false;

    target.approval_status = 'rejected';
    target.admin_notes = reason || 'Book submission did not meet condition/verification criteria.';
    target.reviewed_by = 'Chief Campus Librarian';
    target.reviewed_at = new Date().toISOString();

    saveBooks([...books]);
    return true;
  },

  // Delete / withdraw listing
  deleteBook(id: string): boolean {
    const books = initStorage();
    const filtered = books.filter((b) => b.id !== id);
    saveBooks(filtered);
    return true;
  },

  // Subscribe to updates across components
  subscribe(callback: (books: Book[]) => void): () => void {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<Book[]>;
      callback(custom.detail || initStorage());
    };
    window.addEventListener(EVENT_NAME, handler);
    return () => window.removeEventListener(EVENT_NAME, handler);
  },
};
