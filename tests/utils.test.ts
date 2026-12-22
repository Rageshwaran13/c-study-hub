import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatISTDate,
  getLastNDaysIST,
  getTodayIST,
  isDeadlinePassed,
  isSafeHttpUrl,
} from '../src/utils/date.ts'
import {
  XP_RULES,
  computeAchievements,
  defaultXPForDifficulty,
} from '../src/utils/gamification.ts'

test('getTodayIST formats YYYY-MM-DD in Asia/Kolkata', () => {
  // 2026-12-21 20:00:00 UTC is 2026-12-22 01:30:00 IST
  const utcLate = new Date('2026-12-21T20:00:00Z')
  assert.equal(getTodayIST(utcLate), '2026-12-22')
})

test('formatISTDate handles YYYY-MM-DD and null safely', () => {
  assert.equal(formatISTDate(null), '—')
  assert.match(formatISTDate('2026-12-22'), /22 Dec 2026/)
})

test('isDeadlinePassed compares against IST date', () => {
  const now = new Date('2026-12-22T06:00:00Z') // 2026-12-22 IST
  assert.equal(isDeadlinePassed('2026-12-21', now), true)
  assert.equal(isDeadlinePassed('2026-12-22', now), false)
  assert.equal(isDeadlinePassed(null, now), false)
})

test('getLastNDaysIST returns N consecutive IST dates ending today', () => {
  const now = new Date('2026-12-22T06:00:00Z')
  const days = getLastNDaysIST(7, now)
  assert.equal(days.length, 7)
  assert.equal(days[0].date, '2026-12-16')
  assert.equal(days[6].date, '2026-12-22')
})

test('isSafeHttpUrl rejects javascript: and invalid URLs', () => {
  assert.equal(isSafeHttpUrl('https://github.com/user/repo'), true)
  assert.equal(isSafeHttpUrl('http://example.com/problem'), true)
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false)
  assert.equal(isSafeHttpUrl('not-a-url'), false)
  assert.equal(isSafeHttpUrl(''), false)
})

test('XP rules match specification', () => {
  assert.equal(defaultXPForDifficulty('easy'), 10)
  assert.equal(defaultXPForDifficulty('medium'), 20)
  assert.equal(defaultXPForDifficulty('hard'), 30)
  assert.equal(XP_RULES.topic, 15)
  assert.equal(XP_RULES.weekly, 50)
})

test('computeAchievements unlocks strictly from real stats', () => {
  const empty = computeAchievements({
    solvedProblems: 0,
    pendingProblems: 0,
    totalProblems: 0,
    completedTopics: 0,
    totalPublishedTopics: 0,
    totalXP: 0,
    weeklyXP: 0,
    streak: 0,
    completion: 0,
  })
  assert.equal(empty.every((b) => !b.earned), true)

  const active = computeAchievements({
    solvedProblems: 5,
    pendingProblems: 1,
    totalProblems: 6,
    completedTopics: 3,
    totalPublishedTopics: 3,
    totalXP: 120,
    weeklyXP: 50,
    streak: 7,
    completion: 83,
  })
  assert.equal(active.every((b) => b.earned), true)
})
