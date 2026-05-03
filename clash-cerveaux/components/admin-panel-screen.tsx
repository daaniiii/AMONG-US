"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, DialogTrigger } from '@/components/ui/dialog'
import { 
  ArrowLeft, 
  Megaphone, 
  Vote, 
  Plus, 
  Send, 
  Trash2, 
  Users, 
  Check, 
  X,
  Clock,
  BarChart3,
  Key,
  Brain,
  Scale
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useNotifications } from '@/components/notification-provider'
import { database, ref, onValue, off, set, push, remove, get, update } from '@/lib/firebase'
import { cn } from '@/lib/utils'

interface Poll {
  id: string
  question: string
  options: { id: string; text: string; votes: string[] }[]
  createdBy: string
  createdAt: number
  endsAt: number
  isActive: boolean
}

interface GameRoom {
  id: string
  gameType: string
  code: string
  hostId: string
  hostName: string
  players: string[]
  maxPlayers: number
  status: 'waiting' | 'playing' | 'finished'
  createdAt: number
}

export function AdminPanelScreen() {
  const { currentUser, setCurrentScreen, setCurrentGameCode, users } = useAppStore()
  const { showNotification } = useNotifications()
  
  // Announcements
  const [announcement, setAnnouncement] = useState('')
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false)
  
  // Polls
  const [polls, setPolls] = useState<Poll[]>([])
  const [showCreatePoll, setShowCreatePoll] = useState(false)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [pollDuration, setPollDuration] = useState(30) // minutes
  const [creatingPoll, setCreatingPoll] = useState(false)
  
  // Active game
  const [activeGameInfo, setActiveGameInfo] = useState<{ type: string; sessionId: string } | null>(null)
  const [activatingGame, setActivatingGame] = useState(false)

  useEffect(() => {
    // Listen to polls
    const pollsRef = ref(database, 'polls')
    const unsubPolls = onValue(pollsRef, (snapshot) => {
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

    // Listen to active game
    const activeGameRef = ref(database, 'activeGame')
    const unsubActive = onValue(activeGameRef, (snapshot) => {
      if (snapshot.exists()) {
        setActiveGameInfo(snapshot.val())
      } else {
        setActiveGameInfo(null)
      }
    })

    return () => {
      off(pollsRef)
      off(activeGameRef)
    }
  }, [])

  if (!currentUser?.isAdmin) {
    return null
  }

  // Activate a game (creates a fresh session in Firebase)
  const handleActivateGame = async (gameType: 'clash-cerveaux' | 'tribunal') => {
    setActivatingGame(true)
    try {
      const sessionId = `session_${Date.now()}`

      if (gameType === 'clash-cerveaux') {
        // Initialize clash game session
        await set(ref(database, `clashGames/${sessionId}`), {
          id: sessionId,
          code: sessionId,
          hostId: currentUser.id,
          status: 'waiting',
          teams: [
            {
              id: 'team1',
              name: 'Équipe Alpha',
              color: '#6366f1',
              emoji: '🔮',
              players: [],
              score: 0,
              streak: 0,
              maxStreak: 0,
              correctAnswers: 0,
              wrongAnswers: 0,
              gagesReceived: 0,
              gagesGiven: 0,
              powerUps: ['double', 'shield'],
              activePowerUp: null,
              isEliminated: false,
              lives: 3
            },
            {
              id: 'team2',
              name: 'Équipe Beta',
              color: '#06b6d4',
              emoji: '⚡',
              players: [],
              score: 0,
              streak: 0,
              maxStreak: 0,
              correctAnswers: 0,
              wrongAnswers: 0,
              gagesReceived: 0,
              gagesGiven: 0,
              powerUps: ['double', 'shield'],
              activePowerUp: null,
              isEliminated: false,
              lives: 3
            },
          ],
          currentTurn: 0,
          currentTeamIndex: 0,
          currentQuestion: null,
          questionStartTime: null,
          usedQuestions: [],
          timerDuration: 30,
          maxTurns: 15,
          teamChatMessages: {},
          globalChatMessages: {},
          gameMode: 'classic',
          roundType: 'normal',
          settings: {
            timerDuration: 30,
            maxTurns: 15,
            enableGages: true,
            enablePowerUps: true,
            autoAdvance: true,
            showHints: true,
            musicEnabled: true,
            soundEffectsEnabled: true,
            animationsEnabled: true
          }
        })
      } else {
        // Initialize tribunal session
        await set(ref(database, `tribunalGames/${sessionId}`), {
          id: sessionId,
          hostId: currentUser.id,
          status: 'waiting',
          players: [],
          createdAt: Date.now()
        })
      }

      // Set as active game globally
      await set(ref(database, 'activeGame'), {
        type: gameType,
        sessionId,
        activatedBy: currentUser.id,
        activatedAt: Date.now()
      })

      // Notify all players
      await showNotification({
        type: 'game',
        title: gameType === 'clash-cerveaux' ? '🧠 Clash des Cerveaux' : '⚖️ Tribunal des Désirs',
        message: 'Un jeu vient d\'être lancé ! Rejoignez depuis la section Jeux.'
      })
    } catch (err) {
      console.error('Error activating game:', err)
    } finally {
      setActivatingGame(false)
    }
  }

  // Deactivate current game
  const handleDeactivateGame = async () => {
    setActivatingGame(true)
    try {
      await set(ref(database, 'activeGame'), null)
    } catch (err) {
      console.error('Error deactivating game:', err)
    } finally {
      setActivatingGame(false)
    }
  }

  // Send announcement
  const handleSendAnnouncement = async () => {
    if (!announcement.trim()) return
    
    setSendingAnnouncement(true)
    try {
      await showNotification({
        type: 'announcement',
        title: 'Annonce Admin',
        message: announcement.trim(),
      })
      setAnnouncement('')
    } catch (err) {
      console.error('Error sending announcement:', err)
    } finally {
      setSendingAnnouncement(false)
    }
  }

  // Create poll
  const handleCreatePoll = async () => {
    if (!pollQuestion.trim() || pollOptions.filter(o => o.trim()).length < 2) return
    
    setCreatingPoll(true)
    try {
      const pollsRef = ref(database, 'polls')
      const newRef = push(pollsRef)
      
      const pollData: Omit<Poll, 'id'> = {
        question: pollQuestion.trim(),
        options: pollOptions
          .filter(o => o.trim())
          .map((text, i) => ({ id: `opt-${i}`, text: text.trim(), votes: [] })),
        createdBy: currentUser.id,
        createdAt: Date.now(),
        endsAt: Date.now() + pollDuration * 60 * 1000,
        isActive: true
      }
      
      await set(newRef, pollData)
      
      // Send notification
      await showNotification({
        type: 'poll',
        title: 'Nouveau Sondage',
        message: pollQuestion.trim(),
        data: { pollId: newRef.key }
      })
      
      setPollQuestion('')
      setPollOptions(['', ''])
      setShowCreatePoll(false)
    } catch (err) {
      console.error('Error creating poll:', err)
    } finally {
      setCreatingPoll(false)
    }
  }

  // Delete poll
  const handleDeletePoll = async (pollId: string) => {
    try {
      await remove(ref(database, `polls/${pollId}`))
    } catch (err) {
      console.error('Error deleting poll:', err)
    }
  }

  // Close poll
  const handleClosePoll = async (pollId: string) => {
    try {
      await set(ref(database, `polls/${pollId}/isActive`), false)
    } catch (err) {
      console.error('Error closing poll:', err)
    }
  }

  const onlineCount = users.filter(u => u.isOnline && !u.isAdmin).length

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCurrentScreen('profile')}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-gaming-gold" />
              Panneau Admin
            </h1>
            <p className="text-xs text-muted-foreground">{onlineCount} joueur(s) en ligne</p>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Announcements */}
        <Card className="border-amber-200/50 bg-amber-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-600" />
              Annonces
            </CardTitle>
            <CardDescription>Envoyez une annonce a tous les joueurs connectes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              placeholder="Votre annonce..."
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              rows={3}
            />
            <Button 
              className="w-full bg-amber-600 hover:bg-amber-700 text-white"
              onClick={handleSendAnnouncement}
              disabled={sendingAnnouncement || !announcement.trim()}
            >
              <Send className="w-4 h-4 mr-2" />
              {sendingAnnouncement ? 'Envoi...' : 'Envoyer l\'annonce'}
            </Button>
          </CardContent>
        </Card>

        {/* Polls Section */}
        <Card className="border-primary/30">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Vote className="w-4 h-4 text-primary" />
                Sondages
              </CardTitle>
              <Dialog open={showCreatePoll} onOpenChange={setShowCreatePoll}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1">
                    <Plus className="w-4 h-4" />
                    Creer
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Creer un sondage</DialogTitle>
                    <DialogDescription>
                      Creez un sondage et envoyez une notification
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Question</label>
                      <Input
                        placeholder="Votre question..."
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">Options</label>
                      <div className="space-y-2">
                        {pollOptions.map((opt, i) => (
                          <div key={i} className="flex gap-2">
                            <Input
                              placeholder={`Option ${i + 1}`}
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...pollOptions]
                                newOpts[i] = e.target.value
                                setPollOptions(newOpts)
                              }}
                            />
                            {i > 1 && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setPollOptions(pollOptions.filter((_, j) => j !== i))}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                        {pollOptions.length < 6 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPollOptions([...pollOptions, ''])}
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Ajouter option
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium mb-2 block">Duree (minutes)</label>
                      <Input
                        type="number"
                        min={5}
                        max={1440}
                        value={pollDuration}
                        onChange={(e) => setPollDuration(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">Annuler</Button>
                    </DialogClose>
                    <Button 
                      onClick={handleCreatePoll}
                      disabled={creatingPoll || !pollQuestion.trim() || pollOptions.filter(o => o.trim()).length < 2}
                    >
                      {creatingPoll ? 'Creation...' : 'Publier'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {polls.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucun sondage actif
              </p>
            ) : (
              polls.map(poll => {
                const safeOptions = (poll.options || []).map(opt => ({
                  ...opt,
                  votes: opt.votes || []
                }))
                const totalVotes = safeOptions.reduce((sum, opt) => sum + opt.votes.length, 0)
                const isExpired = Date.now() > poll.endsAt
                
                return (
                  <div 
                    key={poll.id}
                    className={cn(
                      "p-4 rounded-lg border",
                      poll.isActive && !isExpired ? "bg-card" : "bg-muted/50 opacity-75"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <p className="font-medium">{poll.question}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={poll.isActive && !isExpired ? "default" : "secondary"}>
                            {!poll.isActive ? 'Ferme' : isExpired ? 'Expire' : 'Actif'}
                          </Badge>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {totalVotes} vote(s)
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        {poll.isActive && !isExpired && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleClosePoll(poll.id)}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDeletePoll(poll.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      {safeOptions.map(opt => {
                        const percentage = totalVotes > 0 ? (opt.votes.length / totalVotes) * 100 : 0
                        return (
                          <div key={opt.id}>
                            <div className="flex justify-between text-sm mb-1">
                              <span>{opt.text}</span>
                              <span className="text-muted-foreground">{opt.votes.length} ({Math.round(percentage)}%)</span>
                            </div>
                            <Progress value={percentage} className="h-2" />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        {/* Jeu Actif */}
        <Card className="border-accent/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Key className="w-4 h-4 text-accent" />
              Jeu Actif
            </CardTitle>
            <CardDescription>
              Activez un jeu pour que tous les joueurs puissent y accéder directement
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Current active game status */}
            {activeGameInfo ? (
              <div className="p-4 rounded-xl border-2 border-accent/50 bg-accent/5 text-center">
                <div className="text-2xl mb-1">
                  {activeGameInfo.type === 'clash-cerveaux' ? '🧠' : '⚖️'}
                </div>
                <p className="font-bold text-base">
                  {activeGameInfo.type === 'clash-cerveaux' ? 'Clash des Cerveaux' : 'Le Tribunal des Désirs'}
                </p>
                <Badge className="bg-accent text-background mt-1">En cours ✓</Badge>
                <p className="text-xs text-muted-foreground mt-2">
                  Les joueurs peuvent rejoindre depuis la section Jeux
                </p>
                <button
                  className="mt-2 w-full text-xs py-1.5 px-3 rounded-lg bg-accent text-background font-semibold hover:opacity-90 transition-opacity"
                  onClick={() => {
                    setCurrentGameCode(activeGameInfo.sessionId)
                    setCurrentScreen(activeGameInfo.type as 'clash-cerveaux' | 'tribunal')
                  }}
                >
                  Rejoindre en tant qu'hôte →
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed text-center text-muted-foreground">
                <p className="text-sm">Aucun jeu actif pour le moment</p>
                <p className="text-xs mt-1">Activez un jeu ci-dessous</p>
              </div>
            )}

            {/* Activate buttons */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-2">
                <div className="p-3 rounded-lg border bg-gradient-to-br from-indigo-50 to-cyan-50 text-center">
                  <Brain className="w-7 h-7 text-indigo-600 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-indigo-800">Clash des Cerveaux</p>
                  <p className="text-[10px] text-indigo-500 mb-2">Quiz en équipes</p>
                  {activeGameInfo?.type === 'clash-cerveaux' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full h-8 text-xs border-red-300 text-red-600 hover:bg-red-50"
                      onClick={() => handleDeactivateGame()}
                      disabled={activatingGame}
                    >
                      Désactiver
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full h-8 text-xs bg-indigo-600 hover:bg-indigo-700"
                      onClick={() => handleActivateGame('clash-cerveaux')}
                      disabled={activatingGame}
                    >
                      {activatingGame ? '...' : 'Activer'}
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="p-3 rounded-lg border bg-gradient-to-br from-red-50 to-amber-50 text-center">
                  <Scale className="w-7 h-7 text-red-600 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-red-800">Tribunal des Désirs</p>
                  <p className="text-[10px] text-red-500 mb-2">Vérités & choix</p>
                  {activeGameInfo?.type === 'tribunal' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full h-8 text-xs border-red-300 text-red-600 hover:bg-red-50"
                      onClick={() => handleDeactivateGame()}
                      disabled={activatingGame}
                    >
                      Désactiver
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="w-full h-8 text-xs bg-red-600 hover:bg-red-700"
                      onClick={() => handleActivateGame('tribunal')}
                      disabled={activatingGame}
                    >
                      {activatingGame ? '...' : 'Activer'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}