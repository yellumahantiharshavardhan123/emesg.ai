import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabaseClient'
import type { Message } from '../utils/types'
import { Paperclip, Send } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { dayjs } from '../utils/dayjs'

export type ConversationKind = 'chat' | 'group'

export default function ChatInterface({ conversationId, kind }: { conversationId: string; kind: ConversationKind }) {
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const load = async () => {
      if (kind === 'group') {
        const { data } = await supabase
          .from('group_messages')
          .select('*')
          .eq('group_id', conversationId)
          .order('created_at', { ascending: true })
        // Map to Message shape for rendering convenience
        setMessages(((data as unknown[]) as Message[]) ?? [])
      } else {
        const { data } = await supabase
          .from('messages')
          .select('*')
          .eq('chat_id', conversationId)
          .order('created_at', { ascending: true })
        setMessages((data as Message[]) ?? [])

        // mark seen for incoming messages
        if (user?.id) {
          await supabase
            .from('messages')
            .update({ seen: true })
            .eq('chat_id', conversationId)
            .neq('sender_id', user.id)
            .is('seen', false)
        }
      }
    }
    load()
  }, [conversationId, user?.id])

  useEffect(() => {
    const channel = supabase.channel(`messages-${conversationId}`)
    if (kind === 'group') {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_messages', filter: `group_id=eq.${conversationId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMessages((prev) => [...prev, payload.new as Message])
          } else if (payload.eventType === 'UPDATE') {
            setMessages((prev) => prev.map((m) => (m.id === (payload.new as Message).id ? (payload.new as Message) : m)))
          }
        }
      )
    } else {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `chat_id=eq.${conversationId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMessages((prev) => [...prev, payload.new as Message])
          } else if (payload.eventType === 'UPDATE') {
            setMessages((prev) => prev.map((m) => (m.id === (payload.new as Message).id ? (payload.new as Message) : m)))
          }
        }
      )
    }
    channel.subscribe()
    return () => {
      channel.unsubscribe()
    }
  }, [conversationId, kind])

  useEffect(() => {
    // autoscroll on new messages
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length])

  const sendMessage = async (content: string, media_url: string | null = null) => {
    if (!conversationId || !user?.id) return
    setSending(true)
    try {
      if (kind === 'group') {
        await supabase.from('group_messages').insert({ group_id: conversationId, sender_id: user.id, content, media_url })
      } else {
        await supabase.from('messages').insert({ chat_id: conversationId, sender_id: user.id, content, media_url, seen: false })
      }
      setInput('')
    } finally {
      setSending(false)
    }
  }

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const path = `chat-media/${conversationId}/${Date.now()}-${file.name}`
      const { data, error } = await supabase.storage.from('emedia').upload(path, file)
      if (error) throw error
      const { data: publicUrl } = supabase.storage.from('emedia').getPublicUrl(data.path)
      await sendMessage('', publicUrl.publicUrl)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div className="h-full grid grid-rows-[auto_1fr_auto] glass rounded-2xl">
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="font-medium capitalize">{kind} {conversationId.slice(0, 6)}</div>
      </div>
      <div ref={scrollRef} className="p-4 overflow-y-auto space-y-3">
        {messages.map((m) => {
          const mine = m.sender_id === user?.id
          return (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`max-w-[80%] rounded-xl px-4 py-2 ${mine ? 'bg-neon-blue/20 ml-auto' : 'bg-white/10'}`}
            >
              {m.media_url && (
                <div className="mb-2">
                  {m.media_url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                    <img src={m.media_url} className="rounded-lg" />
                  ) : m.media_url.match(/\.(mp4|webm|ogg)$/i) ? (
                    <video src={m.media_url} className="rounded-lg" controls />
                  ) : (
                    <a href={m.media_url} className="underline" target="_blank">Attachment</a>
                  )}
                </div>
              )}
              {m.content && <div>{m.content}</div>}
              <div className="flex items-center justify-between text-xs text-white/60 mt-1">
                <span>{dayjs(m.created_at).format('HH:mm')}</span>
                {mine && <span>{m.seen ? '✓✓ seen' : sending ? '…' : '✓ delivered'}</span>}
              </div>
            </motion.div>
          )
        })}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (input.trim()) void sendMessage(input.trim())
        }}
        className="p-3 flex items-center gap-2 border-t border-white/10"
      >
        <input
          className="input"
          placeholder="Type a message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <input ref={fileRef} type="file" hidden onChange={onPickFile} />
        <button
          type="button"
          className="glass rounded-xl p-2"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
        >
          <Paperclip className="h-5 w-5" />
        </button>
        <button className="btn-primary" type="submit" disabled={sending}>
          <Send className="h-4 w-4 mr-1" /> Send
        </button>
      </form>
    </div>
  )
}
