-- ============================================================================
-- ALMANAK: Ensure public.books has all listing & bibliographic columns + RLS
-- Preserves all existing books and user accounts.
-- ============================================================================

ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS isbn text,
  ADD COLUMN IF NOT EXISTS isbn10 text,
  ADD COLUMN IF NOT EXISTS isbn13 text,
  ADD COLUMN IF NOT EXISTS publisher text,
  ADD COLUMN IF NOT EXISTS published_date text,
  ADD COLUMN IF NOT EXISTS page_count integer,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS subject text,
  ADD COLUMN IF NOT EXISTS pickup_zone text,
  ADD COLUMN IF NOT EXISTS lending_mode text DEFAULT 'Borrow or Exchange',
  ADD COLUMN IF NOT EXISTS semester_tag text,
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS external_id text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_books_unique_isbn13
  ON public.books (isbn13)
  WHERE isbn13 IS NOT NULL AND isbn13 <> '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_books_unique_isbn10
  ON public.books (isbn10)
  WHERE isbn10 IS NOT NULL AND isbn10 <> '';

CREATE INDEX IF NOT EXISTS idx_books_title_lower ON public.books (lower(title));
CREATE INDEX IF NOT EXISTS idx_books_author_lower ON public.books (lower(author));
CREATE INDEX IF NOT EXISTS idx_books_isbn ON public.books (isbn);
CREATE INDEX IF NOT EXISTS idx_books_genre_status ON public.books (genre, status);

-- Ensure admins can also delete inappropriate/rejected books & students can see their own pending books
DROP POLICY IF EXISTS "Active students and admins read books" ON public.books;
CREATE POLICY "Active students and admins read books"
  ON public.books FOR SELECT
  TO authenticated
  USING (
    public.is_admin_user((SELECT auth.uid()))
    OR (
      public.is_active_eligible_student((SELECT auth.uid()))
      AND (
        status = 'Approved'
        OR user_id = (SELECT auth.uid())
        OR LOWER(BTRIM(COALESCE(student_email, ''))) = LOWER(BTRIM(COALESCE((SELECT auth.jwt())->>'email', '')))
      )
    )
  );

DROP POLICY IF EXISTS "Eligible active students submit pending books" ON public.books;
CREATE POLICY "Eligible active students submit pending books"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      public.is_active_eligible_student((SELECT auth.uid()))
      OR public.is_admin_user((SELECT auth.uid()))
    )
    AND status = 'Pending Review'
  );

DROP POLICY IF EXISTS "Admins can delete books" ON public.books;
CREATE POLICY "Admins can delete books"
  ON public.books FOR DELETE
  TO authenticated
  USING (public.is_admin_user((SELECT auth.uid())));
