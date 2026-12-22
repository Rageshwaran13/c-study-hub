import { useEffect, useState } from 'react'
import { Target } from 'lucide-react'
import { EmptyState, Spinner } from '../../components/ui'
import { fetchTodaysMission } from '../../services/api'
import type { Topic } from '../../types'
import { TopicDetail } from './TopicDetail'

export function TodaysMission() {
  const [mission, setMission] = useState<Topic | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchTodaysMission().then((m) => {
      if (!active) return
      setMission(m)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading today's mission…" />

  if (!mission) {
    return (
      <EmptyState
        title="No missions published yet."
        message="Your learning journey starts here. Check back once the Admin publishes today's C programming lesson."
        icon={<Target className="h-7 w-7" />}
      />
    )
  }

  return <TopicDetail overrideTopicId={mission.id} />
}
