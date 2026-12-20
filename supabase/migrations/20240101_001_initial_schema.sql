-- C Study Hub — Initial Schema (schema only, ZERO synthetic data)
-- Creates: tables, constraints, indexes, functions, triggers, RLS policies.
-- Inserts NO application records. Admin + students onboard via real emails.

-- ============================================================
-- 1. profiles
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'student' check (role in ('admin', 'student')),
  name text,
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'The seven members. Role assigned via admin-only path, never self-service.';

-- ============================================================
-- 2. daily_topics
-- ============================================================
create table if not exists public.daily_topics (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  day_number integer not null check (day_number > 0),
  title text not null,
  description text,
  content text,
  objectives text[] not null default '{}',
  difficulty text not null default 'easy' check (difficulty in ('easy', 'medium', 'hard')),
  scheduled_date date not null,
  deadline date,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (day_number)
);

-- ============================================================
-- 3. topic_resources
-- ============================================================
create table if not exists public.topic_resources (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.daily_topics (id) on delete cascade,
  title text not null,
  url text not null,
  resource_type text not null check (resource_type in ('documentation', 'youtube', 'pdf', 'website', 'reference')),
  description text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 4. practice_problems
-- ============================================================
create table if not exists public.practice_problems (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.daily_topics (id) on delete cascade,
  title text not null,
  description text not null,
  external_url text,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  xp_reward integer not null check (xp_reward > 0),
  deadline date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 5. problem_progress
-- ============================================================
create table if not exists public.problem_progress (
  id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.practice_problems (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  solved boolean not null default false,
  submitted_url text,
  solved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (problem_id, student_id)
);

-- ============================================================
-- 6. topic_progress
-- ============================================================
create table if not exists public.topic_progress (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.daily_topics (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (topic_id, student_id)
);

-- ============================================================
-- 7. xp_transactions — the single source of truth for XP
-- ============================================================
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  reason text not null check (reason in ('problem_solved', 'topic_completed', 'weekly_challenge')),
  problem_id uuid references public.practice_problems (id) on delete set null,
  topic_id uuid references public.daily_topics (id) on delete set null,
  created_at timestamptz not null default now(),
  -- Duplicate-reward guard: one XP row per problem per student
  unique (problem_id, student_id),
  check ((problem_id is not null) <> (topic_id is not null))
);

-- ============================================================
-- Indexes
-- ============================================================
create index if not exists idx_topics_published on public.daily_topics (published, scheduled_date desc);
create index if not exists idx_resources_topic on public.topic_resources (topic_id);
create index if not exists idx_problems_topic on public.practice_problems (topic_id);
create index if not exists idx_pp_student on public.problem_progress (student_id);
create index if not exists idx_pp_problem on public.problem_progress (problem_id);
create index if not exists idx_tp_student on public.topic_progress (student_id);
create index if not exists idx_xp_student on public.xp_transactions (student_id, created_at);

-- ============================================================
-- updated_at triggers
-- ============================================================
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_topics_updated on public.daily_topics;
create trigger trg_topics_updated before update on public.daily_topics
  for each row execute function public.tg_set_updated_at();

drop trigger if exists trg_problems_updated on public.practice_problems;
create trigger trg_problems_updated before update on public.practice_problems
  for each row execute function public.tg_set_updated_at();

drop trigger if exists trg_pp_updated on public.problem_progress;
create trigger trg_pp_updated before update on public.problem_progress
  for each row execute function public.tg_set_updated_at();

-- ============================================================
-- Secure profile creation: every new auth user gets a STUDENT profile.
-- Never 'admin' — promotion happens only via service role / admin SQL.
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role, name)
  values (new.id, coalesce(new.email, ''), 'student',
          coalesce(new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Derived views (server-side truth for dashboards/leaderboards)
-- ============================================================
create or replace view public.student_leaderboard as
select
  p.id,
  p.name,
  coalesce(sum(t.amount), 0)::int as total_xp,
  coalesce(sum(t.amount) filter (where t.created_at >= date_trunc('week', now() at time zone 'Asia/Kolkata')), 0)::int as weekly_xp,
  count(distinct pp.problem_id) filter (where pp.solved) as solved_problems,
  count(distinct tp.topic_id) filter (where tp.completed) as completed_topics
from public.profiles p
left join public.xp_transactions t on t.student_id = p.id
left join public.problem_progress pp on pp.student_id = p.id
left join public.topic_progress tp on tp.student_id = p.id
where p.role = 'student'
group by p.id, p.name;

-- Daily streak per student (Asia/Kolkata): consecutive days with XP activity ending today or yesterday.
create or replace view public.student_streaks as
select student_id,
  count(*)::int as streak
from (
  select student_id, d,
    d - (row_number() over (partition by student_id order by d desc))::int as grp
  from (
    select distinct student_id,
      (created_at at time zone 'Asia/Kolkata')::date as d
    from public.xp_transactions
  ) days
) grouped
where grp = (select max(grp2) from (
    select student_id s2, d,
      d - (row_number() over (partition by student_id order by d desc))::int as grp2
    from (
      select distinct student_id,
        (created_at at time zone 'Asia/Kolkata')::date as d
      from public.xp_transactions
    ) days2
  ) g where g.s2 = grouped.student_id
) x
group by student_id;

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles enable row level security;
alter table public.daily_topics enable row level security;
alter table public.topic_resources enable row level security;
alter table public.practice_problems enable row level security;
alter table public.problem_progress enable row level security;
alter table public.topic_progress enable row level security;
alter table public.xp_transactions enable row level security;

-- Helper: is the current user the admin?
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- profiles
drop policy if exists "profiles: read all authenticated" on public.profiles;
create policy "profiles: read all authenticated" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles: insert self only" on public.profiles;
create policy "profiles: insert self only" on public.profiles
  for insert to authenticated with check (id = auth.uid());
-- No update/delete policy: role can never be changed client-side.

-- daily_topics: students read published; admin full control
drop policy if exists "topics: students read published" on public.daily_topics;
create policy "topics: students read published" on public.daily_topics
  for select to authenticated using (published = true or public.is_admin());

drop policy if exists "topics: admin write" on public.daily_topics;
create policy "topics: admin write" on public.daily_topics
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- topic_resources
drop policy if exists "resources: read via published topic" on public.topic_resources;
create policy "resources: read via published topic" on public.topic_resources
  for select to authenticated using (
    public.is_admin()
    or exists (select 1 from public.daily_topics t where t.id = topic_id and t.published = true)
  );

drop policy if exists "resources: admin write" on public.topic_resources;
create policy "resources: admin write" on public.topic_resources
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- practice_problems
drop policy if exists "problems: read via published topic" on public.practice_problems;
create policy "problems: read via published topic" on public.practice_problems
  for select to authenticated using (
    public.is_admin()
    or exists (select 1 from public.daily_topics t where t.id = topic_id and t.published = true)
  );

drop policy if exists "problems: admin write" on public.practice_problems;
create policy "problems: admin write" on public.practice_problems
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- problem_progress: students read/update ONLY own rows; insert via RPC only.
-- No insert/update policy granting raw XP: solved+XP go through award_problem_xp().
drop policy if exists "pp: read own" on public.problem_progress;
create policy "pp: read own" on public.problem_progress
  for select to authenticated using (student_id = auth.uid() or public.is_admin());

-- topic_progress
drop policy if exists "tp: read own" on public.topic_progress;
create policy "tp: read own" on public.topic_progress
  for select to authenticated using (student_id = auth.uid() or public.is_admin());

-- xp_transactions: read own or admin. NO client writes — RPC only.
drop policy if exists "xp: read own" on public.xp_transactions;
create policy "xp: read own" on public.xp_transactions
  for select to authenticated using (student_id = auth.uid() or public.is_admin());