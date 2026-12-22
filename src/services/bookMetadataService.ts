/**
 * Live book metadata lookup using Google Books API (primary) and Open Library API (fallback).
 * Only returns metadata fields actually present in the API response.
 */
export interface RealBookLookupResult {
  title: string;
  author: string;
  description?: string;
  coverUrl?: string;
  isbn?: string;
  isbn10?: string;
  isbn13?: string;
  publisher?: string;
  publishedDate?: string;
  pageCount?: number;
  language?: string;
  subjects?: string[];
  suggestedGenre?: 'Mystery/Thriller' | 'Anime' | 'Manga' | 'Academic' | 'Novel';
  source: 'Google Books' | 'Open Library';
  externalId: string;
}

function normalizeLanguage(code?: string): string | undefined {
  if (!code) return undefined;
  const c = code.trim().toLowerCase();
  if (c === 'en' || c === 'eng') return 'English';
  if (c === 'ja' || c === 'jpn') return 'Japanese';
  if (c === 'hi' || c === 'hin') return 'Hindi';
  return code;
}

function inferAlmanakGenre(
  categories?: string[],
  title?: string
): RealBookLookupResult['suggestedGenre'] | undefined {
  const hay = `${(categories || []).join(' ')} ${title || ''}`.toLowerCase();
  if (/\b(manga|tankobon|comic|graphic novel)\b/.test(hay)) return 'Manga';
  if (/\b(anime|light novel|makoto shinkai|ghibli|miyazaki)\b/.test(hay)) return 'Anime';
  if (/\b(mystery|thriller|detective|suspense|crime|murder)\b/.test(hay)) return 'Mystery/Thriller';
  if (
    /\b(computer|algorithm|programming|mathematics|calculus|physics|engineering|database|economics|textbook|science|reference)\b/.test(
      hay
    )
  ) {
    return 'Academic';
  }
  if (/\b(fiction|novel|literature|romance|fantasy|classics)\b/.test(hay)) return 'Novel';
  return undefined;
}

async function lookupGoogleBooks(query: string): Promise<RealBookLookupResult[]> {
  const clean = query.trim();
  const isIsbn = /^(97[89])?\d{9}[\dX]$/i.test(clean.replace(/[-\s]/g, ''));
  const q = isIsbn ? `isbn:${clean.replace(/[-\s]/g, '')}` : clean;

  const res = await fetch(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=6`
  );
  if (!res.ok) throw new Error(`Google Books HTTP ${res.status}`);

  const json = await res.json();
  const items = Array.isArray(json?.items) ? json.items : [];

  return items
    .map((item: any): RealBookLookupResult | null => {
      const info = item?.volumeInfo;
      if (!info?.title || !Array.isArray(info.authors) || info.authors.length === 0) {
        return null;
      }

      const identifiers: Array<{ type: string; identifier: string }> =
        info.industryIdentifiers || [];
      const isbn13 = identifiers.find((id) => id.type === 'ISBN_13')?.identifier;
      const isbn10 = identifiers.find((id) => id.type === 'ISBN_10')?.identifier;
      const rawThumb =
        info.imageLinks?.extraLarge ||
        info.imageLinks?.large ||
        info.imageLinks?.medium ||
        info.imageLinks?.thumbnail ||
        info.imageLinks?.smallThumbnail;

      const coverUrl = rawThumb
        ? String(rawThumb).replace(/^http:\/\//i, 'https://')
        : undefined;

      return {
        title: info.title,
        author: info.authors.join(', '),
        description: info.description || undefined,
        coverUrl,
        isbn: isbn13 || isbn10 || undefined,
        isbn10,
        isbn13,
        publisher: info.publisher || undefined,
        publishedDate: info.publishedDate || undefined,
        pageCount: typeof info.pageCount === 'number' ? info.pageCount : undefined,
        language: normalizeLanguage(info.language),
        subjects: Array.isArray(info.categories) ? info.categories.slice(0, 5) : undefined,
        suggestedGenre: inferAlmanakGenre(info.categories, info.title),
        source: 'Google Books',
        externalId: String(item.id || ''),
      };
    })
    .filter(Boolean) as RealBookLookupResult[];
}

async function lookupOpenLibrary(query: string): Promise<RealBookLookupResult[]> {
  const clean = query.trim();
  const stripped = clean.replace(/[-\s]/g, '');
  const isIsbn = /^(97[89])?\d{9}[\dX]$/i.test(stripped);

  const params = new URLSearchParams({
    [isIsbn ? 'isbn' : 'q']: isIsbn ? stripped : clean,
    fields:
      'key,title,author_name,first_publish_year,isbn,publisher,number_of_pages_median,language,subject,cover_i',
    limit: '6',
  });

  const res = await fetch(`https://openlibrary.org/search.json?${params.toString()}`);
  if (!res.ok) throw new Error(`Open Library HTTP ${res.status}`);

  const json = await res.json();
  const docs = Array.isArray(json?.docs) ? json.docs : [];

  return docs
    .map((doc: any): RealBookLookupResult | null => {
      if (!doc?.title || !Array.isArray(doc.author_name) || doc.author_name.length === 0) {
        return null;
      }

      const isbns: string[] = Array.isArray(doc.isbn) ? doc.isbn : [];
      const isbn13 = isbns.find((i) => /^\d{13}$/.test(i.replace(/[-\s]/g, '')));
      const isbn10 = isbns.find((i) => /^[\dX]{10}$/i.test(i.replace(/[-\s]/g, '')));

      const coverUrl =
        doc.cover_i && doc.cover_i > 0
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg?default=false`
          : isbn13
          ? `https://covers.openlibrary.org/b/isbn/${isbn13}-L.jpg?default=false`
          : undefined;

      const subjects = Array.isArray(doc.subject)
        ? doc.subject.filter((s: unknown) => typeof s === 'string' && s.length < 48).slice(0, 5)
        : undefined;

      return {
        title: doc.title,
        author: doc.author_name.slice(0, 3).join(', '),
        coverUrl,
        isbn: isbn13 || isbn10 || undefined,
        isbn10,
        isbn13,
        publisher: Array.isArray(doc.publisher) ? doc.publisher[0] : undefined,
        publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : undefined,
        pageCount:
          typeof doc.number_of_pages_median === 'number'
            ? doc.number_of_pages_median
            : undefined,
        language: normalizeLanguage(
          Array.isArray(doc.language)
            ? doc.language.includes('eng')
              ? 'eng'
              : doc.language[0]
            : undefined
        ),
        subjects,
        suggestedGenre: inferAlmanakGenre(subjects, doc.title),
        source: 'Open Library',
        externalId: String(doc.key || '').replace('/works/', ''),
      };
    })
    .filter(Boolean) as RealBookLookupResult[];
}

export async function searchPublishedBooks(
  query: string
): Promise<{ results: RealBookLookupResult[]; error?: string }> {
  const q = query.trim();
  if (!q) return { results: [] };

  try {
    const gb = await lookupGoogleBooks(q);
    if (gb.length > 0) return { results: gb };
  } catch {
    // Fall back cleanly to Open Library API
  }

  try {
    const ol = await lookupOpenLibrary(q);
    return { results: ol };
  } catch (err: any) {
    return {
      results: [],
      error: err?.message || 'Unable to reach Google Books or Open Library right now.',
    };
  }
}
