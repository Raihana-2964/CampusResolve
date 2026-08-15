-- Migration: Ensure committees table exists with all required columns and RLS policies
create table if not exists public.committees (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  committee_name text,
  designation text,
  created_at timestamptz not null default now()
);

-- Ensure created_at column exists if table was created by an earlier schema
alter table public.committees add column if not exists created_at timestamptz not null default now();

-- Enable Row Level Security
alter table public.committees enable row level security;

-- Policy: Committee member can select/read their own row
do $$
begin
  if not exists (
    select 1 from pg_policies 
    where tablename = 'committees' and policyname = 'self read committee'
  ) then
    create policy "self read committee" on public.committees
      for select using (auth.uid() = id);
  end if;
end $$;

-- Policy: Admin can read all committee rows
do $$
begin
  if not exists (
    select 1 from pg_policies 
    where tablename = 'committees' and policyname = 'admin read all committees'
  ) then
    create policy "admin read all committees" on public.committees
      for select using (
        exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
      );
  end if;
end $$;

-- Policy: Admin can insert committee rows
do $$
begin
  if not exists (
    select 1 from pg_policies 
    where tablename = 'committees' and policyname = 'admin insert committees'
  ) then
    create policy "admin insert committees" on public.committees
      for insert with check (
        exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
      );
  end if;
end $$;

-- Policy: Admin can update committee rows
do $$
begin
  if not exists (
    select 1 from pg_policies 
    where tablename = 'committees' and policyname = 'admin update committees'
  ) then
    create policy "admin update committees" on public.committees
      for update using (
        exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
      );
  end if;
end $$;
