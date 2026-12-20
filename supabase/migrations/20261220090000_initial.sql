create extension if not exists pgcrypto;

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subtitle text,
  start_date date not null,
  end_date date not null,
  default_currency text not null default 'JPY',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trips_date_order check (end_date >= start_date)
);

create table if not exists public.trip_members (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  initials text not null,
  avatar_color text not null default '#147D68',
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (trip_id, user_id)
);

create table if not exists public.day_plans (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  date date not null,
  day_number integer not null,
  city text not null,
  title text not null,
  focus text,
  weather text,
  alert text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (trip_id, date)
);

create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  name text not null,
  city text not null,
  area text,
  category text not null default 'attraction',
  latitude double precision,
  longitude double precision,
  source_url text,
  source_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.plan_items (
  id uuid primary key default gen_random_uuid(),
  day_plan_id uuid not null references public.day_plans(id) on delete cascade,
  place_id uuid references public.places(id) on delete set null,
  title text not null,
  start_time time,
  end_time time,
  duration_minutes integer,
  position integer not null default 0,
  status text not null default 'candidate' check (status in ('candidate', 'confirmed', 'conditional', 'backup', 'skipped')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.travel_segments (
  id uuid primary key default gen_random_uuid(),
  day_plan_id uuid not null references public.day_plans(id) on delete cascade,
  from_item_id uuid references public.plan_items(id) on delete set null,
  to_item_id uuid references public.plan_items(id) on delete set null,
  mode text not null,
  duration_minutes integer not null,
  summary text not null,
  status text not null default 'confirmed',
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  plan_item_id uuid references public.plan_items(id) on delete set null,
  title text not null,
  category text not null default 'discussion',
  assignee_id uuid references public.trip_members(id) on delete set null,
  due_at timestamptz,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done', 'dismissed')),
  url text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'JPY',
  payer_id uuid not null references public.trip_members(id) on delete restrict,
  participant_ids uuid[] not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'settled')),
  spent_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_suggestions (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  city text not null,
  title text not null,
  category text not null default 'nearby',
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  source text not null,
  source_url text,
  latitude double precision,
  longitude double precision,
  fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create or replace function public.is_trip_member(target_trip_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.trip_members where trip_id = target_trip_id and user_id = auth.uid());
$$;

alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.day_plans enable row level security;
alter table public.places enable row level security;
alter table public.plan_items enable row level security;
alter table public.travel_segments enable row level security;
alter table public.tasks enable row level security;
alter table public.expenses enable row level security;
alter table public.activity_suggestions enable row level security;

create policy "members can read trips" on public.trips for select using (public.is_trip_member(id) or created_by = auth.uid());
create policy "owners can create trips" on public.trips for insert with check (created_by = auth.uid());
create policy "members can update trips" on public.trips for update using (public.is_trip_member(id));
create policy "members can read members" on public.trip_members for select using (public.is_trip_member(trip_id) or user_id = auth.uid());
create policy "owners can manage members" on public.trip_members for all using (exists (select 1 from public.trips where id = trip_id and created_by = auth.uid()));
create policy "members can access day plans" on public.day_plans for all using (public.is_trip_member(trip_id));
create policy "members can access places" on public.places for all using (public.is_trip_member(trip_id));
create policy "members can access plan items" on public.plan_items for all using (exists (select 1 from public.day_plans d where d.id = day_plan_id and public.is_trip_member(d.trip_id)));
create policy "members can access travel segments" on public.travel_segments for all using (exists (select 1 from public.day_plans d where d.id = day_plan_id and public.is_trip_member(d.trip_id)));
create policy "members can access tasks" on public.tasks for all using (public.is_trip_member(trip_id));
create policy "members can access expenses" on public.expenses for all using (public.is_trip_member(trip_id));
create policy "members can access activities" on public.activity_suggestions for all using (public.is_trip_member(trip_id));

alter publication supabase_realtime add table public.day_plans;
alter publication supabase_realtime add table public.plan_items;
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.expenses;
alter publication supabase_realtime add table public.places;
alter publication supabase_realtime add table public.trip_members;
alter publication supabase_realtime add table public.places;
alter publication supabase_realtime add table public.trip_members;
