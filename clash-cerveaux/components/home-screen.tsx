"use client"

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Check, X, Users, Gamepad2, Clock, Sparkles, Crown, ThumbsUp, ThumbsDown, Bell, Vote, Key } from 'lucide-react'
import { useAppStore, type Vote as VoteType, type User as UserType } from '@/lib/store'
import { database, ref, onValue, off, set, get } from '@/lib/firebase'
import { cn } from '@/lib/utils'

export function HomeScreen() {
  const { 
    currentUser, 
    users, 
    setUsers, 
    todayVotes, 
    setTodayVotes,
    isVotingOpen,
    setIsVotingOpen,
    setCurrentScreen
  } = useAppStore()
  
  const [userVote, setUserVote] = useState<'yes' | 'no' | null>(null)
  const [loading, setLoading] = useState(false)

  // Get today's date key
  const getTodayKey = () => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  }

  useEffect(() => {
    // Listen to users
    const usersRef = ref(database, 'users')
    const unsubUsers = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const usersData = snapshot.val()
        const usersList: UserType[] = Object.values(usersData)
        setUsers(usersList)
      }
    })

    // Listen to today's votes
    const todayKey = getTodayKey()
    const votesRef = ref(database, `votes/${todayKey}`)
    const unsubVotes = onValue(votesRef, (snapshot) => {
      if (snapshot.exists()) {
        const votesData = snapshot.val()
        const votesList: VoteType[] = Object.values(votesData)
        setTodayVotes(votesList)
        
        // Check if current user already voted
        if (currentUser) {
          const myVote = votesList.find(v => v.oderId === currentUser.id)
          if (myVote) {
            setUserVote(myVote.vote)
          }
        }
      } else {
        setTodayVotes([])
        setUserVote(null)
      }
    })

    // Listen to voting status
    const statusRef = ref(database, `votingStatus/${todayKey}`)
    const unsubStatus = onValue(statusRef, (snapshot) => {
      if (snapshot.exists()) {
        setIsVotingOpen(snapshot.val().isOpen !== false)
      } else {
        setIsVotingOpen(true)
      }
    })

    return () => {
      off(usersRef)
      off(votesRef)
      off(statusRef)
    }
  }, [currentUser, setUsers, setTodayVotes, setIsVotingOpen])

  const handleVote = async (vote: 'yes' | 'no') => {
    if (!currentUser || loading || !isVotingOpen) return
    
    setLoading(true)
    
    try {
      const todayKey = getTodayKey()
      const voteData: VoteType = {
        oderId: currentUser.id,
        odename: currentUser.name,
        vote,
        timestamp: Date.now()
      }
      
      await set(ref(database, `votes/${todayKey}/${currentUser.id}`), voteData)
      setUserVote(vote)
    } catch (err) {
      console.error('Vote error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCloseVoting = async () => {
    if (!currentUser?.isAdmin) return
    
    const todayKey = getTodayKey()
    await set(ref(database, `votingStatus/${todayKey}`), { isOpen: false })
  }

  const handleOpenVoting = async () => {
    if (!currentUser?.isAdmin) return
    
    const todayKey = getTodayKey()
    await set(ref(database, `votingStatus/${todayKey}`), { isOpen: true })
    
    // Clear today's votes
    await set(ref(database, `votes/${todayKey}`), null)
  }

  const yesVotes = todayVotes.filter(v => v.vote === 'yes').length
  const noVotes = todayVotes.filter(v => v.vote === 'no').length
  const totalVotes = yesVotes + noVotes
  const yesPercentage = totalVotes > 0 ? (yesVotes / totalVotes) * 100 : 0
  const noPercentage = totalVotes > 0 ? (noVotes / totalVotes) * 100 : 0
  
  const onlineUsers = users.filter(u => u.isOnline)
  const voteResult = yesVotes > noVotes ? 'yes' : noVotes > yesVotes ? 'no' : 'tie'

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">
              Among-Us <span className="text-primary">🔞</span><span className="text-destructive">❤️</span>
            </h1>
            <p className="text-xs text-muted-foreground">Espace de détente & jeux</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="gap-1">
              <Users className="w-3 h-3" />
              {onlineUsers.length} en ligne
            </Badge>
            {currentUser?.isAdmin && (
              <Badge className="bg-gaming-gold text-background gap-1">
                <Crown className="w-3 h-3" />
                Admin
              </Badge>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Welcome Card */}
        <Card className="border-primary/30 overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-gaming-gold" />
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center text-3xl">
                {currentUser?.avatar}
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground">Bienvenue,</p>
                <h2 className="text-xl font-bold">{currentUser?.name}</h2>
              </div>
              <Sparkles className="w-6 h-6 text-gaming-gold animate-pulse" />
            </div>
          </CardContent>
        </Card>

        {/* Daily Vote Card */}
        <Card className="border-border/50">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                Vote du jour
              </CardTitle>
              <Badge variant={isVotingOpen ? "default" : "secondary"}>
                {isVotingOpen ? 'Ouvert' : 'Fermé'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Soirée jeu ce soir ?</h3>
              <p className="text-sm text-muted-foreground">
                Votez pour décider si on joue aujourd&apos;hui
              </p>
            </div>

            {/* Vote buttons */}
            {isVotingOpen && !userVote && (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  className="h-16 flex-col gap-1 border-accent/50 hover:bg-accent/20 hover:border-accent"
                  onClick={() => handleVote('yes')}
                  disabled={loading}
                >
                  <ThumbsUp className="w-5 h-5 text-accent" />
                  <span>Oui</span>
                </Button>
                <Button
                  variant="outline"
                  className="h-16 flex-col gap-1 border-destructive/50 hover:bg-destructive/20 hover:border-destructive"
                  onClick={() => handleVote('no')}
                  disabled={loading}
                >
                  <ThumbsDown className="w-5 h-5 text-destructive" />
                  <span>Non</span>
                </Button>
              </div>
            )}

            {/* User's vote */}
            {userVote && (
              <div className={cn(
                "p-4 rounded-lg border text-center",
                userVote === 'yes' 
                  ? "bg-accent/10 border-accent/30" 
                  : "bg-destructive/10 border-destructive/30"
              )}>
                <p className="text-sm text-muted-foreground">Vous avez voté</p>
                <p className="font-bold text-lg flex items-center justify-center gap-2 mt-1">
                  {userVote === 'yes' ? (
                    <>
                      <Check className="w-5 h-5 text-accent" />
                      <span className="text-accent">Oui</span>
                    </>
                  ) : (
                    <>
                      <X className="w-5 h-5 text-destructive" />
                      <span className="text-destructive">Non</span>
                    </>
                  )}
                </p>
              </div>
            )}

            {/* Vote results */}
            {totalVotes > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{totalVotes} vote{totalVotes > 1 ? 's' : ''}</span>
                  {!isVotingOpen && (
                    <Badge variant={voteResult === 'yes' ? 'default' : voteResult === 'no' ? 'destructive' : 'secondary'}>
                      {voteResult === 'yes' ? '🎮 On joue !' : voteResult === 'no' ? '😴 Pas ce soir' : '🤷 Égalité'}
                    </Badge>
                  )}
                </div>
                
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <ThumbsUp className="w-3 h-3 text-accent" />
                        Oui
                      </span>
                      <span className="font-mono">{yesVotes} ({Math.round(yesPercentage)}%)</span>
                    </div>
                    <Progress value={yesPercentage} className="h-2 bg-secondary [&>div]:bg-accent" />
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <ThumbsDown className="w-3 h-3 text-destructive" />
                        Non
                      </span>
                      <span className="font-mono">{noVotes} ({Math.round(noPercentage)}%)</span>
                    </div>
                    <Progress value={noPercentage} className="h-2 bg-secondary [&>div]:bg-destructive" />
                  </div>
                </div>

                {/* Voters list */}
                <div className="pt-4 border-t border-border/50">
                  <p className="text-xs text-muted-foreground mb-2">Participants:</p>
                  <div className="flex flex-wrap gap-2">
                    {todayVotes.map(vote => (
                      <Badge 
                        key={vote.oderId} 
                        variant="outline"
                        className={cn(
                          "text-xs",
                          vote.vote === 'yes' ? "border-accent/50" : "border-destructive/50"
                        )}
                      >
                        {users.find(u => u.id === vote.oderId)?.avatar} {vote.odename}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Admin controls */}
            {currentUser?.isAdmin && (
              <div className="pt-4 border-t border-border/50 space-y-2">
                <p className="text-xs text-muted-foreground text-center mb-2">Contrôles Admin</p>
                {isVotingOpen ? (
                  <Button 
                    variant="outline" 
                    className="w-full border-gaming-gold/50 text-gaming-gold hover:bg-gaming-gold/10"
                    onClick={handleCloseVoting}
                  >
                    Clôturer le vote
                  </Button>
                ) : (
                  <Button 
                    className="w-full bg-gaming-gold hover:bg-gaming-gold/90 text-background"
                    onClick={handleOpenVoting}
                  >
                    Nouveau vote
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Card 
            className="border-border/50 cursor-pointer hover:border-primary/50 transition-all group"
            onClick={() => setCurrentScreen('games')}
          >
            <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Gamepad2 className="w-6 h-6 text-primary" />
              </div>
              <span className="font-medium text-sm">Voir les jeux</span>
            </CardContent>
          </Card>
          
          <Card 
            className="border-border/50 cursor-pointer hover:border-accent/50 transition-all group"
            onClick={() => setCurrentScreen('chat')}
          >
            <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
              <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6 text-accent" />
              </div>
              <span className="font-medium text-sm">Discussion</span>
            </CardContent>
          </Card>

          <Card 
            className="border-border/50 cursor-pointer hover:border-blue-500/50 transition-all group"
            onClick={() => setCurrentScreen('polls')}
          >
            <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
              <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Vote className="w-6 h-6 text-blue-500" />
              </div>
              <span className="font-medium text-sm">Sondages</span>
            </CardContent>
          </Card>

          <Card 
            className="border-border/50 cursor-pointer hover:border-cyan-500/50 transition-all group"
            onClick={() => setCurrentScreen('clash-cerveaux')}
          >
            <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
              <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Key className="w-6 h-6 text-cyan-500" />
              </div>
              <span className="font-medium text-sm">Rejoindre salon</span>
            </CardContent>
          </Card>
        </div>

        {/* Online Users */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              Membres en ligne
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {onlineUsers.map(user => (
                <div 
                  key={user.id}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-full bg-secondary/50",
                    user.isAdmin && "ring-1 ring-gaming-gold/50"
                  )}
                >
                  <span className="text-lg">{user.avatar}</span>
                  <span className="text-sm font-medium">{user.name}</span>
                  {user.isAdmin && <Crown className="w-3 h-3 text-gaming-gold" />}
                </div>
              ))}
              {onlineUsers.length === 0 && (
                <p className="text-sm text-muted-foreground">Aucun membre en ligne</p>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
