import { supa, type LeaderboardRow, type UserProfile } from '../context/AuthContext'

// ============================================================
// Dashboard stats — all from real DB records
// ============================================================

export type DashboardStats = {
  totalMembers: number
  publishedTopics: number
  totalProblems: number
  solvedProblems: number
  completedTopics: number
  groupCompletion: number
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const [members, topics, problems, solved, completed] = await Promise.all([
    supa.from('profiles').select('id', { count: 'exact', head: true }),
    supa.from('daily_topics').select('id', { count: 'exact', head: true }).eq('published', true),
    supa.from('practice_problems').select('id', { count: 'exact', head: true }),
    supa.from('problem_progress').select('id', { count: 'exact', head: true }).eq('solved', true),
    supa.from('topic_progress').select('id', { count: 'exact', head: true }).eq('completed', true),
  ])

  const totalProblems = problems.count ?? 0
  const solvedProblems = solved.count ?? 0

  return {
    totalMembers: members.count ?? 0,
    publishedTopics: topics.count ?? 0,
    totalProblems,
    solvedProblems,
    completedTopics: completed.count ?? 0,
    groupCompletion: totalProblems > 0 ? Math.round((solvedProblems / totalProblems) * 100) : 0,
  }
}

// ============================================================
// Leaderboard
// ============================================================

export async function fetchLeaderboard(): Promise<LeaderboardRow[]> {
  const { data, error } = await supa
    .from('student_leaderboard')
    .select('*')
    .order('total_xp', { ascending: false })

  if (error || !data) return []
  return data as LeaderboardRow[]
}

// ============================================================
// Topics
// ============================================================

export type Topic = {
  id: string
  created_by: string
  day_number: number
  title: string
  description: string | null
  content: string | null
  objectives: string[]
  difficulty: 'easy' | 'medium' | 'hard'
  scheduled_date: string
  deadline: string | null
  published: boolean
  created_at: string
}

export type TopicResource = {
  id: string
  topic_id: string
  title: string
  url: string
  resource_type: 'documentation' | 'youtube' | 'pdf' | 'website' | 'reference'
  description: string | null
}

export type TopicWithResources = Topic & { resources: TopicResource[] }

export async function fetchTopics(publishedOnly = false): Promise<Topic[]> {
  let q = supa.from('daily_topics').select('*').order('scheduled_date', { ascending: false })
  if (publishedOnly) q = q.eq('published', true)
  const { data, error } = await q
  if (error || !data) return []
  return data as Topic[]
}

export async function fetchTopicResources(topicId: string): Promise<TopicResource[]> {
  const { data, error } = await supa
    .from('topic_resources')
    .select('*')
    .eq('topic_id', topicId)
    .order('created_at')
  if (error || !data) return []
  return data as TopicResource[]
}

export async function upsertTopic(topic: Partial<Topic> & { id?: string }): Promise<{ error: string | null }> {
  const { error } = topic.id
    ? await supa.from('daily_topics').update(topic).eq('id', topic.id)
    : await supa.from('daily_topics').insert(topic)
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

export async function upsertResource(r: Partial<TopicResource> & { id?: string }): Promise<{ error: string | null }> {
  const { error } = r.id
    ? await supa.from('topic_resources').update(r).eq('id', r.id)
    : await supa.from('topic_resources').insert(r)
  return { error: error?.message ?? null }
}

export async function deleteResource(id: string): Promise<{ error: string | null }> {
  const { error } = await supa.from('topic_resources').delete().eq('id', id)
  return { error: error?.message ?? null }
}

// ============================================================
// Problems
// ============================================================

export type Problem = {
  id: string
  topic_id: string
  title: string
  description: string
  external_url: string | null
  difficulty: 'easy' | 'medium' | 'hard'
  xp_reward: number
  deadline: string | null
}

export type ProblemProgressRow = {
  id: string
  problem_id: string
  student_id: string
  solved: boolean
  submitted_url: string | null
  solved_at: string | null
}

export type ProblemWithProgress = Problem & { progress: ProblemProgressRow | null }

export async function fetchProblems(topicId?: string): Promise<Problem[]> {
  let q = supa.from('practice_problems').select('*').order('created_at')
  if (topicId) q = q.eq('topic_id', topicId)
  const { data, error } = await q
  if (error || !data) return []
  return data as Problem[]
}

export async function fetchProblemsWithMyProgress(topicId?: string): Promise<ProblemWithProgress[]> {
  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  const problems = await fetchProblems(topicId)
  if (!uid) return problems.map((p) => ({ ...p, progress: null }))

  const { data: prog } = await supa
    .from('problem_progress')
    .select('*')
    .eq('student_id', uid)

  const byId = new Map((prog ?? []).map((r) => [r.problem_id, r as ProblemProgressRow]))
  return problems.map((p) => ({ ...p, progress: byId.get(p.id) ?? null }))
}

export async function upsertProblem(p: Partial<Problem> & { id?: string }): Promise<{ error: string | null }> {
  const { error } = p.id
    ? await supa.from('practice_problems').update(p).eq('id', p.id)
    : await supa.from('practice_problems').insert(p)
  return { error: error?.message ?? null }
}

export async function deleteProblem(id: string): Promise<{ error: string | null }> {
  const { error } = await supa.from('practice_problems').delete().eq('id', id)
  return { error: error?.message ?? null }
}

// ============================================================
// Progress actions — via secure RPC (XP awarded server-side, once)
// ============================================================

export async function markProblemSolved(problemId: string, submittedUrl?: string) {
  const { data, error } = await supa.rpc('mark_problem_solved', {
    p_problem_id: problemId,
    p_submitted_url: submittedUrl ?? null,
  })
  if (error) return { ok: false, error: error.message }
  return data as { ok: boolean; duplicate?: boolean; xp_awarded?: boolean; xp?: number; error?: string }
}

export async function completeTopic(topicId: string) {
  const { data, error } = await supa.rpc('complete_topic', { p_topic_id: topicId })
  if (error) return { ok: false, error: error.message }
  return data as { ok: boolean; xp_awarded?: boolean; error?: string }
}

export async function awardWeeklyChallenge(studentId: string) {
  const { data, error } = await supa.rpc('award_weekly_challenge', { p_student_id: studentId })
  if (error) return { ok: false, error: error.message }
  return data as { ok: boolean; duplicate?: boolean; xp?: number; error?: string }
}

// ============================================================
// Student progress
// ============================================================

export type StudentStats = {
  solvedProblems: number
  totalProblems: number
  completedTopics: number
  totalPublishedTopics: number
  totalXP: number
  weeklyXP: number
  streak: number
  completion: number
}

export async function fetchMyStats(): Promise<StudentStats> {
  const { data: userData } = await supa.auth.getUser()
  const uid = userData.user?.id
  if (!uid) {
    return {
      solvedProblems: 0, totalProblems: 0, completedTopics: 0,
      totalPublishedTopics: 0, totalXP: 0, weeklyXP: 0, streak: 0, completion: 0,
    }
  }

  const [problems, solved, topics, compTopics, lb, streak] = await Promise.all([
    supa.from('practice_problems').select('id', { count: 'exact', head: true }),
    supa.from('problem_progress').select('id', { count: 'exact', head: true }).eq('student_id', uid).eq('solved', true),
    supa.from('daily_topics').select('id', { count: 'exact', head: true }).eq('published', true),
    supa.from('topic_progress').select('id', { count: 'exact', head: true }).eq('student_id', uid).eq('completed', true),
    supa.from('student_leaderboard').select('total_xp, weekly_xp').eq('id', uid).single(),
    supa.from('student_streaks').select('streak').eq('student_id', uid).single(),
  ])

  const totalProblems = problems.count ?? 0
  const solvedProblems = solved.count ?? 0

  return {
    solvedProblems,
    totalProblems,
    completedTopics: compTopics.count ?? 0,
    totalPublishedTopics: topics.count ?? 0,
    totalXP: (lb.data?.total_xp as number) ?? 0,
    weeklyXP: (lb.data?.weekly_xp as number) ?? 0,
    streak: (streak.data?.streak as number) ?? 0,
    completion: totalProblems > 0 ? Math.round((solvedProblems / totalProblems) * 100) : 0,
  }
}

export type XPTransaction = {
  id: string
  amount: number
  reason: string
  problem_id: string | null
  topic_id: string | null
  created_at: string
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
    .limit(50)
  if (error || !data) return []
  return data as XPTransaction[]
}

// ============================================================
// Student management (admin)
// ============================================================

export type StudentRow = UserProfile & {
  total_xp: number
  solved_problems: number
  completed_topics: number
  streak: number
}

export async function fetchStudents(): Promise<StudentRow[]> {
  const { data: profiles, error } = await supa
    .from('profiles')
    .select('*')
    .eq('role', 'student')
    .order('created_at')
  if (error || !profiles) return []

  const { data: lb } = await supa.from('student_leaderboard').select('*')
  const { data: streaks } = await supa.from('student_streaks').select('*')

  const lbMap = new Map((lb ?? []).map((r: LeaderboardRow) => [r.id, r]))
  const stMap = new Map((streaks ?? []).map((r: { student_id: string; streak: number }) => [r.student_id, r.streak]))

  return profiles.map((p) => ({
    ...(p as UserProfile),
    total_xp: (lbMap.get(p.id)?.total_xp as number) ?? 0,
    solved_problems: (lbMap.get(p.id)?.solved_problems as number) ?? 0,
    completed_topics: (lbMap.get(p.id)?.completed_topics as number) ?? 0,
    streak: (stMap.get(p.id) as number) ?? 0,
  }))
}

// Today's mission: latest published topic scheduled <= today (Asia/Kolkata)
export async function fetchTodaysMission(): Promise<Topic | null> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const { data, error } = await supa
    .from('daily_topics')
    .select('*')
    .eq('published', true)
    .lte('scheduled_date', today)
    .order('scheduled_date', { ascending: false })
    .limit(1)
  if (error || !data || data.length === 0) return null
  return data[0] as Topic
}