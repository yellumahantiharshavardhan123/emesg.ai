import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import type { Chat, Group } from '../utils/types'

export default function ConversationList() {
  const [chats, setChats] = useState<Chat[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [search, setSearch] = useState('')
  const [params] = useSearchParams()

  useEffect(() => {
    const load = async () => {
      const { data: userRes } = await supabase.auth.getUser()
      const userId = userRes.user?.id
      if (!userId) return

      const [chatsRes, groupsRes] = await Promise.all([
        supabase.from('chats').select('*').or(`user1_id.eq.${userId},user2_id.eq.${userId}`).order('created_at', { ascending: false }),
        supabase.from('groups').select('*').contains('participants', [userId]).order('name', { ascending: true }),
      ])

      setChats((chatsRes.data as Chat[]) ?? [])
      setGroups((groupsRes.data as Group[]) ?? [])
    }
    load()

    const channel = supabase
      .channel('conversations-refresh')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, () => load())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'groups' }, () => load())
      .subscribe()

    return () => {
      channel.unsubscribe()
    }
  }, [])

  const filteredChats = useMemo(() => {
    if (!search.trim()) return chats
    return chats.filter((c) => c.id.includes(search) || c.user1_id.includes(search) || c.user2_id.includes(search))
  }, [search, chats])

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return groups
    return groups.filter((g) => g.name.toLowerCase().includes(search.toLowerCase()) || g.id.includes(search))
  }, [search, groups])

  const currentConv = params.get('conv')

  return (
    <div>
      <input className="input mb-3" placeholder="Search by name or id" value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="text-xs uppercase tracking-wider text-white/40 mb-2">Chats</div>
      <div className="space-y-1 mb-4">
        {filteredChats.map((c) => {
          const isActive = currentConv === `chat:${c.id}`
          return (
            <Link key={c.id} to={`/?conv=chat:${c.id}`} className={`block p-2 rounded-lg ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}`}>
              <div className="text-sm">Chat {c.id.slice(0, 8)}</div>
              <div className="text-xs text-white/50">{c.user1_id.slice(0, 4)} · {c.user2_id.slice(0, 4)}</div>
            </Link>
          )
        })}
        {filteredChats.length === 0 && <div className="text-white/40 text-sm">No chats</div>}
      </div>

      <div className="text-xs uppercase tracking-wider text-white/40 mb-2">Groups</div>
      <div className="space-y-1">
        {filteredGroups.map((g) => {
          const isActive = currentConv === `group:${g.id}`
          return (
            <Link key={g.id} to={`/?conv=group:${g.id}`} className={`block p-2 rounded-lg ${isActive ? 'bg-white/10' : 'hover:bg-white/5'}`}>
              <div className="text-sm">{g.name}</div>
              <div className="text-xs text-white/50">{g.participants.length} members</div>
            </Link>
          )
        })}
        {filteredGroups.length === 0 && <div className="text-white/40 text-sm">No groups</div>}
      </div>
    </div>
  )
}
