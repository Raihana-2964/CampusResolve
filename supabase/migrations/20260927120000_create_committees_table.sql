-- Create committees table with all required columns and constraints
create table if not exists public.committees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role_key text unique not null,
  email text,
  description text,
  icon_key text default 'building',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.committees enable row level security;

-- Drop existing policies if any to avoid conflicts
drop policy if exists "Allow all users to read committees" on public.committees;
drop policy if exists "Allow authenticated to read committees" on public.committees;
drop policy if exists "admin read all committees" on public.committees;
drop policy if exists "admin insert committees" on public.committees;
drop policy if exists "admin update committees" on public.committees;
drop policy if exists "admin delete committees" on public.committees;

-- Read policy: Anyone authenticated (students, committee members, admin) can read committees
create policy "Allow all users to read committees" on public.committees
  for select
  using (true);

-- Admin mutation policies
create policy "admin insert committees" on public.committees
  for insert
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin update committees" on public.committees
  for update
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "admin delete committees" on public.committees
  for delete
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Seed default committees if table is empty
insert into public.committees (name, role_key, email, description, icon_key, is_active)
values
  (
    'Technical Support Committee',
    'technical_support',
    'techsupport@campusresolve.edu',
    'Handle IT infrastructure, network issues, portal problems, and classroom tech equipment.',
    'laptop',
    true
  ),
  (
    'Maintenance Committee',
    'maintenance',
    'maintenance@campusresolve.edu',
    'Oversee campus physical facilities, electricity, plumbing, cleanliness, and infrastructure repairs.',
    'wrench',
    true
  ),
  (
    'Grievance Committee',
    'grievance',
    'grievance@campusresolve.edu',
    'Review academic grievances, administrative issues, student welfare, and disciplinary matters.',
    'scale',
    true
  )
on conflict (role_key) do nothing;

-- Notify PostgREST to reload the schema cache immediately
notify pgrst, 'reload schema';
