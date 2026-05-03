"use client"

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react'
import { database, ref, onValue, off, push, set, remove } from '@/lib/firebase'
import { notificationSound } from '@/lib/notification-sound'
import { useAppStore } from '@/lib/store'
import { Bell, X, Megaphone, Vote, Gamepad2, MessageCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface Notification {
  id: string
  type: 'announcement' | 'poll' | 'game' | 'message' | 'system'
  title: string
  message: string
  timestamp: number
  senderId?: string
  senderName?: string
  data?: Record<string, unknown>
  read?: boolean
}

interface NotificationContextType {
  notifications: Notification[]
  unreadCount: number
  showNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => Promise<void>
  markAsRead: (id: string) => void
  markAllAsRead: () => void
  clearNotifications: () => void
}

const NotificationContext = createContext<NotificationContextType | null>(null)

export function useNotifications() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider')
  }
  return context
}

interface NotificationProviderProps {
  children: ReactNode
}

// Send a native push notification if permission is granted
function sendNativePush(title: string, body: string, type: string) {
  if (typeof window === 'undefined') return
  if (!('Notification' in window)) return
  if (Notification.permission !== 'granted') return

  try {
    const icons: Record<string, string> = {
      announcement: '/icon-announcement.png',
      game: '/icon-game.png',
      poll: '/icon-poll.png',
      message: '/icon-message.png',
    }

    // Use ServiceWorker if available for better mobile support
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'PUSH_NOTIFICATION',
        title,
        body,
        icon: icons[type] || '/favicon.ico',
        badge: '/favicon.ico',
        tag: `notif-${type}-${Date.now()}`,
        data: { type }
      })
    } else {
      new Notification(title, {
        body,
        icon: icons[type] || '/favicon.ico',
        badge: '/favicon.ico',
        tag: `notif-${type}-${Date.now()}`,
        requireInteraction: type === 'announcement',
        silent: false,
      })
    }
  } catch (e) {
    console.error('Native notification error:', e)
  }
}

export function NotificationProvider({ children }: NotificationProviderProps) {
  const { currentUser } = useAppStore()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showPopup, setShowPopup] = useState<Notification | null>(null)
  const [soundInitialized, setSoundInitialized] = useState(false)

  // Request notification permission on mount / first interaction
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('Notification' in window)) return

    const requestPermission = async () => {
      if (Notification.permission === 'default') {
        try {
          await Notification.requestPermission()
        } catch (e) {
          console.error('Permission request error:', e)
        }
      }
    }

    // Request on first user interaction for better UX
    const handleInteraction = () => {
      requestPermission()
    }

    if (Notification.permission === 'default') {
      document.addEventListener('click', handleInteraction, { once: true })
      document.addEventListener('touchstart', handleInteraction, { once: true })
    }

    return () => {
      document.removeEventListener('click', handleInteraction)
      document.removeEventListener('touchstart', handleInteraction)
    }
  }, [])

  // Initialize sound on first interaction
  useEffect(() => {
    const initSound = () => {
      if (!soundInitialized) {
        notificationSound.init()
        setSoundInitialized(true)
      }
    }

    document.addEventListener('click', initSound, { once: true })
    document.addEventListener('touchstart', initSound, { once: true })

    return () => {
      document.removeEventListener('click', initSound)
      document.removeEventListener('touchstart', initSound)
    }
  }, [soundInitialized])

  // Listen to global notifications
  useEffect(() => {
    if (!currentUser) return

    const notifRef = ref(database, 'notifications')
    const lastNotifTime = Date.now()

    const unsub = onValue(notifRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val()
        const notifList: Notification[] = Object.entries(data).map(([id, notif]) => ({
          id,
          ...(notif as Omit<Notification, 'id'>)
        })).sort((a, b) => b.timestamp - a.timestamp)

        // Check for new notifications
        const newNotif = notifList.find(n => 
          n.timestamp > lastNotifTime && 
          n.senderId !== currentUser.id
        )

        if (newNotif && !notifications.find(n => n.id === newNotif.id)) {
          // Play sound based on type
          if (newNotif.type === 'announcement') {
            notificationSound.playAlert()
          } else if (newNotif.type === 'game') {
            notificationSound.playGameStart()
          } else {
            notificationSound.playNotification()
          }
          
          // Show in-app popup
          setShowPopup(newNotif)
          setTimeout(() => setShowPopup(null), 5000)

          // Send native push notification
          sendNativePush(newNotif.title, newNotif.message, newNotif.type)
        }

        setNotifications(notifList)
      } else {
        setNotifications([])
      }
    })

    return () => off(notifRef)
  }, [currentUser, notifications])

  const showNotification = useCallback(async (notification: Omit<Notification, 'id' | 'timestamp'>) => {
    if (!currentUser) return

    const notifRef = ref(database, 'notifications')
    const newRef = push(notifRef)
    
    await set(newRef, {
      ...notification,
      timestamp: Date.now(),
      senderId: currentUser.id,
      senderName: currentUser.name,
    })
  }, [currentUser])

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    )
  }, [])

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const clearNotifications = useCallback(async () => {
    await remove(ref(database, 'notifications'))
  }, [])

  const unreadCount = notifications.filter(n => !n.read && n.senderId !== currentUser?.id).length

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'announcement': return <Megaphone className="w-5 h-5" />
      case 'poll': return <Vote className="w-5 h-5" />
      case 'game': return <Gamepad2 className="w-5 h-5" />
      case 'message': return <MessageCircle className="w-5 h-5" />
      default: return <Bell className="w-5 h-5" />
    }
  }

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      showNotification,
      markAsRead,
      markAllAsRead,
      clearNotifications
    }}>
      {children}

      {/* Popup Notification */}
      {showPopup && (
        <div className="fixed top-4 left-4 right-4 z-[100] max-w-lg mx-auto animate-in slide-in-from-top-2">
          <div className={cn(
            "p-4 rounded-xl border shadow-lg backdrop-blur-xl flex items-start gap-3",
            showPopup.type === 'announcement' && "bg-amber-500/95 border-amber-400 text-white",
            showPopup.type === 'poll' && "bg-primary/95 border-primary text-primary-foreground",
            showPopup.type === 'game' && "bg-accent/95 border-accent text-white",
            showPopup.type === 'message' && "bg-card/95 border-border",
            showPopup.type === 'system' && "bg-card/95 border-border"
          )}>
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0",
              showPopup.type === 'announcement' && "bg-white/20",
              showPopup.type === 'poll' && "bg-white/20",
              showPopup.type === 'game' && "bg-white/20",
              showPopup.type === 'message' && "bg-primary/10",
              showPopup.type === 'system' && "bg-muted"
            )}>
              {getNotificationIcon(showPopup.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{showPopup.title}</p>
              <p className={cn(
                "text-sm mt-1 line-clamp-2",
                showPopup.type === 'message' || showPopup.type === 'system' 
                  ? "text-muted-foreground" 
                  : "text-white/90"
              )}>
                {showPopup.message}
              </p>
              {showPopup.senderName && (
                <p className={cn(
                  "text-xs mt-1",
                  showPopup.type === 'message' || showPopup.type === 'system' 
                    ? "text-muted-foreground" 
                    : "text-white/70"
                )}>
                  Par {showPopup.senderName}
                </p>
              )}
            </div>
            <button
              onClick={() => setShowPopup(null)}
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-colors",
                showPopup.type === 'message' || showPopup.type === 'system'
                  ? "hover:bg-muted"
                  : "hover:bg-white/20"
              )}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  )
}
