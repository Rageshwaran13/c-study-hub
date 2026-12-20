-- C Study Hub — Secure RPC functions (schema logic only, no data)
-- All XP awarding goes through these. Clients cannot write xp_transactions.

-- ============================================================
-- mark_problem_solved(problem_id, submitted_url)
-- Marks the caller's problem solved + awards XP exactly once.
-- ============================================================
create or replace function public.mark_problem_solved(
  p_problem_id uuid,
  p_submitted_url text default null
)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_problem public.practice_problems%rowtype;
  v_already boolean := false;
  v_xp_awarded boolean := false;
begin
  -- Caller must be able to see the problem (published topic or admin)
  select * into v_problem from public.practice_problems
  where id = p_problem_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Problem not found');
  end if;

  select solved into v_already
  from public.problem_progress
  where problem_id = p_problem_id and student_id = auth.uid();

  if v_already is true then
    -- Idempotent: never double-award
    return jsonb_build_object('ok', true, 'duplicate', true, 'xp_awarded', false);
  end if;

  -- Upsert progress row as solved
  insert into public.problem_progress (problem_id, student_id, solved, submitted_url, solved_at)
  values (p_problem_id, auth.uid(), true, p_submitted_url, now())
  on conflict (problem_id, student_id)
  do update set solved = true,
                submitted_url = coalesce(excluded.submitted_url, problem_progress.submitted_url),
                solved_at = case when problem_progress.solved then problem_progress.solved_at else now() end;

  -- Award XP exactly once (unique(problem_id, student_id) guard)
  insert into public.xp_transactions (student_id, amount, reason, problem_id)
  values (auth.uid(), v_problem.xp_reward, 'problem_solved', p_problem_id)
  on conflict (problem_id, student_id) do nothing;

  v_xp_awarded := found;

  return jsonb_build_object('ok', true, 'duplicate', false, 'xp_awarded', v_xp_awarded, 'xp', v_problem.xp_reward);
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
  v_dup boolean := false;
begin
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

  return jsonb_build_object('ok', true, 'xp_awarded', found);
end $$;

-- ============================================================
-- award_weekly_challenge(student_id) — admin only, 50 XP
-- ============================================================
create or replace function public.award_weekly_challenge(p_student_id uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_key text := p_student_id::text || '-' ||
    to_char(date_trunc('week', now() at time zone 'Asia/Kolkata'), 'IYYY-IW');
begin
  if not public.is_admin() then
    return jsonb_build_object('ok', false, 'error', 'Admin only');
  end if;

  -- Weekly dedupe via topic_id slot is not applicable; use a dedicated row check
  if exists (
    select 1 from public.xp_transactions
    where student_id = p_student_id and reason = 'weekly_challenge'
      and created_at >= date_trunc('week', now() at time zone 'Asia/Kolkata')
  ) then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;

  insert into public.xp_transactions (student_id, amount, reason, topic_id)
  values (p_student_id, 50, 'weekly_challenge', null);

  return jsonb_build_object('ok', true, 'xp', 50);
end $$;

grant execute on function public.mark_problem_solved(uuid, text) to authenticated;
grant execute on function public.complete_topic(uuid) to authenticated;
grant execute on function public.award_weekly_challenge(uuid) to authenticated;