import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import type { Vibe } from '../utils/types'
import { Upload } from 'lucide-react'
import { dayjs } from '../utils/dayjs'

export default function VibesPage({ sidebarMode = false }: { sidebarMode?: boolean }) {
  const [vibes, setVibes] = useState<Vibe[]>([])
  const [caption, setCaption] = useState('')
  const [file, setFile] = useState<File | null>(null)

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('vibes')
        .select('*')
        .gte('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })

      setVibes((data as Vibe[]) ?? [])
    }
    load()
  }, [])

  const upload = async () => {
    if (!file) return
    const path = `vibes/${Date.now()}-${file.name}`
    const { data, error } = await supabase.storage.from('emedia').upload(path, file)
    if (error) throw error
    const { data: publicUrl } = supabase.storage.from('emedia').getPublicUrl(data.path)

    const expiresAt = dayjs().add(24, 'hour').toISOString()
    await supabase.from('vibes').insert({ content_url: publicUrl.publicUrl, caption, expires_at: expiresAt })
    setCaption('')
    setFile(null)
  }

  return (
    <div className={sidebarMode ? '' : 'glass rounded-2xl p-4'}>
      {!sidebarMode && (
        <div className="mb-4">
          <div className="font-medium mb-2">Post a Vibe</div>
          <div className="flex gap-2">
            <input className="input" placeholder="Caption (optional)" value={caption} onChange={(e) => setCaption(e.target.value)} />
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <button className="btn-primary" onClick={upload}>
              <Upload className="h-4 w-4 mr-2" /> Upload
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {vibes.map((v) => (
          <div key={v.id} className="glass rounded-xl p-3">
            {v.content_url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
              <img src={v.content_url} className="rounded-lg" />
            ) : v.content_url.match(/\.(mp4|webm|ogg)$/i) ? (
              <video src={v.content_url} className="rounded-lg" controls />
            ) : (
              <a href={v.content_url} className="underline" target="_blank">View</a>
            )}
            {v.caption && <div className="mt-2 text-sm opacity-80">{v.caption}</div>}
            <div className="text-xs text-white/50">Expires {dayjs(v.expires_at).fromNow()}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
