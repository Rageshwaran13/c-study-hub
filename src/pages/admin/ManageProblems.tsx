import { useEffect, useState } from 'react'
import { Button, Card } from '../../components/ui'
import { fetchProblems, deleteProblem, type Problem } from '../../services/api'

export function ManageProblems() {
  const [problems, setProblems] = useState<Problem[]>([])

  const loadProblems = async () => {
    const data = await fetchProblems()
    setProblems(data)
  }

  useEffect(() => { loadProblems() }, [])

  const handleDelete = async (id: string) => {
    if (confirm('Delete this problem?')) {
      await deleteProblem(id)
      loadProblems()
    }
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Manage Problems</h2>
      <div className="space-y-4">
        {problems.map(p => (
          <Card key={p.id} className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold">{p.title}</h3>
                <p className="text-sm text-gray-400">{p.difficulty} | +{p.xp_reward} XP</p>
                {p.external_url && <a href={p.external_url} target="_blank" className="text-blue-400 text-sm">View Problem</a>}
              </div>
              <Button variant="danger" onClick={() => handleDelete(p.id)}>Delete</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
