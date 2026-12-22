import { useEffect, useState } from 'react'
import { Flame, Trophy } from 'lucide-react'
import { Card, EmptyState, PageHeader, Spinner } from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { fetchLeaderboard } from '../../services/api'
import type { LeaderboardRow } from '../../types'

export function LeaderboardPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<LeaderboardRow[]>([])
  const [tab, setTab] = useState<'overall' | 'weekly'>('overall')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchLeaderboard().then((data) => {
      if (!active) return
      setRows(data)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading leaderboard…" />

  const sorted = [...rows].sort((a, b) =>
    tab === 'weekly' ? b.weekly_xp - a.weekly_xp : b.total_xp - a.total_xp
  )
  const hasActivity = sorted.some((r) => (tab === 'weekly' ? r.weekly_xp > 0 : r.total_xp > 0))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Group Leaderboard"
        subtitle="Rankings calculated strictly from genuine XP transactions (IST week resets Monday 00:00)."
        actions={
          <div className="inline-flex rounded-xl border border-white/10 bg-[#080b16] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setTab('overall')}
              className={`rounded-lg px-3.5 py-1.5 transition-colors cursor-pointer ${
                tab === 'overall'
                  ? 'bg-violet-600/25 text-violet-200 border border-violet-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Overall
            </button>
            <button
              type="button"
              onClick={() => setTab('weekly')}
              className={`rounded-lg px-3.5 py-1.5 transition-colors cursor-pointer ${
                tab === 'weekly'
                  ? 'bg-violet-600/25 text-violet-200 border border-violet-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              This Week (IST)
            </button>
          </div>
        }
      />

      {!hasActivity ? (
        <EmptyState
          title="No leaderboard rankings available yet."
          message="Rankings will appear automatically once students solve practice problems or complete daily topics."
          icon={<Trophy className="h-7 w-7" />}
        />
      ) : (
        <Card className="p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <th className="pb-3 font-medium">Rank</th>
                  <th className="pb-3 font-medium">Member</th>
                  <th className="pb-3 font-medium">Solved</th>
                  <th className="pb-3 font-medium">Topics</th>
                  <th className="pb-3 font-medium">Streak</th>
                  <th className="pb-3 font-medium text-right">
                    {tab === 'weekly' ? 'Weekly XP' : 'Total XP'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {sorted.map((row, idx) => {
                  const isMe = row.id === user?.id
                  const xpVal = tab === 'weekly' ? row.weekly_xp : row.total_xp
                  return (
                    <tr
                      key={row.id}
                      className={isMe ? 'bg-violet-500/10' : 'hover:bg-white/[0.02]'}
                    >
                      <td className="py-3.5 font-mono font-bold text-violet-400">#{idx + 1}</td>
                      <td className="py-3.5 font-medium text-slate-100">
                        {row.name || 'Student'}
                        {isMe && (
                          <span className="ml-2 rounded-full bg-violet-500/20 px-2 py-0.5 text-[11px] text-violet-300">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 text-slate-300">{row.solved_problems}</td>
                      <td className="py-3.5 text-slate-300">{row.completed_topics}</td>
                      <td className="py-3.5">
                        <span className="inline-flex items-center gap-1 text-cyan-300">
                          <Flame className="h-3.5 w-3.5" />
                          {row.streak ?? 0}d
                        </span>
                      </td>
                      <td className="py-3.5 text-right font-bold text-violet-300">{xpVal} XP</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
