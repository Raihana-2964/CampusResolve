-- Central role/profile table, 1:1 with auth.users
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'student', 'committee')),
  full_name text,
  must_reset_password boolean not null default true,
  created_at timestamptz not null default now()
);

-- Student-specific data
create table public.students (
  id uuid primary key references public.profiles(id) on delete cascade,
  usn text unique not null,
  email text unique not null,
  department text,
  year_of_study int,
  batch text
);

-- Committee-specific data
create table public.committees (
  id uuid primary key references public.profiles(id) on delete cascade,
  email text unique not null,
  committee_name text,
  designation text
);

alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.committees enable row level security;

-- Profiles:
create policy "self read profile" on public.profiles
  for select using (auth.uid() = id);

create policy "self update profile must_reset_password" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "admin read all profiles" on public.profiles
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin insert profiles" on public.profiles
  for insert with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin update profiles" on public.profiles
  for update using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Students:
create policy "self read student" on public.students
  for select using (auth.uid() = id);

create policy "admin read all students" on public.students
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin insert students" on public.students
  for insert with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin update students" on public.students
  for update using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Committees:
create policy "self read committee" on public.committees
  for select using (auth.uid() = id);

create policy "admin read all committees" on public.committees
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin insert committees" on public.committees
  for insert with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin update committees" on public.committees
  for update using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
