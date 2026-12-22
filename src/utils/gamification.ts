import type { Difficulty, StudentStats } from '../types'

export const XP_RULES = {
  easy: 10,
  medium: 20,
  hard: 30,
  topic: 15,
  weekly: 50,
} as const

export function defaultXPForDifficulty(difficulty: Difficulty): number {
  return XP_RULES[difficulty]
}

export type AchievementBadge = {
  id: string
  title: string
  description: string
  earned: boolean
  progressText: string
}

export function computeAchievements(stats: StudentStats): AchievementBadge[] {
  return [
    {
      id: 'first-solve',
      title: 'First Blood',
      description: 'Solve your first C practice problem',
      earned: stats.solvedProblems >= 1,
      progressText: `${Math.min(stats.solvedProblems, 1)}/1 solved`,
    },
    {
      id: 'five-solves',
      title: 'Pointer Apprentice',
      description: 'Solve 5 practice problems',
      earned: stats.solvedProblems >= 5,
      progressText: `${Math.min(stats.solvedProblems, 5)}/5 solved`,
    },
    {
      id: 'topic-finisher',
      title: 'Lesson Master',
      description: 'Complete 3 published daily topics',
      earned: stats.completedTopics >= 3,
      progressText: `${Math.min(stats.completedTopics, 3)}/3 topics`,
    },
    {
      id: 'streak-3',
      title: 'Consistent Coder',
      description: 'Maintain a 3-day study streak',
      earned: stats.streak >= 3,
      progressText: `${Math.min(stats.streak, 3)}/3 days`,
    },
    {
      id: 'streak-7',
      title: 'Weekly Warrior',
      description: 'Maintain a 7-day study streak',
      earned: stats.streak >= 7,
      progressText: `${Math.min(stats.streak, 7)}/7 days`,
    },
    {
      id: 'xp-100',
      title: 'Century Club',
      description: 'Earn 100 genuine XP',
      earned: stats.totalXP >= 100,
      progressText: `${Math.min(stats.totalXP, 100)}/100 XP`,
    },
  ]
}
