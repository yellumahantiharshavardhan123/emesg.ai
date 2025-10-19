import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import type { Profile } from '../utils/types'
import { Save } from 'lucide-react'

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getUser()
      const uid = data.user?.id
      if (!uid) return
      const { data: p } = await supabase.from('profiles').select('*').eq('id', uid).single()
      setProfile((p as Profile) ?? { id: uid, name: '', photo_url: '', status: '', last_seen: null })
    }
    load()
  }, [])

  const save = async () => {
    if (!profile) return
    setLoading(true)
    try {
      await supabase.from('profiles').upsert(profile)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="glass rounded-2xl p-4 max-w-xl">
      <h2 className="font-medium mb-4">Profile</h2>
      <div className="space-y-3">
        <input className="input" placeholder="Name" value={profile?.name ?? ''} onChange={(e) => setProfile((p) => ({ ...(p as Profile), name: e.target.value }))} />
        <input className="input" placeholder="Photo URL" value={profile?.photo_url ?? ''} onChange={(e) => setProfile((p) => ({ ...(p as Profile), photo_url: e.target.value }))} />
        <input className="input" placeholder="Bio / Status" value={profile?.status ?? ''} onChange={(e) => setProfile((p) => ({ ...(p as Profile), status: e.target.value }))} />
        <button className="btn-primary" onClick={save} disabled={loading}>
          <Save className="h-4 w-4 mr-2" /> Save
        </button>
      </div>
    </div>
  )
}
