export type BookStatus = 'Pending Review' | 'Approved' | 'Rejected' | 'Removed';
export type BookAvailability = 'Available' | 'Currently Borrowed' | 'Reserved' | 'Exchanged';

export type StudentNavTab =
  | 'home'
  | 'discover'
  | 'my-books'
  | 'my-requests'
  | 'my-borrowings'
  | 'notifications'
  | 'profile';

export type AdminSidebarTab =
  | 'overview'
  | 'book-approvals'
  | 'all-books'
  | 'borrowing-records'
  | 'overdue'
  | 'students'
  | 'notifications'
  | 'reports'
  | 'settings';

export type LendingMode =
  | 'Borrow or Exchange'
  | 'Borrow Only'
  | 'Exchange Only'
  | 'Semester Loan'
  | 'Permanent Swap'
  | 'Study Circle Share';

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  genre: string;
  condition: string;
  availability: BookAvailability | string;
  originalImage: string;
  processedImage: string;
  status: BookStatus;
  uploadDate: string;
  student: string;
  studentEmail?: string;
  ownerId?: string;
  ownerAuthId?: string;
  ownerDepartment?: string;
  description: string;
  pickupZone?: string;
  lendingMode?: LendingMode;
  semesterTag?: string;
  adminNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  isbn?: string;
  isbn10?: string;
  isbn13?: string;
  publisher?: string;
  publishedDate?: string;
  pageCount?: number;
  language?: string;
  subjects?: string[];
  source?: string;
  externalId?: string;
  borrowAvailable?: boolean;
  exchangeAvailable?: boolean;
  isReported?: boolean;
  reportReason?: string;
  processingLog?: {
    detected: boolean;
    backgroundRemoved: boolean;
    perspectiveCorrected: boolean;
    cropped: boolean;
    enhanced: boolean;
    damagePreserved: boolean;
    confidence: string;
  };
  aspectRatio: string;
}

export interface UserSession {
  authUserId?: string;
  name: string;
  role: 'student' | 'admin';
  email: string;
  studentId?: string;
  department?: string;
  year?: string;
  semester?: string;
  arrears?: string;
  verified?: boolean;
}

export interface DbStudentAdminRecord {
  ctid: string;
  auth_user_id: string | null;
  email: string;
  has_valid_email: boolean;
  full_name: string;
  usn: string;
  department: string;
  semester: string;
  arrears: string;
  is_dropout: boolean;
  is_account_active: boolean;
  parent_name: string;
  parent_phone: string;
  account_linked_at: string | null;
}

export type ExchangeStatus =
  | 'Pending'
  | 'Accepted'
  | 'Active'
  | 'Returned'
  | 'Rejected'
  | 'Cancelled';

export interface ExchangeRequest {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookImage: string;
  ownerId?: string;
  ownerName: string;
  ownerEmail: string;
  ownerDepartment?: string;
  requesterId?: string;
  requesterName: string;
  requesterEmail: string;
  requesterDepartment?: string;
  requesterStudentId?: string;
  pickupZone: string;
  meetupLocation?: string;
  meetupInstructions?: string;
  preferredSlot?: string;
  exchangeType: 'Borrow' | 'Book Swap';
  note: string;
  status: ExchangeStatus;
  returnDeadline?: string;
  dueDate?: string;
  acceptedAt?: string;
  handedOverAt?: string;
  rejectedAt?: string;
  cancelledAt?: string;
  returnedAt?: string;
  rejectionReason?: string;
  overdueNotifiedAt?: string;
  pickupPin?: string;
  returnRequestedAt?: string;
  returnNote?: string;
  offeredBookTitle?: string;
  createdAt: string;
  createdAtIso: string;
  updatedAt?: string;
  completedAt?: string;
}

export type NotificationType =
  | 'approval'
  | 'exchange'
  | 'bounty'
  | 'announcement'
  | 'return'
  | 'borrow_request'
  | 'request_accepted'
  | 'request_rejected'
  | 'request_cancelled'
  | 'handover'
  | 'overdue'
  | 'book_submitted';

export interface CampusNotification {
  id: string;
  targetEmail: string; // 'ALL' | 'ADMIN' | student email
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: NotificationType;
  relatedRequestId?: string;
  relatedBookId?: string;
  linkView?: string;
  actorName?: string;
  actorEmail?: string;
  createdAt?: string;
}

// Legacy exports kept optional for unused route files
export interface ScholarProfile {
  id: string;
  name: string;
  email: string;
  studentId: string;
  department: string;
  year: string;
  verified: boolean;
  booksShared: number;
  booksBorrowed: number;
  joinedAt: string;
  favoriteNook?: string;
}

export interface CampusNook {
  id: string;
  name: string;
  building: string;
  floor: string;
  vibe: string;
  totalSeats: number;
  openSeats: number;
  hasHandoverLocker: boolean;
  lockerCodePrefix: string;
  hours: string;
  checkedInStudents: { name: string; status: string; since: string }[];
}

export interface BookBounty {
  id: string;
  title: string;
  authorOrSubject: string;
  genre: string;
  semesterOrDept: string;
  requestedBy: string;
  requesterEmail: string;
  rewardOffer: string;
  urgent: boolean;
  createdAt: string;
  status: 'Open' | 'Fulfilled';
  fulfilledBookId?: string;
}

export interface SalonComment {
  id: string;
  author: string;
  text: string;
  time: string;
}

export interface SalonPost {
  id: number;
  author: string;
  avatar: string;
  time: string;
  tag: 'Review' | 'Study Circle' | 'Exam Prep' | 'Book Swap';
  content: string;
  likes: number;
  likedByMe?: boolean;
  comments: SalonComment[];
  eventSpot?: string;
  rsvpCount?: number;
  rsvpedByMe?: boolean;
}

export interface CampusAnnouncement {
  id: string;
  title: string;
  message: string;
  category:
    | 'Book Drive'
    | 'Platform Notice'
    | 'Exam Week'
    | 'Exchange Meetup'
    | 'Reading Event';
  location: string;
  publishedBy: string;
  publishedAt: string;
  pinned: boolean;
}
