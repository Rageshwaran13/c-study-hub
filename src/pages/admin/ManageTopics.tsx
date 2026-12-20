import { useEffect, useState } from 'react'
import { Button, Card } from '../../components/ui'
import { fetchTopics, deleteTopic, setTopicPublished, type Topic } from '../../services/api'

export function ManageTopics() {
  const [topics, setTopics] = useState<Topic[]>([])

  const loadTopics = async () => {
    const data = await fetchTopics()
    setTopics(data)
  }

  useEffect(() => { loadTopics() }, [])

  const handleDelete = async (id: string) => {
    if (confirm('Delete this topic?')) {
      await deleteTopic(id)
      loadTopics()
    }
  }

  const togglePublished = async (id: string, published: boolean) => {
    await setTopicPublished(id, !published)
    loadTopics()
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Manage Topics</h2>
      <div className="space-y-4">
        {topics.map(t => (
          <Card key={t.id} className="flex justify-between items-center p-4">
            <div>
              <h3 className="font-bold">{t.title}</h3>
              <p className="text-sm text-gray-400">Day {t.day_number} | {t.scheduled_date}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => togglePublished(t.id, t.published)}>
                {t.published ? 'Unpublish' : 'Publish'}
              </Button>
              <Button variant="danger" onClick={() => handleDelete(t.id)}>Delete</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
