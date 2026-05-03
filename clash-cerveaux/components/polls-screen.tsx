"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ArrowLeft, Vote, Check, Clock, Users } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { database, ref, onValue, off, get, set } from '@/lib/firebase'
import { cn } from '@/lib/utils'
import { notificationSound } from '@/lib/notification-sound'

interface Poll {
  id: string
  question: string
  options: { id: string; text: string; votes: string[] }[]
  createdBy: string
  createdAt: number
  endsAt: number
  isActive: boolean
}

export function PollsScreen() {
  const { currentUser, setCurrentScreen, users } = useAppStore()
  const [polls, setPolls] = useState<Poll[]>([])
  const [loading, setLoading] = useState<string | null>(null)

  useEffect(() => {
    const pollsRef = ref(database, 'polls')
    const unsub = onValue(pollsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val()
        const pollsList: Poll[] = Object.entries(data).map(([id, poll]) => ({
          id,
          ...(poll as Omit<Poll, 'id'>)
        })).sort((a, b) => b.createdAt - a.createdAt)
        setPolls(pollsList)
      } else {
        setPolls([])
      }
    })

    return () => off(pollsRef)
  }, [])

  const handleVote = async (pollId: string, optionId: string) => {
    if (!currentUser) return

    setLoading(pollId)
    try {
      const pollRef = ref(database, `polls/${pollId}/options`)
      const snapshot = await get(pollRef)
      
      if (snapshot.exists()) {
        const options = snapshot.val() as Poll['options']
        
        // Remove previous vote from all options
        const updatedOptions = options.map(opt => ({
          ...opt,
          votes: (opt.votes || []).filter(v => v !== currentUser.id)
        }))
        
        // Add vote to selected option
        const optIndex = updatedOptions.findIndex(opt => opt.id === optionId)
        if (optIndex !== -1) {
          updatedOptions[optIndex].votes.push(currentUser.id)
        }
        
        await set(pollRef, updatedOptions)
        notificationSound.playSuccess()
      }
    } catch (err) {
      console.error('Error voting:', err)
    } finally {
      setLoading(null)
    }
  }

  const getMyVote = (poll: Poll) => {
    if (!currentUser) return null
    for (const opt of poll.options) {
      if (opt.votes?.includes(currentUser.id)) {
        return opt.id
      }
    }
    return null
  }

  const formatTimeRemaining = (endsAt: number) => {
    const remaining = endsAt - Date.now()
    if (remaining <= 0) return 'Expire'
    
    const minutes = Math.floor(remaining / (1000 * 60))
    const hours = Math.floor(minutes / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}min restantes`
    }
    return `${minutes}min restantes`
  }

  const activePolls = polls.filter(p => p.isActive && Date.now() < p.endsAt)
  const closedPolls = polls.filter(p => !p.isActive || Date.now() >= p.endsAt)

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentScreen('home')}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Vote className="w-5 h-5 text-primary" />
              Sondages
            </h1>
            <p className="text-xs text-muted-foreground">{activePolls.length} sondage(s) actif(s)</p>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Active Polls */}
        {activePolls.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-muted-foreground">Sondages actifs</h2>
            {activePolls.map(poll => {
              const totalVotes = poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0)
              const myVote = getMyVote(poll)
              const isLoading = loading === poll.id
              
              return (
                <Card key={poll.id} className="border-primary/30">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{poll.question}</CardTitle>
                      <Badge variant="default" className="flex-shrink-0">
                        <Clock className="w-3 h-3 mr-1" />
                        Actif
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {totalVotes} vote(s)
                      </span>
                      <span>{formatTimeRemaining(poll.endsAt)}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {poll.options.map(opt => {
                      const voteCount = opt.votes?.length || 0
                      const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0
                      const isSelected = myVote === opt.id
                      
                      return (
                        <button
                          key={opt.id}
                          onClick={() => handleVote(poll.id, opt.id)}
                          disabled={isLoading}
                          className={cn(
                            "w-full p-3 rounded-lg border text-left transition-all",
                            isSelected 
                              ? "border-primary bg-primary/5" 
                              : "border-border/50 hover:border-primary/50"
                          )}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">{opt.text}</span>
                            <div className="flex items-center gap-2">
                              {isSelected && <Check className="w-4 h-4 text-primary" />}
                              <span className="text-sm text-muted-foreground">
                                {voteCount} ({Math.round(percentage)}%)
                              </span>
                            </div>
                          </div>
                          <Progress 
                            value={percentage} 
                            className={cn(
                              "h-2",
                              isSelected && "[&>div]:bg-primary"
                            )}
                          />
                        </button>
                      )
                    })}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* Closed Polls */}
        {closedPolls.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-muted-foreground">Sondages termines</h2>
            {closedPolls.map(poll => {
              const totalVotes = poll.options.reduce((sum, opt) => sum + (opt.votes?.length || 0), 0)
              const myVote = getMyVote(poll)
              const winner = [...poll.options].sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0))[0]
              
              return (
                <Card key={poll.id} className="border-border/50 opacity-75">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{poll.question}</CardTitle>
                      <Badge variant="secondary">Termine</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {totalVotes} vote(s) au total
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {poll.options.map(opt => {
                      const voteCount = opt.votes?.length || 0
                      const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0
                      const isWinner = opt.id === winner.id && voteCount > 0
                      
                      return (
                        <div key={opt.id} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className={cn(isWinner && "font-bold")}>
                              {opt.text}
                              {isWinner && ' 🏆'}
                            </span>
                            <span className="text-muted-foreground">
                              {voteCount} ({Math.round(percentage)}%)
                            </span>
                          </div>
                          <Progress 
                            value={percentage} 
                            className={cn(
                              "h-2",
                              isWinner && "[&>div]:bg-gaming-gold"
                            )}
                          />
                        </div>
                      )
                    })}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* Empty state */}
        {polls.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Vote className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold mb-2">Aucun sondage</h3>
              <p className="text-sm text-muted-foreground">
                Il n&apos;y a pas de sondage pour le moment
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
