import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import type { Group } from '../utils/types'
import { Plus } from 'lucide-react'

export default function GroupsPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [name, setName] = useState('')

  const load = async () => {
    const { data: userRes } = await supabase.auth.getUser()
    const userId = userRes.user?.id
    if (!userId) return
    const { data } = await supabase.from('groups').select('*').contains('participants', [userId])
    setGroups((data as Group[]) ?? [])
  }

  useEffect(() => {
    load()
  }, [])

  const createGroup = async () => {
    const { data: userRes } = await supabase.auth.getUser()
    const userId = userRes.user?.id
    if (!userId || !name.trim()) return
    await supabase.from('groups').insert({ name, created_by: userId, participants: [userId] })
    setName('')
    await load()
  }

  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-4 flex gap-2">
        <input className="input" placeholder="Group name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary" onClick={createGroup}>
          <Plus className="h-4 w-4 mr-2" /> Create
        </button>
      </div>
      <div className="space-y-2">
        {groups.map((g) => (
          <div key={g.id} className="p-3 glass rounded-xl flex items-center justify-between">
            <div>
              <div className="font-medium">{g.name}</div>
              <div className="text-xs text-white/60">{g.participants.length} members</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
