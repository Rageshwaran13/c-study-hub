import { useEffect, useState } from 'react'
import { Button, Card } from '../components/ui'
import { fetchDashboardStats, type DashboardStats } from '../services/api'

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const data = await fetchDashboardStats()
      setStats(data)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div>Loading...</div>

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-purple-400">Admin Dashboard</h1>
        <p className="text-gray-400">C Study Hub — Manage your learning community</p>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <p className="text-sm text-gray-400">Total Members</p>
          <p className="text-3xl font-bold text-purple-400">{stats?.totalMembers ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-400">Published Topics</p>
          <p className="text-3xl font-bold text-purple-400">{stats?.publishedTopics ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-400">Problems Solved</p>
          <p className="text-3xl font-bold text-purple-400">{stats?.solvedProblems ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-gray-400">Group Completion</p>
          <p className="text-3xl font-bold text-purple-400">{stats?.groupCompletion ?? 0}%</p>
        </Card>
      </div>

      {/* Empty state when no topics exist */}
      {stats?.publishedTopics === 0 && (
        <Card className="text-center py-16">
          <h3 className="text-xl font-medium text-purple-400 mb-2">No topics published yet.</h3>
          <p className="text-gray-400 mb-4">Create your first daily topic to get started.</p>
          <Button variant="primary">Create Topic</Button>
        </Card>
      )}
    </div>
  )
}