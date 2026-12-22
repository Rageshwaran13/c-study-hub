import { supa } from '../lib/supabase'
import { getLastNDaysIST, getTodayIST } from '../utils/date'
import type {
  DashboardStats,
  Difficulty,
  GroupAnalyticsData,
  Invitation,
  LeaderboardRow,
  Problem,
  ProblemProgressRow,
  ProblemWithProgress,
  StudentDetailData,
  StudentRow,
  StudentStats,
  Topic,
  TopicProgressRow,
  TopicResource,
  UserProfile,
  XPTransaction,
} from '../types'

// ============================================================
// Dashboard stats — strictly from real Supabase records
// ============================================================

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const [members, students, topics, pubTopics, problems, solved, completed, lb] = await Promise.all([
    supa.from('profiles').select('id', { count: 'exact', head: true }),
    supa.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supa.from('daily_topics').select('id', { count: 'exact', head: true }),
    supa.from('daily_topics').select('id', { count: 'exact', head: true }).eq('published', true),
    supa.from('practice_problems').select('id', { count: 'exact', head: true }),
    supa.from('problem_progress').select('id', { count: 'exact', head: true }).eq('solved', true),
    supa.from('topic_progress').select('id', { count: 'exact', head: true }).eq('completed', true),
    supa.from('student_leaderboard').select('total_xp'),
  ])

  const studentCount = students.count ?? 0
  const totalProblems = problems.count ?? 0
  const solvedProblems = solved.count ?? 0
  const totalPossible = studentCount * totalProblems
  const totalXP = (lb.data ?? []).reduce((sum, r) => sum + ((r.total_xp as number) ?? 0), 0)

  return {
    totalMembers: members.count ?? 0,
    studentCount,
    publishedTopics: pubTopics.count ?? 0,
    totalTopics: topics.count ?? 0,
    totalProblems,
    solvedProblems,
    completedTopics: completed.count ?? 0,
    totalXP,
    groupCompletion: totalPossible > 0 ? Math.round((solvedProblems / totalPossible) * 100) : 0,
  }
}

// ============================================================
// Leaderboard
// ============================================================

export async function fetchLeaderboard(): Promise<LeaderboardRow[]> {
  const [{ data, error }, { data: streaks }] = await Promise.all([
    supa.from('student_leaderboard').select('*').order('total_xp', { ascending: false }),
    supa.from('student_streaks').select('*'),
  ])

  if (error || !data) return []
  const streakMap = new Map(
    (streaks ?? []).map((s: { student_id: string; streak: number }) => [s.student_id, s.streak])
  )
  return (data as LeaderboardRow[]).map((row) => ({
    ...row,
    streak: streakMap.get(row.id) ?? 0,
  }))
}

// ============================================================
// Topics & Resources
// ============================================================

export async function fetchTopics(publishedOnly = false): Promise<Topic[]> {
  let q = supa.from('daily_topics').select('*').order('day_number', { ascending: false })
  if (publishedOnly) q = q.eq('published', true)
  const { data, error } = await q
  if (error || !data) return []
  return data as Topic[]
}

export async function fetchTopicById(id: string): Promise<Topic | null> {
  const { data, error } = await supa.from('daily_topics').select('*').eq('id', id).maybeSingle()
  if (error || !data) return null
  return data as Topic
}

export async function fetchTodaysMission(): Promise<Topic | null> {
  const today = getTodayIST()
  const { data, error } = await supa
    .from('daily_topics')
    .select('*')
    .eq('published', true)
    .lte('scheduled_date', today)
    .order('scheduled_date', { ascending: false })
    .order('day_number', { ascending: false })
    .limit(1)
  if (error || !data || data.length === 0) return null
  return data[0] as Topic
}

export async function fetchTopicResources(topicId?: string): Promise<TopicResource[]> {
  let q = supa.from('topic_resources').select('*').order('created_at', { ascending: true })
  if (topicId) q = q.eq('topic_id', topicId)
  const { data, error } = await q
  if (error || !data) return []
  return data as TopicResource[]
}

export async function upsertTopic(
  topic: Partial<Topic> & { id?: string }
): Promise<{ error: string | null }> {
  if (topic.id) {
    const { id, ...rest } = topic
    const { error } = await supa.from('daily_topics').update(rest).eq('id', id)
    return { error: error?.message ?? null }
  }
  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return { error: 'Not authenticated' }
  const { error } = await supa.from('daily_topics').insert({ ...topic, created_by: uid })
  return { error: error?.message ?? null }
}

export async function setTopicPublished(id: string, published: boolean): Promise<{ error: string | null }> {
  const { error } = await supa.from('daily_topics').update({ published }).eq('id', id)
  return { error: error?.message ?? null }
}

export async function deleteTopic(id: string): Promise<{ error: string | null }> {
  const { error } = await supa.from('daily_topics').delete().eq('id', id)
  return { error: error?.message ?? null }
}

export async function upsertResource(
  r: Partial<TopicResource> & { id?: string }
): Promise<{ error: string | null }> {
  if (r.id) {
    const { id, ...rest } = r
    const { error } = await supa.from('topic_resources').update(rest).eq('id', id)
    return { error: error?.message ?? null }
  }
  const { error } = await supa.from('topic_resources').insert(r)
  return { error: error?.message ?? null }
}

export async function deleteResource(id: string): Promise<{ error: string | null }> {
  const { error } = await supa.from('topic_resources').delete().eq('id', id)
  return { error: error?.message ?? null }
}

// ============================================================
// Practice Problems
// ============================================================

export async function fetchProblems(topicId?: string): Promise<Problem[]> {
  let q = supa.from('practice_problems').select('*').order('created_at', { ascending: true })
  if (topicId) q = q.eq('topic_id', topicId)
  const { data, error } = await q
  if (error || !data) return []
  return data as Problem[]
}

export async function fetchProblemsWithMyProgress(topicId?: string): Promise<ProblemWithProgress[]> {
  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  const [problems, topics] = await Promise.all([fetchProblems(topicId), fetchTopics(false)])
  const topicMap = new Map(topics.map((t) => [t.id, t]))

  if (!uid) {
    return problems.map((p) => ({
      ...p,
      topic_title: topicMap.get(p.topic_id)?.title,
      topic_day: topicMap.get(p.topic_id)?.day_number,
      progress: null,
    }))
  }

  const { data: prog } = await supa.from('problem_progress').select('*').eq('student_id', uid)
  const byId = new Map((prog ?? []).map((r) => [r.problem_id, r as ProblemProgressRow]))

  return problems.map((p) => ({
    ...p,
    topic_title: topicMap.get(p.topic_id)?.title,
    topic_day: topicMap.get(p.topic_id)?.day_number,
    progress: byId.get(p.id) ?? null,
  }))
}

export async function upsertProblem(
  p: Partial<Problem> & { id?: string }
): Promise<{ error: string | null }> {
  if (p.id) {
    const { id, ...rest } = p
    const { error } = await supa.from('practice_problems').update(rest).eq('id', id)
    return { error: error?.message ?? null }
  }
  const { error } = await supa.from('practice_problems').insert(p)
  return { error: error?.message ?? null }
}

export async function deleteProblem(id: string): Promise<{ error: string | null }> {
  const { error } = await supa.from('practice_problems').delete().eq('id', id)
  return { error: error?.message ?? null }
}

// ============================================================
// Secure RPC actions (XP awarded server-side, duplicate-proof)
// ============================================================

export async function markProblemSolved(problemId: string, submittedUrl?: string) {
  const { data, error } = await supa.rpc('mark_problem_solved', {
    p_problem_id: problemId,
    p_submitted_url: submittedUrl?.trim() || null,
  })
  if (error) return { ok: false, error: error.message }
  return data as { ok: boolean; duplicate?: boolean; xp_awarded?: boolean; xp?: number; error?: string }
}

export async function completeTopic(topicId: string) {
  const { data, error } = await supa.rpc('complete_topic', { p_topic_id: topicId })
  if (error) return { ok: false, error: error.message }
  return data as { ok: boolean; xp_awarded?: boolean; xp?: number; error?: string }
}

export async function awardWeeklyChallenge(studentId: string) {
  const { data, error } = await supa.rpc('award_weekly_challenge', { p_student_id: studentId })
  if (error) return { ok: false, error: error.message }
  return data as { ok: boolean; duplicate?: boolean; xp_awarded?: boolean; xp?: number; error?: string }
}

export async function updateMyName(name: string) {
  const { data, error } = await supa.rpc('update_my_name', { p_name: name })
  if (error) return { ok: false, error: error.message }
  return data as { ok: boolean; name?: string; error?: string }
}

export async function checkInvitation(email: string): Promise<boolean> {
  const { data, error } = await supa.rpc('check_invitation', { p_email: email })
  if (error || !data) return false
  return Boolean((data as { invited?: boolean }).invited)
}

// ============================================================
// Student progress & XP history
// ============================================================

export async function fetchMyTopicProgress(): Promise<Set<string>> {
  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return new Set()
  const { data } = await supa
    .from('topic_progress')
    .select('topic_id')
    .eq('student_id', uid)
    .eq('completed', true)
  return new Set((data ?? []).map((r: { topic_id: string }) => r.topic_id))
}

export async function fetchMyStats(): Promise<StudentStats> {
  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  if (!uid) {
    return {
      solvedProblems: 0,
      pendingProblems: 0,
      totalProblems: 0,
      completedTopics: 0,
      totalPublishedTopics: 0,
      totalXP: 0,
      weeklyXP: 0,
      streak: 0,
      completion: 0,
    }
  }

  const [problems, solved, topics, compTopics, lb, streak] = await Promise.all([
    supa.from('practice_problems').select('id', { count: 'exact', head: true }),
    supa.from('problem_progress').select('id', { count: 'exact', head: true }).eq('student_id', uid).eq('solved', true),
    supa.from('daily_topics').select('id', { count: 'exact', head: true }).eq('published', true),
    supa.from('topic_progress').select('id', { count: 'exact', head: true }).eq('student_id', uid).eq('completed', true),
    supa.from('student_leaderboard').select('total_xp, weekly_xp').eq('id', uid).maybeSingle(),
    supa.from('student_streaks').select('streak').eq('student_id', uid).maybeSingle(),
  ])

  const totalProblems = problems.count ?? 0
  const solvedProblems = solved.count ?? 0

  return {
    solvedProblems,
    pendingProblems: Math.max(0, totalProblems - solvedProblems),
    totalProblems,
    completedTopics: compTopics.count ?? 0,
    totalPublishedTopics: topics.count ?? 0,
    totalXP: (lb.data?.total_xp as number) ?? 0,
    weeklyXP: (lb.data?.weekly_xp as number) ?? 0,
    streak: (streak.data?.streak as number) ?? 0,
    completion: totalProblems > 0 ? Math.round((solvedProblems / totalProblems) * 100) : 0,
  }
}

export async function fetchMyXPHistory(): Promise<XPTransaction[]> {
  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return []
  const { data, error } = await supa
    .from('xp_transactions')
    .select('*')
    .eq('student_id', uid)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error || !data) return []
  return data as XPTransaction[]
}

// ============================================================
// Admin: Student monitoring, invitations & group analytics
// ============================================================

export async function fetchStudents(): Promise<StudentRow[]> {
  const [{ data: profiles, error }, { data: lb }, { data: streaks }, { count: totalProblems }] =
    await Promise.all([
      supa.from('profiles').select('*').eq('role', 'student').order('created_at'),
      supa.from('student_leaderboard').select('*'),
      supa.from('student_streaks').select('*'),
      supa.from('practice_problems').select('id', { count: 'exact', head: true }),
    ])

  if (error || !profiles) return []

  const lbMap = new Map((lb ?? []).map((r: LeaderboardRow) => [r.id, r]))
  const stMap = new Map(
    (streaks ?? []).map((r: { student_id: string; streak: number }) => [r.student_id, r.streak])
  )
  const problemTotal = totalProblems ?? 0

  return (profiles as UserProfile[]).map((p) => {
    const row = lbMap.get(p.id)
    const solved = row?.solved_problems ?? 0
    return {
      ...p,
      total_xp: row?.total_xp ?? 0,
      weekly_xp: row?.weekly_xp ?? 0,
      solved_problems: solved,
      pending_problems: Math.max(0, problemTotal - solved),
      completed_topics: row?.completed_topics ?? 0,
      completion_percent: problemTotal > 0 ? Math.round((solved / problemTotal) * 100) : 0,
      streak: stMap.get(p.id) ?? 0,
      last_activity: row?.last_activity ?? null,
    }
  })
}

export async function fetchStudentDetail(studentId: string): Promise<StudentDetailData | null> {
  const [
    { data: profile },
    { data: topics },
    { data: problems },
    { data: pp },
    { data: tp },
    { data: xp },
    { data: lb },
    { data: streak },
  ] = await Promise.all([
    supa.from('profiles').select('*').eq('id', studentId).maybeSingle(),
    supa.from('daily_topics').select('*').order('day_number', { ascending: false }),
    supa.from('practice_problems').select('*').order('created_at', { ascending: true }),
    supa.from('problem_progress').select('*').eq('student_id', studentId),
    supa.from('topic_progress').select('*').eq('student_id', studentId).eq('completed', true),
    supa.from('xp_transactions').select('*').eq('student_id', studentId).order('created_at', { ascending: false }),
    supa.from('student_leaderboard').select('*').eq('id', studentId).maybeSingle(),
    supa.from('student_streaks').select('streak').eq('student_id', studentId).maybeSingle(),
  ])

  if (!profile) return null

  const topicList = (topics ?? []) as Topic[]
  const topicMap = new Map(topicList.map((t) => [t.id, t]))
  const ppMap = new Map((pp ?? []).map((r) => [r.problem_id, r as ProblemProgressRow]))
  const problemList = ((problems ?? []) as Problem[]).map((p) => ({
    ...p,
    topic_title: topicMap.get(p.topic_id)?.title,
    topic_day: topicMap.get(p.topic_id)?.day_number,
    progress: ppMap.get(p.id) ?? null,
  }))

  const solvedCount = problemList.filter((p) => p.progress?.solved).length
  const totalProblems = problemList.length
  const completedTopicIds = (tp ?? []).map((r: TopicProgressRow) => r.topic_id)
  const publishedCount = topicList.filter((t) => t.published).length

  return {
    profile: profile as UserProfile,
    stats: {
      solvedProblems: solvedCount,
      pendingProblems: Math.max(0, totalProblems - solvedCount),
      totalProblems,
      completedTopics: completedTopicIds.length,
      totalPublishedTopics: publishedCount,
      totalXP: (lb?.total_xp as number) ?? 0,
      weeklyXP: (lb?.weekly_xp as number) ?? 0,
      streak: (streak?.streak as number) ?? 0,
      completion: totalProblems > 0 ? Math.round((solvedCount / totalProblems) * 100) : 0,
    },
    problems: problemList,
    completedTopicIds,
    topics: topicList,
    xpHistory: (xp ?? []) as XPTransaction[],
  }
}

export async function fetchInvitations(): Promise<Invitation[]> {
  const { data, error } = await supa
    .from('invitations')
    .select('*')
    .order('created_at', { ascending: false })
  if (error || !data) return []
  return data as Invitation[]
}

export async function createInvitationRecord(
  email: string,
  name: string
): Promise<{ ok: boolean; emailSent: boolean; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase()
  const cleanName = name.trim()
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, emailSent: false, error: 'Enter a valid email address.' }
  }

  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  if (!uid) return { ok: false, emailSent: false, error: 'Not authenticated.' }

  const { data: fnData, error: fnErr } = await supa.functions.invoke('invite-student', {
    body: {
      email: cleanEmail,
      name: cleanName,
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  })

  if (!fnErr && fnData?.ok) {
    return { ok: true, emailSent: true, error: null }
  }

  const { data: existing } = await supa
    .from('invitations')
    .select('id')
    .ilike('email', cleanEmail)
    .maybeSingle()

  if (existing) {
    const { error } = await supa
      .from('invitations')
      .update({ name: cleanName || null, status: 'pending' })
      .eq('id', existing.id)
    return { ok: !error, emailSent: false, error: error?.message ?? null }
  }

  const { error } = await supa.from('invitations').insert({
    email: cleanEmail,
    name: cleanName || null,
    invited_by: uid,
    status: 'pending',
  })
  return { ok: !error, emailSent: false, error: error?.message ?? null }
}

export async function deleteInvitation(id: string): Promise<{ error: string | null }> {
  const { error } = await supa.from('invitations').delete().eq('id', id)
  return { error: error?.message ?? null }
}

export async function fetchGroupAnalytics(): Promise<GroupAnalyticsData> {
  const [stats, { data: topics }, { data: problems }, { data: pp }, { data: tp }, { data: xp }] =
    await Promise.all([
      fetchDashboardStats(),
      supa.from('daily_topics').select('*').order('day_number', { ascending: true }),
      supa.from('practice_problems').select('*'),
      supa.from('problem_progress').select('problem_id, solved').eq('solved', true),
      supa.from('topic_progress').select('topic_id, completed').eq('completed', true),
      supa.from('xp_transactions').select('amount, created_at').order('created_at', { ascending: true }),
    ])

  const topicList = (topics ?? []) as Topic[]
  const problemList = (problems ?? []) as Problem[]
  const solvedRows = (pp ?? []) as Array<{ problem_id: string; solved: boolean }>
  const completedRows = (tp ?? []) as Array<{ topic_id: string; completed: boolean }>
  const xpRows = (xp ?? []) as Array<{ amount: number; created_at: string }>

  const solvedByProblem = new Map<string, number>()
  for (const r of solvedRows) {
    solvedByProblem.set(r.problem_id, (solvedByProblem.get(r.problem_id) ?? 0) + 1)
  }

  const completedByTopic = new Map<string, number>()
  for (const r of completedRows) {
    completedByTopic.set(r.topic_id, (completedByTopic.get(r.topic_id) ?? 0) + 1)
  }

  const topicBreakdown = topicList.map((t) => {
    const tProblems = problemList.filter((p) => p.topic_id === t.id)
    const solvedCount = tProblems.reduce((sum, p) => sum + (solvedByProblem.get(p.id) ?? 0), 0)
    return {
      id: t.id,
      day_number: t.day_number,
      title: t.title,
      completedCount: completedByTopic.get(t.id) ?? 0,
      studentCount: stats.studentCount,
      problemCount: tProblems.length,
      solvedCount,
    }
  })

  const difficulties: Difficulty[] = ['easy', 'medium', 'hard']
  const difficultyBreakdown = difficulties.map((d) => {
    const matching = problemList.filter((p) => p.difficulty === d)
    const solved = matching.reduce((sum, p) => sum + (solvedByProblem.get(p.id) ?? 0), 0)
    return { difficulty: d, total: matching.length, solved }
  })

  const days = getLastNDaysIST(7)
  const xpByDay = new Map<string, number>()
  for (const row of xpRows) {
    const day = getTodayIST(new Date(row.created_at))
    xpByDay.set(day, (xpByDay.get(day) ?? 0) + row.amount)
  }
  const dailyXP = days.map((d) => ({
    date: d.date,
    label: d.label,
    xp: xpByDay.get(d.date) ?? 0,
  }))

  return {
    stats,
    topicBreakdown,
    difficultyBreakdown,
    dailyXP,
  }
}
