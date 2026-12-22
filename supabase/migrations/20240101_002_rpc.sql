-- C Study Hub — Secure RPC functions (schema logic only, no data)
-- All XP awarding and profile name updates go through these.

-- ============================================================
-- mark_problem_solved(problem_id, submitted_url)
-- Marks caller's problem solved + awards XP exactly once.
-- Allows updating submitted_url later without re-awarding XP.
-- ============================================================
create or replace function public.mark_problem_solved(
  p_problem_id uuid,
  p_submitted_url text default null
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_problem public.practice_problems%rowtype;
  v_published boolean := false;
  v_already boolean := false;
  v_xp_awarded boolean := false;
  v_clean_url text := nullif(trim(coalesce(p_submitted_url, '')), '');
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Not authenticated');
  end if;

  if v_clean_url is not null and v_clean_url !~* '^https?://' then
    return jsonb_build_object('ok', false, 'error', 'Submission URL must start with http:// or https://');
  end if;

  select * into v_problem
  from public.practice_problems
  where id = p_problem_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Problem not found');
  end if;

  select published into v_published
  from public.daily_topics
  where id = v_problem.topic_id;

  if v_published is not true and not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Problem is not published yet');
  end if;

  select solved into v_already
  from public.problem_progress
  where problem_id = p_problem_id and student_id = auth.uid();

  insert into public.problem_progress (problem_id, student_id, solved, submitted_url, solved_at)
  values (p_problem_id, auth.uid(), true, v_clean_url, now())
  on conflict (problem_id, student_id)
  do update set
    solved = true,
    submitted_url = coalesce(excluded.submitted_url, problem_progress.submitted_url),
    solved_at = coalesce(problem_progress.solved_at, now());

  if v_already is true then
    return jsonb_build_object('ok', true, 'duplicate', true, 'xp_awarded', false);
  end if;

  insert into public.xp_transactions (student_id, amount, reason, problem_id)
  values (auth.uid(), v_problem.xp_reward, 'problem_solved', p_problem_id)
  on conflict (problem_id, student_id) do nothing;

  v_xp_awarded := found;

  return jsonb_build_object(
    'ok', true,
    'duplicate', not v_xp_awarded,
    'xp_awarded', v_xp_awarded,
    'xp', case when v_xp_awarded then v_problem.xp_reward else 0 end
  );
end $$;

-- ============================================================
-- complete_topic(topic_id)
-- Marks caller's topic completed + awards 15 XP exactly once.
-- ============================================================
create or replace function public.complete_topic(p_topic_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_published boolean;
  v_xp_awarded boolean := false;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Not authenticated');
  end if;

  select published into v_published from public.daily_topics where id = p_topic_id;
  if v_published is not true then
    return jsonb_build_object('ok', false, 'error', 'Topic not published');
  end if;

  insert into public.topic_progress (topic_id, student_id, completed, completed_at)
  values (p_topic_id, auth.uid(), true, now())
  on conflict (topic_id, student_id) do update
    set completed = true,
        completed_at = coalesce(topic_progress.completed_at, now());

  insert into public.xp_transactions (student_id, amount, reason, topic_id)
  values (auth.uid(), 15, 'topic_completed', p_topic_id)
  on conflict (topic_id, student_id) do nothing;

  v_xp_awarded := found;

  return jsonb_build_object('ok', true, 'xp_awarded', v_xp_awarded, 'xp', case when v_xp_awarded then 15 else 0 end);
end $$;

-- ============================================================
-- award_weekly_challenge(student_id) — admin only, 50 XP once per IST week
-- ============================================================
create or replace function public.award_weekly_challenge(p_student_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_week_start timestamptz := (date_trunc('week', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Admin only');
  end if;

  if not exists (select 1 from public.profiles where id = p_student_id and role = 'student') then
    return jsonb_build_object('ok', false, 'error', 'Student not found');
  end if;

  if exists (
    select 1 from public.xp_transactions
    where student_id = p_student_id
      and reason = 'weekly_challenge'
      and created_at >= v_week_start
  ) then
    return jsonb_build_object('ok', true, 'duplicate', true, 'xp_awarded', false);
  end if;

  insert into public.xp_transactions (student_id, amount, reason, problem_id, topic_id)
  values (p_student_id, 50, 'weekly_challenge', null, null);

  return jsonb_build_object('ok', true, 'duplicate', false, 'xp_awarded', true, 'xp', 50);
end $$;

-- ============================================================
-- update_my_name(name) — allows user to update display name only, never role
-- ============================================================
create or replace function public.update_my_name(p_name text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_clean text := nullif(trim(coalesce(p_name, '')), '');
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Not authenticated');
  end if;
  if v_clean is null or length(v_clean) > 80 then
    return jsonb_build_object('ok', false, 'error', 'Name must be 1 to 80 characters');
  end if;

  update public.profiles set name = v_clean where id = auth.uid();
  return jsonb_build_object('ok', true, 'name', v_clean);
end $$;

-- ============================================================
-- check_invitation(email) — safe boolean check for invited onboarding
-- ============================================================
create or replace function public.check_invitation(p_email text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_invited boolean := false;
begin
  select exists (
    select 1 from public.invitations
    where lower(email) = lower(trim(coalesce(p_email, '')))
      and status = 'pending'
  ) into v_invited;

  return jsonb_build_object('invited', v_invited);
end $$;

grant execute on function public.mark_problem_solved(uuid, text) to authenticated;
grant execute on function public.complete_topic(uuid) to authenticated;
grant execute on function public.award_weekly_challenge(uuid) to authenticated;
grant execute on function public.update_my_name(text) to authenticated;
grant execute on function public.check_invitation(text) to anon, authenticated;
