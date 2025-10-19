import { useEffect, useMemo } from 'react'
import { Link, Outlet, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { MessageCircle, Users, Settings, LogOut, Plus, Search } from 'lucide-react'
import { motion } from 'framer-motion'
import VibesPage from './Vibes'
import ProfilePage from './Profile'
import ConversationList from '../components/ConversationList'
import ChatInterface from '../components/ChatInterface'
import GroupsPage from './Groups'

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) navigate('/auth')
  }, [user, navigate])

  const initials = useMemo(() => (user?.email?.[0]?.toUpperCase() ?? 'U'), [user])

  const [params] = useSearchParams()
  const conv = params.get('conv')
  const kind = conv?.split(':')[0] as 'chat' | 'group' | undefined
  const id = conv?.split(':')[1]

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[320px_1fr_360px] gap-4 p-4">
      <aside className="p-4 glass md:h-screen md:sticky md:top-0">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="text-xl font-semibold">E-MESG</Link>
          <button onClick={signOut} className="text-white/70 hover:text-white" title="Sign out">
            <LogOut />
          </button>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            {initials}
          </div>
          <div>
            <div className="text-sm opacity-70">Signed in</div>
            <div className="text-sm font-medium">{user?.email ?? 'User'}</div>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
          <input className="input pl-9" placeholder="Search chats" />
        </div>

        <nav className="space-y-2">
          <Link to="/" className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/5">
            <MessageCircle className="h-4 w-4" /> Chats
          </Link>
          <Link to="/vibes" className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/5">
            <Users className="h-4 w-4" /> Vibes
          </Link>
          <Link to="/groups" className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/5">
            <Users className="h-4 w-4" /> Groups
          </Link>
          <Link to="/profile" className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/5">
            <Settings className="h-4 w-4" /> Profile
          </Link>
        </nav>

        <button className="btn-primary w-full mt-6" onClick={() => navigate('/groups')}>
          <Plus className="h-4 w-4 mr-2" /> New Group
        </button>
        <div className="mt-6">
          <ConversationList />
        </div>
      </aside>

      <main className="min-h-[70vh]">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Routes>
            <Route index element={kind && id ? <ChatInterface conversationId={id} kind={kind} /> : <div className="glass rounded-2xl p-6 text-white/60">Select a chat or group</div>} />
            <Route path="vibes" element={<VibesPage />} />
            <Route path="groups" element={<GroupsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Routes>
          <Outlet />
        </motion.div>
      </main>

      <section className="hidden md:block p-4 glass rounded-2xl">
        <h3 className="font-medium mb-3">Vibes</h3>
        <VibesPage sidebarMode />
      </section>
    </div>
  )
}
