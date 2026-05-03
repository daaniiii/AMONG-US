"use client"

import { Home, Gamepad2, MessageCircle, User, LogOut } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { database, ref, update } from '@/lib/firebase'

const navItems = [
  { id: 'home', label: 'Accueil', icon: Home },
  { id: 'games', label: 'Jeux', icon: Gamepad2 },
  { id: 'chat', label: 'Chat', icon: MessageCircle },
  { id: 'profile', label: 'Profil', icon: User },
] as const

export function BottomNav() {
  const { currentScreen, setCurrentScreen, currentUser, setCurrentUser } = useAppStore()

  const handleLogout = async () => {
    if (currentUser) {
      try {
        await update(ref(database, `users/${currentUser.id}`), {
          isOnline: false,
          lastSeen: Date.now()
        })
      } catch (err) {
        console.error('Logout error:', err)
      }
    }
    setCurrentUser(null)
    setCurrentScreen('login')
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border/50">
      <div className="max-w-lg mx-auto flex items-stretch">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = currentScreen === item.id
          
          return (
            <button
              key={item.id}
              onClick={() => setCurrentScreen(item.id as typeof currentScreen)}
              className={cn(
                "flex-1 flex flex-col items-center gap-1 py-3 px-2 transition-all relative",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary rounded-full" />
              )}
              <Icon className={cn("w-5 h-5", isActive && "scale-110")} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          )
        })}
        
        <button
          onClick={handleLogout}
          className="flex-1 flex flex-col items-center gap-1 py-3 px-2 text-muted-foreground hover:text-destructive transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[10px] font-medium">Quitter</span>
        </button>
      </div>
    </nav>
  )
}
