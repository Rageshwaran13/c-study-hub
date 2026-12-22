export type Role = 'admin' | 'student'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type ResourceType = 'documentation' | 'youtube' | 'pdf' | 'website' | 'reference'

export type UserProfile = {
  id: string
  email: string
  role: Role
  name: string | null
  created_at: string
}

export type Invitation = {
  id: string
  email: string
  name: string | null
  invited_by: string
  status: 'pending' | 'accepted'
  created_at: string
  accepted_at: string | null
}

export type Topic = {
  id: string
  created_by: string
  day_number: number
  title: string
  description: string | null
  content: string | null
  objectives: string[]
  difficulty: Difficulty
  scheduled_date: string
  deadline: string | null
  published: boolean
  created_at: string
  updated_at: string
}

export type TopicResource = {
  id: string
  topic_id: string
  title: string
  url: string
  resource_type: ResourceType
  description: string | null
  created_at: string
}

export type Problem = {
  id: string
  topic_id: string
  title: string
  description: string
  external_url: string | null
  difficulty: Difficulty
  xp_reward: number
  deadline: string | null
  created_at: string
  updated_at: string
}

export type ProblemProgressRow = {
  id: string
  problem_id: string
  student_id: string
  solved: boolean
  submitted_url: string | null
  solved_at: string | null
}

export type ProblemWithProgress = Problem & {
  topic_title?: string
  topic_day?: number
  progress: ProblemProgressRow | null
}

export type TopicProgressRow = {
  id: string
  topic_id: string
  student_id: string
  completed: boolean
  completed_at: string | null
}

export type XPTransaction = {
  id: string
  student_id: string
  amount: number
  reason: 'problem_solved' | 'topic_completed' | 'weekly_challenge'
  problem_id: string | null
  topic_id: string | null
  created_at: string
}

export type LeaderboardRow = {
  id: string
  name: string | null
  total_xp: number
  weekly_xp: number
  solved_problems: number
  completed_topics: number
  last_activity: string | null
  streak?: number
}

export type StudentRow = UserProfile & {
  total_xp: number
  weekly_xp: number
  solved_problems: number
  pending_problems: number
  completed_topics: number
  completion_percent: number
  streak: number
  last_activity: string | null
}

export type DashboardStats = {
  totalMembers: number
  studentCount: number
  publishedTopics: number
  totalTopics: number
  totalProblems: number
  solvedProblems: number
  completedTopics: number
  totalXP: number
  groupCompletion: number
}

export type StudentStats = {
  solvedProblems: number
  pendingProblems: number
  totalProblems: number
  completedTopics: number
  totalPublishedTopics: number
  totalXP: number
  weeklyXP: number
  streak: number
  completion: number
}

export type StudentDetailData = {
  profile: UserProfile
  stats: StudentStats
  problems: ProblemWithProgress[]
  completedTopicIds: string[]
  topics: Topic[]
  xpHistory: XPTransaction[]
}

export type GroupAnalyticsData = {
  stats: DashboardStats
  topicBreakdown: Array<{
    id: string
    day_number: number
    title: string
    completedCount: number
    studentCount: number
    problemCount: number
    solvedCount: number
  }>
  difficultyBreakdown: Array<{
    difficulty: Difficulty
    total: number
    solved: number
  }>
  dailyXP: Array<{
    date: string
    label: string
    xp: number
  }>
}
