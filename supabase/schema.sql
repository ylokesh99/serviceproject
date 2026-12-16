-- ============================================================================
-- KaamNear: Local Blue-Collar Worker Availability Platform
-- Supabase PostgreSQL Schema & Role-Based Access Policies (RLS)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Users table (extends Supabase auth.users with role & private contact info)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('customer', 'worker', 'admin')),
  full_name text not null,
  email text not null unique,
  mobile_number text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Worker Profiles table (private fields like exact_address_private protected by RLS)
create table if not exists public.worker_profiles (
  id uuid primary key references public.users(id) on delete cascade,
  full_name text not null,
  photo_url text,
  profession text not null,
  skills text[] not null default '{}',
  experience_years integer not null default 0 check (experience_years >= 0),
  service_area text not null,
  city text not null default 'Hyderabad',
  latitude double precision not null,
  longitude double precision not null,
  exact_address_private text, -- NEVER exposed publicly
  wage_amount integer not null check (wage_amount > 0),
  wage_unit text not null check (wage_unit in ('hour', 'day')) default 'day',
  languages text[] not null default '{"Telugu", "Hindi"}',
  bio text not null default '',
  working_hours_start text not null default '08:00',
  working_hours_end text not null default '19:00',
  is_available boolean not null default false,
  is_demo boolean not null default false,
  rating_avg numeric(3, 2) not null default 5.00,
  review_count integer not null default 0,
  completed_jobs_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Customer Profiles table
create table if not exists public.customer_profiles (
  id uuid primary key references public.users(id) on delete cascade,
  full_name text not null,
  preferred_area text not null default 'Madhapur',
  city text not null default 'Hyderabad',
  latitude double precision not null default 17.4486,
  longitude double precision not null default 78.3908,
  address_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Worker Availability schedule (today & specific future dates)
create table if not exists public.worker_availability (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  available_date date not null,
  is_available boolean not null default true,
  start_time text not null default '08:00',
  end_time text not null default '19:00',
  notes text,
  updated_at timestamptz not null default now(),
  unique (worker_id, available_date)
);

-- 5. Job Requests table
create table if not exists public.job_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  customer_name text not null,
  worker_name text not null,
  profession text not null,
  title text not null,
  description text not null,
  job_location text not null,
  job_latitude double precision,
  job_longitude double precision,
  preferred_date date not null,
  preferred_time text not null,
  estimated_budget integer,
  status text not null check (status in ('pending', 'accepted', 'rejected', 'completed', 'cancelled')) default 'pending',
  worker_response_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Reviews and Ratings table
create table if not exists public.reviews_and_ratings (
  id uuid primary key default gen_random_uuid(),
  job_request_id uuid references public.job_requests(id) on delete set null,
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  customer_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

-- 7. Saved Workers table
create table if not exists public.saved_workers (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (customer_id, worker_id)
);

-- 8. Platform Enquiries / Messages (protects phone numbers & home addresses)
create table if not exists public.platform_enquiries (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.worker_profiles(id) on delete cascade,
  customer_id uuid not null references public.customer_profiles(id) on delete cascade,
  customer_name text not null,
  message text not null,
  reply text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Public Safe View for Worker Discovery (Omits private phone, email & exact address)
-- ============================================================================
create or replace view public.public_worker_profiles as
select
  id,
  full_name,
  photo_url,
  profession,
  skills,
  experience_years,
  service_area,
  city,
  latitude,
  longitude,
  wage_amount,
  wage_unit,
  languages,
  bio,
  working_hours_start,
  working_hours_end,
  is_available,
  is_demo,
  rating_avg,
  review_count,
  completed_jobs_count,
  created_at
from public.worker_profiles;

-- ============================================================================
-- Enable Row Level Security (RLS) on all tables
-- ============================================================================
alter table public.users enable row level security;
alter table public.worker_profiles enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.worker_availability enable row level security;
alter table public.job_requests enable row level security;
alter table public.reviews_and_ratings enable row level security;
alter table public.saved_workers enable row level security;
alter table public.platform_enquiries enable row level security;

-- USERS: Users can only read/write their own private user record (phone, email, role)
create policy "Users can view own user record"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can insert own user record"
  on public.users for insert
  with check (auth.uid() = id);

create policy "Users can update own user record"
  on public.users for update
  using (auth.uid() = id);

-- WORKER PROFILES:
-- Only the worker owner can read their full row (including exact_address_private).
-- Public/customers query public_worker_profiles view or non-private columns.
create policy "Workers can view own full profile"
  on public.worker_profiles for select
  using (auth.uid() = id);

create policy "Workers can insert own profile"
  on public.worker_profiles for insert
  with check (
    auth.uid() = id
    and exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'worker')
  );

create policy "Workers can update own profile"
  on public.worker_profiles for update
  using (auth.uid() = id);

-- CUSTOMER PROFILES: Customers can only view/edit their own profile
create policy "Customers can view own profile"
  on public.customer_profiles for select
  using (auth.uid() = id);

create policy "Customers can insert own profile"
  on public.customer_profiles for insert
  with check (
    auth.uid() = id
    and exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'customer')
  );

create policy "Customers can update own profile"
  on public.customer_profiles for update
  using (auth.uid() = id);

-- WORKER AVAILABILITY: Public can inspect schedules for available workers; worker manages own
create policy "Public can view worker availability"
  on public.worker_availability for select
  using (true);

create policy "Workers manage own availability"
  on public.worker_availability for all
  using (auth.uid() = worker_id)
  with check (auth.uid() = worker_id);

-- JOB REQUESTS:
-- Customers see & create/cancel their own requests; Workers see & accept/reject/complete requests sent to them
create policy "Customers and assigned workers can view job requests"
  on public.job_requests for select
  using (auth.uid() = customer_id or auth.uid() = worker_id);

create policy "Customers can create job requests"
  on public.job_requests for insert
  with check (
    auth.uid() = customer_id
    and exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'customer')
  );

create policy "Customers can cancel own pending requests"
  on public.job_requests for update
  using (auth.uid() = customer_id)
  with check (auth.uid() = customer_id and status = 'cancelled');

create policy "Workers can respond to assigned job requests"
  on public.job_requests for update
  using (auth.uid() = worker_id)
  with check (auth.uid() = worker_id and status in ('accepted', 'rejected', 'completed'));

-- REVIEWS AND RATINGS: Publicly readable; customers can review completed jobs
create policy "Public can read reviews"
  on public.reviews_and_ratings for select
  using (true);

create policy "Customers can insert reviews for own jobs"
  on public.reviews_and_ratings for insert
  with check (auth.uid() = customer_id);

-- SAVED WORKERS: Strictly private to each customer
create policy "Customers manage own saved workers"
  on public.saved_workers for all
  using (auth.uid() = customer_id)
  with check (auth.uid() = customer_id);

-- PLATFORM ENQUIRIES: Visible only to the involved customer and worker
create policy "Involved parties can view enquiries"
  on public.platform_enquiries for select
  using (auth.uid() = customer_id or auth.uid() = worker_id);

create policy "Customers can send enquiries"
  on public.platform_enquiries for insert
  with check (auth.uid() = customer_id);

create policy "Workers can reply to enquiries"
  on public.platform_enquiries for update
  using (auth.uid() = worker_id);
