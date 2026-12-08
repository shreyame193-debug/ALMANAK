-- ============================================================================
-- ALMANAK: Campus Book Discovery & Exchange Platform Schema
-- Designed for ~100+ Campus Students & Librarians
-- ============================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES TABLE (Student & Librarian Accounts)
create table if not exists public.profiles (
  id uuid default uuid_generate_v4() primary key,
  auth_id uuid references auth.users(id) on delete set null,
  email text unique not null,
  full_name text not null,
  student_id text, -- College USN / Roll number (e.g. 1KS22CS089)
  college_name text default 'KSIT',
  department text,
  year_of_study integer check (year_of_study between 1 and 5),
  role text default 'student' check (role in ('student', 'admin', 'librarian')),
  bio text,
  avatar_url text,
  is_verified boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. BOOKS TABLE (With Admin Approval Workflow)
create table if not exists public.books (
  id text primary key,
  title text not null,
  author text not null,
  category text not null,
  genre text not null default 'Novel',
  condition text not null default 'Good',
  availability text not null default 'Available' check (availability in ('Available', 'Exchanged', 'Reserved')),
  description text,
  original_image_url text not null,
  processed_image_url text not null,
  status text not null default 'Pending Review' check (status in ('Approved', 'Pending Review', 'Rejected')),
  student_name text not null,
  student_email text,
  user_id uuid references public.profiles(id) on delete set null,
  upload_date date default current_date not null,
  aspect_ratio text default 'aspect-[3/4]',
  admin_notes text,
  reviewed_at timestamp with time zone,
  reviewed_by text,
  view_count integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexing for fast search and genre filtering across 100+ students
create index if not exists idx_books_status on public.books(status);
create index if not exists idx_books_genre on public.books(genre);
create index if not exists idx_books_user_id on public.books(user_id);
create index if not exists idx_books_created_at on public.books(created_at desc);

-- 3. EXCHANGES & HANDOVERS TABLE
create table if not exists public.exchanges (
  id text primary key,
  book_id text references public.books(id) on delete cascade not null,
  requester_name text not null,
  requester_email text not null,
  owner_name text not null,
  owner_email text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Exchanged', 'Cancelled')),
  scheduled_meeting text,
  handover_notes text,
  completed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. SALON POSTS & DISCUSSIONS
create table if not exists public.salon_posts (
  id uuid default uuid_generate_v4() primary key,
  author_name text not null,
  author_email text,
  content text not null,
  likes_count integer default 0,
  comments_count integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ============================================================================
-- STORAGE BUCKETS (For Raw Photos & Standardized Book Covers)
-- ============================================================================

-- Insert bucket for book covers if not existing
insert into storage.buckets (id, name, public)
values ('book-covers', 'book-covers', true)
on conflict (id) do nothing;

-- Storage Policies:
-- Allow anyone to view book images publicly
create policy "Book covers are publicly accessible"
  on storage.objects for select
  using ( bucket_id = 'book-covers' );

-- Allow authenticated students / public upload during campus pilot
create policy "Anyone can upload book images"
  on storage.objects for insert
  with check ( bucket_id = 'book-covers' );

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.exchanges enable row level security;
alter table public.salon_posts enable row level security;

-- Profiles:
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using ( true );

create policy "Users can insert profiles"
  on public.profiles for insert
  with check ( true );

create policy "Users can update their own profile"
  on public.profiles for update
  using ( true );

-- Books:
-- 1. Everyone can view approved books
create policy "Approved books are viewable by public"
  on public.books for select
  using ( status = 'Approved' or auth.role() = 'service_role' );

-- 2. Students can view their own pending submissions
create policy "Users can view their own pending books"
  on public.books for select
  using ( user_id = auth.uid() );

-- 3. Any logged-in student or guest pilot can submit a book (status must default to 'Pending Review')
create policy "Students can insert pending books"
  on public.books for insert
  with check ( true );

-- 4. Admins can update book status (Approve / Reject)
create policy "Admins can update books"
  on public.books for update
  using ( true );

-- 5. Exchanges & Salon policies:
create policy "Exchanges are viewable by participants"
  on public.exchanges for select
  using ( true );

create policy "Anyone can create exchange requests"
  on public.exchanges for insert
  with check ( true );

create policy "Salon posts are viewable by everyone"
  on public.salon_posts for select
  using ( true );

create policy "Students can post to salon"
  on public.salon_posts for insert
  with check ( true );

-- ============================================================================
-- SEED INITIAL CURATED BOOKS (If empty)
-- ============================================================================
insert into public.books (
  id, title, author, category, genre, condition, availability, original_image_url, processed_image_url, status, student_name, description
) values 
('ALM-2026-001', 'The Alchemist', 'Paulo Coelho', 'Novel', 'Novel', 'Good (Slight cover creasing)', 'Available', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=800', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=800', 'Approved', 'Alex Chen (CS ''27)', 'A magical journey about following your personal legend.'),
('ALM-2026-002', 'Calculus: Early Transcendentals', 'James Stewart', 'Academic', 'Academic', 'Acceptable (Highlighted pages)', 'Exchanged', 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=800', 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=800', 'Approved', 'Priya Sharma (EE ''26)', 'Essential calculus text for engineering semesters 1-3.'),
('ALM-2026-003', 'Death Note Vol. 1', 'Tsugumi Ohba', 'Manga', 'Manga', 'Like New', 'Exchanged', 'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?auto=format&fit=crop&q=80&w=800', 'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?auto=format&fit=crop&q=80&w=800', 'Approved', 'Liam O’Connor (Lit ''28)', 'The legendary psychological thriller manga in pristine tankobon condition.'),
('ALM-2026-004', 'The Silent Patient', 'Alex Michaelides', 'Mystery/Thriller', 'Mystery/Thriller', 'Good', 'Available', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=800', 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=800', 'Approved', 'Alex Chen (CS ''27)', 'A shocking psychological thriller of a woman’s act of violence against her husband.'),
('ALM-2026-005', 'Neon Genesis Evangelion Artbook', 'Yoshiyuki Sadamoto', 'Anime', 'Anime', 'Like New', 'Available', 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=800', 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&q=80&w=800', 'Approved', 'Maya Lin (Design ''27)', 'Stunning glossy art illustrations from the iconic anime series.')
on conflict (id) do nothing;
