-- Run this in the Supabase SQL editor (or via `supabase db push` / migration)

create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  heading     text not null,              -- groups notes on the left sidebar
  title       text not null,              -- short note title
  content     text not null default '',   -- full note body
  user_id     uuid references auth.users(id) default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Keep updated_at fresh on every edit
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
before update on public.notes
for each row execute function public.set_updated_at();

-- Row Level Security: each user only sees/edits their own notes
alter table public.notes enable row level security;

drop policy if exists "Users can view own notes" on public.notes;
create policy "Users can view own notes"
  on public.notes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own notes" on public.notes;
create policy "Users can insert own notes"
  on public.notes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own notes" on public.notes;
create policy "Users can update own notes"
  on public.notes for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own notes" on public.notes;
create policy "Users can delete own notes"
  on public.notes for delete
  using (auth.uid() = user_id);

-- Helpful index for grouping/sorting by heading
create index if not exists notes_heading_idx on public.notes (user_id, heading, created_at);

-- NOTE: if you are NOT using Supabase Auth and just want a quick single-user
-- app, you can skip RLS entirely by running instead:
--   alter table public.notes disable row level security;
-- and drop the user_id default and NOT NULL requirement.
