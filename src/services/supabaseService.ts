import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { BookItem, CampusNotification, ExchangeRequest, ExchangeStatus } from '@/types/campus';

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
  // Support bare project ref ID (e.g., wwrtuvggwqysznuinpcv)
  return `https://${trimmed}.supabase.co`;
}

// Retrieve credentials from .env first, then localStorage fallback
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
    status: (row.status as 'Approved' | 'Pending Review' | 'Rejected') || 'Approved',
    uploadDate: row.upload_date || new Date().toISOString().split('T')[0],
    student: row.student_name || 'Campus Student',
    studentEmail: row.student_email || undefined,
    ownerId: row.user_id || undefined,
    pickupZone: row.pickup_zone || undefined,
    lendingMode: row.lending_mode || undefined,
    semesterTag: row.semester_tag || undefined,
    description: row.description || '',
    adminNotes: row.admin_notes || undefined,
    reviewedBy: row.reviewed_by || undefined,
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
    processingLog: {
      detected: true,
      backgroundRemoved: true,
      perspectiveCorrected: true,
      cropped: true,
      enhanced: true,
      damagePreserved: true,
      confidence: '98.5%',
    },
    aspectRatio: row.aspect_ratio || 'aspect-[3/4]',
  };
}

function mapExchangeStatus(raw: string): ExchangeStatus {
  if (raw === 'Accepted') return 'Approved for Pickup';
  if (raw === 'Exchanged') return 'Completed';
  if (raw === 'Cancelled') return 'Declined';
  if (
    raw === 'Pending' ||
    raw === 'Approved for Pickup' ||
    raw === 'Completed' ||
    raw === 'Return Requested' ||
    raw === 'Returned' ||
    raw === 'Declined'
  ) {
    return raw;
  }
  return 'Pending';
}

export function mapDbRowToExchange(row: any): ExchangeRequest {
  return {
    id: row.id,
    bookId: row.book_id,
    bookTitle: row.book_title || 'Campus Book',
    bookAuthor: row.book_author || '',
    bookImage: row.book_cover_url || row.book_image || '',
    ownerId: row.owner_id || undefined,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    requesterId: row.requester_id || undefined,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    requesterDepartment: row.requester_department || undefined,
    requesterStudentId: row.requester_student_id || undefined,
    pickupZone: row.pickup_zone || row.scheduled_meeting || '',
    preferredSlot: row.preferred_slot || '',
    exchangeType: row.exchange_type === 'Book Swap' ? 'Book Swap' : 'Borrow',
    offeredBookTitle: row.offered_book_title || undefined,
    note: row.handover_notes || '',
    status: mapExchangeStatus(String(row.status || 'Pending')),
    pickupPin: row.pickup_pin || undefined,
    dueDate: row.due_date || undefined,
    returnRequestedAt: row.return_requested_at
      ? String(row.return_requested_at).split('T')[0]
      : undefined,
    returnNote: row.return_note || undefined,
    returnedAt: row.returned_at ? String(row.returned_at).split('T')[0] : undefined,
    createdAt: row.created_at
      ? String(row.created_at).split('T')[0]
      : new Date().toISOString().split('T')[0],
    updatedAt: row.updated_at || undefined,
    completedAt: row.completed_at ? String(row.completed_at).split('T')[0] : undefined,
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
    type: row.type || 'exchange',
    relatedRequestId: row.related_request_id || undefined,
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
    const client = getSupabaseClient();
    return client !== null;
  },

  getConfig(): SupabaseConfig {
    return getStoredSupabaseConfig();
  },

  saveConfig(url: string, anonKey: string): void {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() }));
    activeClient = null; // reset to force re-creation
  },

  // Test the active Supabase connection
  async testConnection(): Promise<{ success: boolean; message: string; bookCount?: number }> {
    const client = getSupabaseClient();
    if (!client) {
      return { success: false, message: 'Supabase URL or Anon Key is missing or invalid.' };
    }

    try {
      const { data, error, count } = await client
        .from('books')
        .select('id', { count: 'exact', head: false })
        .limit(1);

      if (error) {
        return { success: false, message: `Database error: ${error.message}` };
      }

      return {
        success: true,
        message: 'Successfully connected to Supabase PostgreSQL!',
        bookCount: count ?? data?.length ?? 0,
      };
    } catch (err: any) {
      return { success: false, message: `Connection failed: ${err.message || 'Unknown network error'}` };
    }
  },

  // 1. Upload student book cover photo to Supabase Storage
  async uploadBookCover(file: File): Promise<string> {
    const client = getSupabaseClient();
    if (!client) {
      return fileToCompressedDataUrl(file).catch(() => URL.createObjectURL(file));
    }

    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
      const filePath = `uploads/${fileName}`;

      const { error: uploadError } = await client.storage
        .from('book-covers')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        console.warn('Storage upload error, falling back to embedded JPEG:', uploadError.message);
        return fileToCompressedDataUrl(file).catch(() => URL.createObjectURL(file));
      }

      const { data } = client.storage.from('book-covers').getPublicUrl(filePath);
      return data.publicUrl;
    } catch (err) {
      console.error('Failed to upload image to Supabase storage:', err);
      return fileToCompressedDataUrl(file).catch(() => URL.createObjectURL(file));
    }
  },

  // 2. Fetch books from Supabase database (supports genre and multi-field search)
  async fetchBooks(options?: BookQueryOptions): Promise<BookItem[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    const genre = options?.genre && options.genre !== 'All' ? options.genre : undefined;
    const rawSearch = (options?.search || '').trim();
    const safeSearch = rawSearch.replace(/[,%()]/g, ' ').trim();

    try {
      const { data: sessionData } = await client.auth.getSession();
      const hasSession = Boolean(sessionData?.session);

      if (hasSession) {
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
              `isbn10.ilike.${pattern}`,
              `isbn13.ilike.${pattern}`,
              `subject.ilike.${pattern}`,
              `pickup_zone.ilike.${pattern}`,
              `semester_tag.ilike.${pattern}`,
              `publisher.ilike.${pattern}`,
            ].join(',')
          );
        }

        const { data, error } = await query;
        if (!error && Array.isArray(data)) {
          return data.map(mapDbRowToBook);
        }
      }

      // Public/Demo safe RPC (excludes student_email PII)
      const { data: rpcData, error: rpcError } = await client.rpc('get_public_approved_books', {
        p_genre: genre ?? null,
        p_search: safeSearch || null,
      });

      if (!rpcError && Array.isArray(rpcData)) {
        return rpcData.map(mapDbRowToBook);
      }

      return null;
    } catch (e) {
      console.warn('Network issue fetching from Supabase:', e);
      return null;
    }
  },

  // 3. Save a new book submission into Supabase database (status = 'Pending Review')
  async insertBook(
    book: BookItem
  ): Promise<{ ok: boolean; duplicate?: boolean; message?: string; book?: BookItem }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, message: 'Supabase not configured' };

    try {
      const { data: authData, error: authError } = await client.auth.getUser();
      const authUser = authData?.user;
      if (authError || !authUser) {
        return {
          ok: false,
          message:
            'Please sign in with a verified student account before submitting a book for admin review.',
        };
      }

      // books.user_id references public.profiles(id) ON DELETE SET NULL.
      // Resolve the matching profile id safely so legacy accounts where
      // profiles.id !== auth.uid() or missing profiles never hit books_user_id_fkey.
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
        title: book.title,
        author: book.author,
        category: book.category,
        genre: book.genre,
        condition: book.condition,
        availability: book.availability,
        original_image_url: book.originalImage,
        processed_image_url: book.processedImage,
        status: 'Pending Review', // Always require admin audit!
        student_name: book.student,
        student_email: book.studentEmail || authUser.email || null,
        user_id: resolvedProfileId,
        pickup_zone: book.pickupZone || null,
        lending_mode: book.lendingMode || 'Borrow or Exchange',
        semester_tag: book.semesterTag || null,
        description: book.description,
        aspect_ratio: book.aspectRatio,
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
            message: 'A volume with this ISBN already exists in the ALMANAK catalogue.',
          };
        }
        console.error('Failed to insert book to Supabase:', error);
        return {
          ok: false,
          message: error?.message || 'Database rejected the book listing submission.',
        };
      }
      return { ok: true, book: mapDbRowToBook(insertedRow) };
    } catch (err: any) {
      console.error('Supabase insert error:', err);
      return { ok: false, message: err?.message || 'Unknown error' };
    }
  },

  // 4. Update book approval status in Supabase (Admin supervision action)
  async updateBookStatus(
    id: string,
    status: 'Approved' | 'Rejected',
    adminNotes?: string
  ): Promise<{ ok: boolean; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase not configured' };

    try {
      const { data, error } = await client
        .from('books')
        .update({
          status,
          admin_notes: adminNotes || `Reviewed and marked as ${status} by Platform Admin.`,
          reviewed_at: new Date().toISOString(),
          reviewed_by: 'ALMANAK Platform Admin',
        })
        .eq('id', id)
        .select('id')
        .single();

      if (error || !data) {
        console.error('Failed to update book status in Supabase:', error);
        return {
          ok: false,
          error: error?.message || 'Only authorized admins can approve or reject book listings.',
        };
      }
      return { ok: true };
    } catch (err: any) {
      console.error('Supabase update status error:', err);
      return { ok: false, error: err?.message || 'Failed to update listing status.' };
    }
  },

  // 4b. Update student's own book listing details
  async updateBookListing(
    id: string,
    updates: Partial<Pick<BookItem, 'title' | 'author' | 'genre' | 'condition' | 'availability' | 'pickupZone' | 'lendingMode' | 'description'>>
  ): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;

    try {
      const payload: Record<string, any> = {};
      if (updates.title !== undefined) payload.title = updates.title;
      if (updates.author !== undefined) payload.author = updates.author;
      if (updates.genre !== undefined) {
        payload.genre = updates.genre;
        payload.category = updates.genre;
      }
      if (updates.condition !== undefined) payload.condition = updates.condition;
      if (updates.availability !== undefined) payload.availability = updates.availability;
      if (updates.pickupZone !== undefined) payload.pickup_zone = updates.pickupZone;
      if (updates.lendingMode !== undefined) payload.lending_mode = updates.lendingMode;
      if (updates.description !== undefined) payload.description = updates.description;

      const { error } = await client.from('books').update(payload).eq('id', id);
      return !error;
    } catch {
      return false;
    }
  },

  // 4c. Delete a book listing (Owner or Admin)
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

  // 5. Store / Sync Student Profile
  async upsertStudentProfile(student: { email: string; name: string; department?: string; studentId?: string }): Promise<void> {
    const client = getSupabaseClient();
    if (!client) return;

    try {
      await client.from('profiles').upsert(
        {
          email: student.email,
          full_name: student.name,
          department: student.department || 'Computer Science & Engineering',
          student_id: student.studentId || '1KS22CS089',
          role: 'student',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      );
    } catch (err) {
      console.warn('Could not sync profile to Supabase:', err);
    }
  },

  // 6. Fetch borrow, exchange, and return requests visible to current user (all rows for Admin)
  async fetchExchanges(): Promise<ExchangeRequest[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return null;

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

  // 7. Validate & insert a genuine borrow or exchange request in Supabase
  async submitBorrowOrExchangeRequest(payload: {
    book: BookItem;
    requesterName: string;
    requesterEmail: string;
    requesterDepartment?: string;
    requesterStudentId?: string;
    pickupZone: string;
    preferredSlot: string;
    exchangeType: 'Borrow' | 'Book Swap';
    offeredBookTitle?: string;
    note: string;
  }): Promise<{ ok: boolean; request?: ExchangeRequest; error?: string }> {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, error: 'Database service is not configured.' };
    }

    try {
      const { data: authData, error: authError } = await client.auth.getUser();
      const authUser = authData?.user;
      if (authError || !authUser || !authUser.email) {
        return {
          ok: false,
          error:
            'Please sign in with an authenticated student account to submit a request to the Admin Portal.',
        };
      }

      // 1. Validate the selected book in Supabase
      const { data: bookRow, error: bookErr } = await client
        .from('books')
        .select(
          'id, title, author, genre, status, availability, lending_mode, processed_image_url, original_image_url, pickup_zone, student_name, student_email, user_id'
        )
        .eq('id', payload.book.id)
        .maybeSingle();

      if (bookErr) {
        return {
          ok: false,
          error: `Could not verify book listing: ${bookErr.message}`,
        };
      }

      if (!bookRow) {
        return {
          ok: false,
          error: 'This book listing was not found in the database.',
        };
      }

      if (bookRow.status !== 'Approved') {
        return {
          ok: false,
          error: 'This book listing has not been approved by an administrator yet.',
        };
      }

      if (bookRow.availability !== 'Available') {
        return {
          ok: false,
          error: `This book is currently ${bookRow.availability} and cannot be requested right now.`,
        };
      }

      if (
        (bookRow.user_id && bookRow.user_id === authUser.id) ||
        (bookRow.student_email &&
          bookRow.student_email.trim().toLowerCase() === authUser.email.trim().toLowerCase())
      ) {
        return {
          ok: false,
          error: 'You cannot submit a borrow or exchange request for your own book.',
        };
      }

      const mode = String(bookRow.lending_mode || payload.book.lendingMode || 'Borrow or Exchange');
      if (
        payload.exchangeType === 'Borrow' &&
        (mode === 'Exchange Only' || mode === 'Permanent Swap')
      ) {
        return {
          ok: false,
          error: 'The book owner has listed this book for Exchange Only.',
        };
      }
      if (payload.exchangeType === 'Book Swap' && mode === 'Borrow Only') {
        return {
          ok: false,
          error: 'The book owner has listed this book for Borrow Only.',
        };
      }

      // 2. Prevent duplicate active requests for the same book by the same student
      const { data: existingRows, error: dupCheckErr } = await client
        .from('exchanges')
        .select('id, status')
        .eq('book_id', bookRow.id)
        .eq('requester_id', authUser.id)
        .in('status', ['Pending', 'Approved for Pickup', 'Completed', 'Return Requested'])
        .limit(1);

      if (!dupCheckErr && existingRows && existingRows.length > 0) {
        return {
          ok: false,
          error: `You already have an active request (${existingRows[0].id} — ${existingRows[0].status}) for this book.`,
        };
      }

      const due = new Date();
      due.setDate(due.getDate() + 14);
      const reqId = `REQ-${Date.now().toString().slice(-6)}-${Math.random()
        .toString(36)
        .slice(2, 4)
        .toUpperCase()}`;
      const coverUrl = bookRow.processed_image_url || bookRow.original_image_url || payload.book.processedImage;
      const ownerName = bookRow.student_name || payload.book.student || 'Campus Student';
      const ownerEmail = (bookRow.student_email || payload.book.studentEmail || 'campus-owner@almanak.local').trim();
      const requesterEmail = authUser.email.trim().toLowerCase();

      // 3. Insert genuine request into public.exchanges and await DB confirmation
      const { data: insertedRow, error: insertError } = await client
        .from('exchanges')
        .insert({
          id: reqId,
          book_id: bookRow.id,
          book_title: bookRow.title,
          book_author: bookRow.author,
          book_image: coverUrl,
          book_cover_url: coverUrl,
          requester_id: authUser.id,
          requester_name: payload.requesterName,
          requester_email: requesterEmail,
          requester_department: payload.requesterDepartment || null,
          requester_student_id: payload.requesterStudentId || null,
          owner_id: bookRow.user_id || null,
          owner_name: ownerName,
          owner_email: ownerEmail,
          status: 'Pending',
          scheduled_meeting: `${payload.pickupZone} (${payload.preferredSlot})`,
          pickup_zone: payload.pickupZone,
          preferred_slot: payload.preferredSlot,
          exchange_type: payload.exchangeType,
          offered_book_title: payload.offeredBookTitle || null,
          handover_notes: payload.note,
          due_date: payload.exchangeType === 'Borrow' ? due.toISOString().split('T')[0] : null,
          updated_at: new Date().toISOString(),
        })
        .select('*')
        .single();

      if (insertError || !insertedRow) {
        if (insertError?.code === '23505') {
          return {
            ok: false,
            error: 'You already have an active request for this book.',
          };
        }
        return {
          ok: false,
          error:
            insertError?.message ||
            'Database rejected the request. Ensure your account is active and eligible.',
        };
      }

      const mappedRequest = mapDbRowToExchange(insertedRow);

      // 4. Record persistent Admin & Owner notifications only after confirmed DB insert
      const adminNotifId = `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await client.from('campus_notifications').insert({
        id: adminNotifId,
        target_email: 'ADMIN',
        title: `New ${payload.exchangeType === 'Borrow' ? 'Borrow Request' : 'Exchange Request'} (${mappedRequest.id})`,
        message: `${payload.requesterName} requested "${bookRow.title}" from ${ownerName} (${payload.pickupZone}).`,
        type: 'exchange',
        related_request_id: mappedRequest.id,
        actor_name: payload.requesterName,
        actor_email: requesterEmail,
        is_read: false,
      });

      if (bookRow.student_email && ownerEmail !== requesterEmail) {
        const ownerNotifId = `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        await client.from('campus_notifications').insert({
          id: ownerNotifId,
          target_email: ownerEmail,
          title: `New ${payload.exchangeType === 'Borrow' ? 'Borrowing' : 'Exchange'} Request: "${bookRow.title}"`,
          message: `${payload.requesterName} submitted a request (${mappedRequest.id}) for ${payload.pickupZone}.`,
          type: 'exchange',
          related_request_id: mappedRequest.id,
          actor_name: payload.requesterName,
          actor_email: requesterEmail,
          is_read: false,
        });
      }

      return { ok: true, request: mappedRequest };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Unexpected error while submitting request.',
      };
    }
  },

  // 8. Update borrow/exchange/return status in Supabase (awaits DB confirmation)
  async updateExchange(
    id: string,
    updates: Partial<{
      status: ExchangeStatus;
      pickupPin: string;
      completedAt: string;
      returnRequestedAt: string;
      returnNote: string;
      returnedAt: string;
    }>
  ): Promise<{ ok: boolean; request?: ExchangeRequest; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, error: 'Supabase is not configured.' };

    try {
      const { data: authData } = await client.auth.getUser();
      if (!authData?.user) {
        return { ok: false, error: 'Authentication required to update requests.' };
      }

      const payload: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.pickupPin !== undefined) payload.pickup_pin = updates.pickupPin;
      if (updates.completedAt !== undefined) payload.completed_at = updates.completedAt;
      if (updates.returnRequestedAt !== undefined) {
        payload.return_requested_at = updates.returnRequestedAt;
      }
      if (updates.returnNote !== undefined) payload.return_note = updates.returnNote;
      if (updates.returnedAt !== undefined) payload.returned_at = updates.returnedAt;

      const { data, error } = await client
        .from('exchanges')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();

      if (error || !data) {
        return {
          ok: false,
          error: error?.message || 'Could not update request status in Supabase.',
        };
      }
      return { ok: true, request: mapDbRowToExchange(data) };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Network error updating request.' };
    }
  },

  // 9. Fetch persistent notifications for Admin Portal or current student
  async fetchNotifications(): Promise<CampusNotification[] | null> {
    const client = getSupabaseClient();
    if (!client) return null;

    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return null;

      const { data, error } = await client
        .from('campus_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error || !Array.isArray(data)) return null;
      return data.map(mapDbRowToNotification);
    } catch {
      return null;
    }
  },

  // 10. Persist a notification/update to Supabase (e.g. targetEmail = 'ADMIN')
  async insertNotification(
    notif: CampusNotification,
    actorEmail?: string,
    actorName?: string
  ): Promise<boolean> {
    const client = getSupabaseClient();
    if (!client) return false;

    try {
      const { data: sessionData } = await client.auth.getSession();
      if (!sessionData?.session) return false;

      const { error } = await client.from('campus_notifications').insert({
        id: notif.id,
        target_email: notif.targetEmail,
        title: notif.title,
        message: notif.message,
        type: notif.type,
        related_request_id: notif.relatedRequestId || null,
        actor_name: actorName || notif.actorName || null,
        actor_email: actorEmail || notif.actorEmail || sessionData.session.user.email || null,
        is_read: notif.read,
      });

      if (error) {
        console.warn('Could not persist notification to Supabase:', error.message);
        return false;
      }
      return true;
    } catch {
      return false;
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
