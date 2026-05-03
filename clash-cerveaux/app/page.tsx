"use client"

import { useEffect, useState } from 'react'
import { SplashScreen } from '@/components/splash-screen'
import { LoginScreen } from '@/components/login-screen'
import { HomeScreen } from '@/components/home-screen'
import { GamesScreen } from '@/components/games-screen'
import { ChatScreen } from '@/components/chat-screen'
import { ProfileScreen } from '@/components/profile-screen'
import { AdminUsersScreen } from '@/components/admin-users-screen'
import { AdminPanelScreen } from '@/components/admin-panel-screen'
import { TribunalGame } from '@/components/tribunal-game'
import { ClashCerveauxGame } from '@/components/clash-cerveaux-game'
import { PollsScreen } from '@/components/polls-screen'
import { BottomNav } from '@/components/bottom-nav'
import { NotificationProvider } from '@/components/notification-provider'
import { useAppStore } from '@/lib/store'
import { database, ref, update, onValue, off } from '@/lib/firebase'

export default function AmongUsApp() {
  const { currentUser, currentScreen, setCurrentScreen, setUsers, currentGameCode } = useAppStore()
  const [showSplash, setShowSplash] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Set user online status
  useEffect(() => {
    if (!currentUser) return

    // Set online when connected
    const updateOnlineStatus = async (isOnline: boolean) => {
      try {
        await update(ref(database, `users/${currentUser.id}`), {
          isOnline,
          lastSeen: Date.now()
        })
      } catch (err) {
        console.error('Update status error:', err)
      }
    }

    updateOnlineStatus(true)

    // Handle visibility change
    const handleVisibilityChange = () => {
      updateOnlineStatus(!document.hidden)
    }

    // Handle before unload
    const handleBeforeUnload = () => {
      updateOnlineStatus(false)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('beforeunload', handleBeforeUnload)
      updateOnlineStatus(false)
    }
  }, [currentUser])

  // Listen to all users for online status
  useEffect(() => {
    const usersRef = ref(database, 'users')
    const unsub = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const usersData = snapshot.val()
        setUsers(Object.values(usersData))
      }
    })

    return () => off(usersRef)
  }, [setUsers])

  // Redirect to login if not logged in
  useEffect(() => {
    if (!showSplash && !currentUser && currentScreen !== 'login') {
      setCurrentScreen('login')
    }
  }, [showSplash, currentUser, currentScreen, setCurrentScreen])

  // Don't render until mounted (prevents hydration issues)
  if (!mounted) {
    return null
  }

  // Show splash screen
  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />
  }

  // Show login if not logged in
  if (!currentUser) {
    return <LoginScreen />
  }

  // Main app with navigation
  const hideNav = ['tribunal', 'admin-users', 'admin-panel', 'clash-cerveaux', 'polls'].includes(currentScreen)

  return (
    <NotificationProvider>
      <div className="min-h-screen bg-background">
        {currentScreen === 'home' && <HomeScreen />}
        {currentScreen === 'games' && <GamesScreen />}
        {currentScreen === 'chat' && <ChatScreen />}
        {currentScreen === 'profile' && <ProfileScreen />}
        {currentScreen === 'admin-users' && <AdminUsersScreen />}
        {currentScreen === 'admin-panel' && <AdminPanelScreen />}
        {currentScreen === 'tribunal' && <TribunalGame sessionId={currentGameCode || undefined} />}
        {currentScreen === 'clash-cerveaux' && <ClashCerveauxGame sessionId={currentGameCode || undefined} />}
        {currentScreen === 'polls' && <PollsScreen />}
        
        {!hideNav && <BottomNav />}
      </div>
    </NotificationProvider>
  )
}