export type BookCondition = 'new' | 'like_new' | 'very_good' | 'good' | 'fair' | 'poor';

export type ExchangeType = 'exchange' | 'borrow' | 'giveaway';

export type ExchangeStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'scheduled' | 'completed';

export type BookApprovalStatus = 'pending_review' | 'approved' | 'rejected';

export type Genre =
  | 'manga'
  | 'fiction'
  | 'mystery'
  | 'academics'
  | 'self-help'
  | 'non-fiction'
  | 'literature'
  | 'science'
  | 'arts'
  | 'other';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  student_id?: string;
  college_name?: string;
  department?: string;
  year_of_study?: number | string;
  bio?: string;
  avatar_url?: string;
  is_verified?: boolean;
  is_admin?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface BookCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  book_count?: number;
  genre?: Genre;
}

export interface BookImage {
  id: string;
  book_id: string;
  image_url: string;
  is_primary: boolean;
  created_at: string;
}

export interface Book {
  id: string;
  owner_id: string;
  title: string;
  author: string;
  isbn?: string;
  category_id?: string;
  category?: BookCategory;
  category_name?: string;
  genre?: Genre;
  description?: string;
  edition?: string;
  publisher?: string;
  publication_year?: number;
  language?: string;
  condition: BookCondition;
  exchange_type: ExchangeType;
  is_available: boolean;
  approval_status?: BookApprovalStatus;
  admin_notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  view_count?: number;
  created_at: string;
  updated_at?: string;
  images?: BookImage[];
  primary_image_url?: string;
  owner?: Profile;
}

export interface ExchangeRequest {
  id: string;
  book_id: string;
  requester_id: string;
  owner_id: string;
  status: ExchangeStatus;
  message?: string;
  offered_book_id?: string;
  created_at: string;
  updated_at?: string;
  book?: Book;
  requester?: Profile;
  owner?: Profile;
}

export interface ExchangeTransaction {
  id: string;
  request_id: string;
  status: ExchangeStatus;
  scheduled_date?: string;
  scheduled_location?: string;
  notes?: string;
  completed_at?: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  exchange_id?: string;
  created_at: string;
  updated_at: string;
  last_message?: string;
  last_message_at?: string;
  unread_count?: number;
  participants?: Profile[];
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: Profile;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'request_new' | 'request_accepted' | 'request_rejected' | 'message_new' | 'exchange_scheduled' | 'exchange_completed' | 'book_approved' | 'book_rejected' | 'system';
  is_read: boolean;
  link_url?: string;
  created_at: string;
}

export interface AdminStats {
  pendingReviews: number;
  totalBooks: number;
  totalUsers: number;
  totalExchanges: number;
  approvedToday: number;
  rejectedToday: number;
}

export interface GenreTheme {
  id: Genre;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  colors: {
    primary: string;
    primaryLight: string;
    primaryDark: string;
    secondary: string;
    background: string;
    backgroundAlt: string;
    accent: string;
    accentLight: string;
    text: string;
    textMuted: string;
    border: string;
    borderLight: string;
    cardBg: string;
    badgeBg: string;
    badgeText: string;
  };
  cssClasses: {
    heroBg: string;
    heroText: string;
    cardBorder: string;
    cardHover: string;
    buttonPrimary: string;
    buttonOutline: string;
    badge: string;
    sectionBg: string;
    accentBorder: string;
  };
}
