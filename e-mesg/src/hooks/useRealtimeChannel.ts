import { useEffect } from 'react'
import { supabase } from '../supabaseClient'

export function useRealtimeChannel<T>(topic: string, onPayload: (payload: T) => void) {
  useEffect(() => {
    const channel = supabase.channel(topic)
    channel
      .on('postgres_changes', { event: '*', schema: 'public', table: topic }, (payload) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onPayload(payload as any)
      })
      .subscribe()

    return () => {
      channel.unsubscribe()
    }
  }, [topic, onPayload])
}
