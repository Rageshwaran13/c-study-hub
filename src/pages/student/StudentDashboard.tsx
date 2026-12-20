import { useEffect, useState } from 'react'
import { Card, Button } from '../../components/ui'
import { fetchTodaysMission, fetchProblemsWithMyProgress, type Topic, type ProblemWithProgress } from '../../services/api'

export function StudentDashboard() {
  const [mission, setMission] = useState<Topic | null>(null)
  const [problems, setProblems] = useState<ProblemWithProgress[]>([])

  useEffect(() => {
    async function load() {
      const [m, p] = await Promise.all([fetchTodaysMission(), fetchProblemsWithMyProgress()])
      setMission(m)
      setProblems(p)
    }
    load()
  }, [])

  return (
    <div className="p-6 text-white min-h-screen bg-gray-900">
      <h1 className="text-3xl font-bold mb-8">Welcome, Student</h1>
      {mission ? (
        <Card className="mb-8 p-6">
          <h2 className="text-2xl text-purple-400 font-bold">Today's Mission: {mission.title}</h2>
          <p className="mt-2 text-gray-300">{mission.description}</p>
        </Card>
      ) : (
        <Card className="p-16 text-center text-gray-500">No mission published yet.</Card>
      )}

      <div className="grid gap-4">
        {problems.map(p => (
          <Card key={p.id} className="p-4 flex justify-between items-center">
            <span>{p.title} - <span className={p.progress?.solved ? "text-green-500" : "text-yellow-500"}>
              {p.progress?.solved ? "Solved" : "Pending"}
            </span></span>
            <Button>View Problem</Button>
          </Card>
        ))}
      </div>
    </div>
  )
}
