import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  BookItem,
  BookStatus,
  CampusNotification,
  ExchangeRequest,
  ExchangeStatus,
  NotificationType,
} from '@/types/campus';

const CONFIG_STORAGE_KEY = 'almanak_supabase_credentials';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface BookQueryOptions {
  genre?: string;
  search?: string;
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('placeholder')) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed.replace(/\/+$/, '');
  }
  return `https://${trimmed}.supabase.co`;
}

export function getStoredSupabaseConfig(): SupabaseConfig {
  const envUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL || '');
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (envUrl && envKey && !envKey.includes('placeholder')) {
    return { url: envUrl, anonKey: envKey };
  }

  try {
    const local = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (local) {
      const parsed = JSON.parse(local);
      const localUrl = normalizeSupabaseUrl(parsed.url || '');
      if (localUrl && parsed.anonKey) {
        return { url: localUrl, anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // ignore
  }

  return { url: envUrl, anonKey: envKey };
}

let activeClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const config = getStoredSupabaseConfig();
  if (!config.url || !config.anonKey || config.url.includes('placeholder')) {
    return null;
  }

  if (!activeClient) {
    try {
      activeClient = createClient(config.url, config.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      });
    } catch (e) {
      console.warn('Failed to initialize Supabase client:', e);
      return null;
    }
  }

  return activeClient;
}

function mapBookStatus(raw: string): BookStatus {
  if (raw === 'Approved' || raw === 'Pending Review' || raw === 'Rejected' || raw === 'Removed') {
    return raw;
  }
  return 'Pending Review';
}

function mapDbRowToBook(row: any): BookItem {
  const rawSubjects = row.subjects ?? row.subject;
  const subjects: string[] | undefined = Array.isArray(rawSubjects)
    ? rawSubjects
    : typeof rawSubjects === 'string' && rawSubjects.trim()
    ? rawSubjects
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean)
    : undefined;

  return {
    id: row.id,
    title: row.title,
    author: row.author,
    category: row.category || row.genre,
    genre: row.genre,
    condition: row.condition || 'Good',
    availability: row.availability || 'Available',
    originalImage: row.original_image_url || row.processed_image_url,
    processedImage: row.processed_image_url || row.original_image_url,
    status: mapBookStatus(String(row.status || 'Pending Review')),
    uploadDate: row.upload_date || new Date().toISOString().split('T')[0],
    student: row.student_name || 'Campus Student',
    studentEmail: row.student_email || undefined,
    ownerId: row.user_id || undefined,
    ownerAuthId: row.owner_auth_id || undefined,
    ownerDepartment: row.owner_department || undefined,
    pickupZone: row.pickup_zone || undefined,
    lendingMode: row.lending_mode || 'Borrow Only',
    semesterTag: row.semester_tag || undefined,
    description: row.description || '',
    adminNotes: row.admin_notes || undefined,
    reviewedBy: row.reviewed_by || undefined,
    reviewedAt: row.reviewed_at || undefined,
    isbn: row.isbn || row.isbn13 || row.isbn10 || undefined,
    isbn10: row.isbn10 || undefined,
    isbn13: row.isbn13 || undefined,
    publisher: row.publisher || undefined,
    publishedDate: row.published_date || undefined,
    pageCount: typeof row.page_count === 'number' ? row.page_count : undefined,
    language: row.language || undefined,
    subjects,
    source: row.source || undefined,
    externalId: row.external_id || undefined,
    aspectRatio: row.aspect_ratio || 'aspect-[3/4]',
  };
}

function mapExchangeStatus(raw: string): ExchangeStatus {
  if (raw === 'Approved for Pickup') return 'Accepted';
  if (raw === 'Completed' || raw === 'Return Requested') return 'Active';
  if (raw === 'Declined') return 'Rejected';
  if (raw === 'Exchanged') return 'Returned';
  if (
    raw === 'Pending' ||
    raw === 'Accepted' ||
    raw === 'Active' ||
    raw === 'Returned' ||
    raw === 'Rejected' ||
    raw === 'Cancelled'
  ) {
    return raw;
  }
  return 'Pending';
}

export function mapDbRowToExchange(row: any): ExchangeRequest {
  const deadlineRaw = row.return_deadline || row.due_date || undefined;
  return {
    id: row.id,
    bookId: row.book_id,
    bookTitle: row.book_title || 'Campus Book',
    bookAuthor: row.book_author || '',
    bookImage: row.book_cover_url || row.book_image || '',
    ownerId: row.owner_id || undefined,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    ownerDepartment: row.owner_department || undefined,
    requesterId: row.requester_id || undefined,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    requesterDepartment: row.requester_department || undefined,
    requesterStudentId: row.requester_student_id || undefined,
    pickupZone: row.meetup_location || row.pickup_zone || row.scheduled_meeting || '',
    meetupLocation: row.meetup_location || row.scheduled_meeting || row.pickup_zone || undefined,
    meetupInstructions: row.meetup_instructions || undefined,
    preferredSlot: row.preferred_slot || undefined,
    exchangeType: row.exchange_type === 'Book Swap' ? 'Book Swap' : 'Borrow',
    note: row.handover_notes || '',
    status: mapExchangeStatus(String(row.status || 'Pending')),
    returnDeadline: deadlineRaw ? String(deadlineRaw) : undefined,
    dueDate: row.due_date
      ? String(row.due_date).split('T')[0]
      : row.return_deadline
      ? String(row.return_deadline).split('T')[0]
      : undefined,
    acceptedAt: row.accepted_at ? String(row.accepted_at) : undefined,
    handedOverAt: row.handed_over_at ? String(row.handed_over_at) : undefined,
    rejectedAt: row.rejected_at ? String(row.rejected_at) : undefined,
    cancelledAt: row.cancelled_at ? String(row.cancelled_at) : undefined,
    returnedAt: row.returned_at ? String(row.returned_at) : undefined,
    rejectionReason: row.rejection_reason || undefined,
    overdueNotifiedAt: row.overdue_notified_at || undefined,
    createdAt: row.created_at
      ? String(row.created_at).split('T')[0]
      : new Date().toISOString().split('T')[0],
    createdAtIso: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
    completedAt: row.completed_at ? String(row.completed_at) : undefined,
  };
}

export function mapDbRowToNotification(row: any): CampusNotification {
  const created = row.created_at ? new Date(row.created_at) : null;
  const formattedTime =
    created && !Number.isNaN(created.getTime())
      ? created.toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'Just now';

  return {
    id: row.id,
    targetEmail: row.target_email,
    title: row.title,
    message: row.message,
    time: formattedTime,
    read: Boolean(row.is_read),
    type: (row.type as NotificationType) || 'exchange',
    relatedRequestId: row.related_request_id || undefined,
    relatedBookId: row.related_book_id || undefined,
    linkView: row.link_view || undefined,
    actorName: row.actor_name || undefined,
    actorEmail: row.actor_email || undefined,
    createdAt: row.created_at || undefined,
  };
}

async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read uploaded image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ''));
      img.onload = () => {
        const maxWidth = 480;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export const supabaseService = {
  isConfigured(): boolean {
    return getSupabaseClient() !== null;
  },

  getConfig(): SupabaseConfig {
    return getStoredSupabaseConfig();
  },

  async uploadBookCover(file: File): Promise<string> {
    const client = getSupabaseClient();
    if (!client) {
      return await fileToCompressedDataUrl(file);
    }

    try {
      const safeExt = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '');
      const fileName = `book_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${safeExt || 'jpg'}`;
      const { error } = await client.storage.from('book-covers').upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (error) {
        console.warn('Storage upload unavailable, using compressed image fallback:', error.message);
        return await fileToCompressedDataUrl(file);
      }

      const { data } = client.storage.from('book-covers').getPublicUrl(fileName);
      if (data?.publicUrl) return data.publicUrl;
      return await fileToCompressedDataUrl(file);
    } catch {
      return await fileToCompressedDataUrl(file);
    }
  },

  async fetchBooks(options?: BookQueryOptions): Promise<BookItem[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    const genre = options?.genre && options.genre !== 'All' ? options.genre : undefined;
    const rawSearch = (options?.search || '').trim();
    const safeSearch = rawSearch.replace(/[,%()]/g, ' ').trim();

    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return [];

      let query = client
        .from('books')
        .select('*')
        .order('created_at', { ascending: false });

      if (genre) {
        query = query.eq('genre', genre);
      }

      if (safeSearch) {
        const pattern = `%${safeSearch}%`;
        query = query.or(
          [
            `title.ilike.${pattern}`,
            `author.ilike.${pattern}`,
            `genre.ilike.${pattern}`,
            `isbn.ilike.${pattern}`,
            `pickup_zone.ilike.${pattern}`,
            `student_name.ilike.${pattern}`,
            `owner_department.ilike.${pattern}`,
          ].join(',')
        );
      }

      const { data, error } = await query;
      if (error || !Array.isArray(data)) return null;
      return data.map(mapDbRowToBook);
    } catch (e) {
      console.warn('Network issue fetching books from Supabase:', e);
      return null;
    }
  },

  async insertBook(
    book: BookItem
  ): Promise<{ ok: boolean; duplicate?: boolean; message?: string; book?: BookItem }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, message: 'Supabase is not configured.' };

    try {
      const { data: authData, error: authError } = await client.auth.getUser();
      const authUser = authData?.user;
      if (authError || !authUser || !authUser.email) {
        return {
          ok: false,
          message: 'Please sign in with a registered student account before uploading a book.',
        };
      }

      let resolvedProfileId: string | null = null;
      const { data: profileRow } = await client
        .from('profiles')
        .select('id')
        .or(`id.eq.${authUser.id},auth_id.eq.${authUser.id}`)
        .limit(1)
        .maybeSingle();
      if (profileRow?.id) {
        resolvedProfileId = profileRow.id;
      }

      const payload: Record<string, any> = {
        id: book.id,
        title: book.title.trim(),
        author: book.author.trim(),
        category: book.category || book.genre,
        genre: book.genre,
        condition: book.condition,
        availability: book.availability || 'Available',
        original_image_url: book.originalImage,
        processed_image_url: book.processedImage,
        status: 'Pending Review',
        student_name: book.student,
        student_email: authUser.email.trim().toLowerCase(),
        user_id: resolvedProfileId,
        owner_auth_id: authUser.id,
        owner_department: book.ownerDepartment || null,
        pickup_zone: book.pickupZone || null,
        lending_mode: 'Borrow Only',
        description: book.description?.trim() || null,
        aspect_ratio: book.aspectRatio || 'aspect-[3/4]',
        isbn: book.isbn || book.isbn13 || book.isbn10 || null,
        isbn10: book.isbn10 || null,
        isbn13: book.isbn13 || null,
        publisher: book.publisher || null,
        published_date: book.publishedDate || null,
        page_count: book.pageCount || null,
        language: book.language || null,
        subject: book.subjects?.length ? book.subjects.join(', ') : null,
        source: book.source || 'Student Upload',
        external_id: book.externalId || null,
      };

      const { data: insertedRow, error } = await client
        .from('books')
        .insert(payload)
        .select('*')
        .single();

      if (error || !insertedRow) {
        if (error?.code === '23505') {
          return {
            ok: false,
            duplicate: true,
            message: 'A book with this ISBN or ID already exists in your campus catalogue.',
          };
        }
        return {
          ok: false,
          message: error?.message || 'Database rejected the book upload.',
        };
      }

      // Notify Admin for listing approval after confirmed DB insert
      await client.from('campus_notifications').insert({
        id: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        target_email: 'ADMIN',
        title: `New Book Uploaded: "${insertedRow.title}"`,
        message: `${insertedRow.student_name} uploaded "${insertedRow.title}" for admin approval.`,
        type: 'book_submitted',
        related_book_id: insertedRow.id,
        link_view: 'book-approvals',
        actor_name: insertedRow.student_name,
        actor_email: authUser.email.trim().toLowerCase(),
        is_read: false,
      });

      return { ok: true, book: mapDbRowToBook(insertedRow) };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Unexpected error uploading book.' };
    }
  },

  async ownerUpdateBook(
    bookId: string,
    updates: {
      title: string;
      author: string;
      genre: string;
      condition: string;
      pickupZone: string;
      description?: string;
      availability?: string;
    }
  ): Promise<{ ok: boolean; book?: BookItem; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data, error } = await client.rpc('owner_update_book', {
      p_book_id: bookId,
      p_title: updates.title,
      p_author: updates.author,
      p_genre: updates.genre,
      p_condition: updates.condition,
      p_pickup_zone: updates.pickupZone,
      p_description: updates.description ?? null,
      p_availability: updates.availability ?? null,
    });

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not update book listing.' };
    }
    return { ok: true, book: mapDbRowToBook(data) };
  },

  async ownerRemoveBook(
    bookId: string
  ): Promise<{ ok: boolean; book?: BookItem; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data, error } = await client.rpc('owner_remove_book', {
      p_book_id: bookId,
    });

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not remove book listing.' };
    }
    return { ok: true, book: mapDbRowToBook(data) };
  },

  async adminReviewBook(
    bookId: string,
    decision: 'Approved' | 'Rejected',
    notes?: string
  ): Promise<{ ok: boolean; book?: BookItem; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data, error } = await client.rpc('admin_review_book', {
      p_book_id: bookId,
      p_decision: decision,
      p_notes: notes || null,
    });

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not save admin review decision.' };
    }
    return { ok: true, book: mapDbRowToBook(data) };
  },

  async deleteBook(id: string): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;
    try {
      const { error } = await client.from('books').delete().eq('id', id);
      return !error;
    } catch {
      return false;
    }
  },

  async fetchExchanges(): Promise<ExchangeRequest[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return [];

      const { data, error } = await client
        .from('exchanges')
        .select('*')
        .order('created_at', { ascending: false });

      if (error || !Array.isArray(data)) return null;
      return data.map(mapDbRowToExchange);
    } catch {
      return null;
    }
  },

  async submitBorrowRequest(
    bookId: string,
    note?: string
  ): Promise<{ ok: boolean; request?: ExchangeRequest; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data, error } = await client.rpc('submit_borrow_request', {
      p_book_id: bookId,
      p_note: note?.trim() || null,
    });

    if (error || !data) {
      return {
        ok: false,
        error: error?.message || 'Could not submit borrowing request.',
      };
    }

    return { ok: true, request: mapDbRowToExchange(data) };
  },

  async processBorrowRequest(params: {
    requestId: string;
    action: 'accept' | 'reject';
    meetupLocation?: string;
    meetupInstructions?: string;
    returnDeadline?: string;
    reason?: string;
  }): Promise<{ ok: boolean; request?: ExchangeRequest; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const deadlineIso =
      params.action === 'accept' && params.returnDeadline
        ? params.returnDeadline.includes('T')
          ? params.returnDeadline
          : `${params.returnDeadline}T23:59:59.000Z`
        : null;

    const { data, error } = await client.rpc('process_borrow_request', {
      p_request_id: params.requestId,
      p_action: params.action,
      p_meetup_location: params.meetupLocation?.trim() || null,
      p_meetup_instructions: params.meetupInstructions?.trim() || null,
      p_return_deadline: deadlineIso,
      p_reason: params.reason?.trim() || null,
    });

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not process request.' };
    }
    return { ok: true, request: mapDbRowToExchange(data) };
  },

  async cancelBorrowRequest(
    requestId: string
  ): Promise<{ ok: boolean; request?: ExchangeRequest; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data, error } = await client.rpc('cancel_borrow_request', {
      p_request_id: requestId,
    });

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not cancel request.' };
    }
    return { ok: true, request: mapDbRowToExchange(data) };
  },

  async confirmBookHandover(
    requestId: string
  ): Promise<{ ok: boolean; request?: ExchangeRequest; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data, error } = await client.rpc('confirm_book_handover', {
      p_request_id: requestId,
    });

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not confirm physical handover.' };
    }
    return { ok: true, request: mapDbRowToExchange(data) };
  },

  async confirmBookReturn(
    requestId: string
  ): Promise<{ ok: boolean; request?: ExchangeRequest; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    const { data, error } = await client.rpc('confirm_book_return', {
      p_request_id: requestId,
    });

    if (error || !data) {
      return { ok: false, error: error?.message || 'Could not confirm return.' };
    }
    return { ok: true, request: mapDbRowToExchange(data) };
  },

  async checkOverdueBorrowings(): Promise<number> {
    const client = getSupabaseClient();
    if (!client) return 0;
    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return 0;
      const { data } = await client.rpc('check_and_notify_overdue_borrowings');
      return typeof data === 'number' ? data : 0;
    } catch {
      return 0;
    }
  },

  async fetchNotifications(): Promise<CampusNotification[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return [];

      const { data, error } = await client
        .from('campus_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(120);

      if (error || !Array.isArray(data)) return null;
      return data.map(mapDbRowToNotification);
    } catch {
      return null;
    }
  },

  async markNotificationsRead(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const client = getSupabaseClient();
    if (!client) return;
    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return;
      await client.from('campus_notifications').update({ is_read: true }).in('id', ids);
    } catch {
      // ignore
    }
  },
};
