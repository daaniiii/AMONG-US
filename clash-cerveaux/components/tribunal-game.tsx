"use client"

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Scale, 
  ArrowLeft, 
  Users, 
  Play, 
  Shuffle, 
  ChevronRight, 
  Heart, 
  Flame, 
  AlertTriangle,
  Sparkles,
  Crown,
  SkipForward,
  Volume2,
  Timer,
  Gavel,
  UserCheck,
  Zap,
  X
} from 'lucide-react'
import { useAppStore, TRIBUNAL_QUESTIONS, TRIBUNAL_SENTENCES, type User as UserType } from '@/lib/store'
import { database, ref, onValue, off, get, set, update } from '@/lib/firebase'
import { cn } from '@/lib/utils'
import { notificationSound } from '@/lib/notification-sound'

type GamePhase = 'join' | 'lobby' | 'select-accused' | 'interrogation' | 'sentence' | 'next-turn' | 'results'
type Category = 'attractions' | 'flirt' | 'difficult' | 'truths' | 'temptation'

interface TribunalPlayer {
  user: UserType
  hasJoker: boolean
  questionsAnswered: number
  sentencesReceived: number
}

interface TribunalGameProps {
  sessionId?: string
}

const categoryInfo: Record<Category, { name: string; icon: React.ReactNode; color: string; bgColor: string }> = {
  attractions: { 
    name: 'Premieres Attractions', 
    icon: <Heart className="w-5 h-5" />, 
    color: 'text-green-500',
    bgColor: 'bg-green-500/10'
  },
  flirt: { 
    name: 'Flirt et Attirance', 
    icon: <Flame className="w-5 h-5" />, 
    color: 'text-red-500',
    bgColor: 'bg-red-500/10'
  },
  difficult: { 
    name: 'Choix Difficiles', 
    icon: <AlertTriangle className="w-5 h-5" />, 
    color: 'text-amber-500',
    bgColor: 'bg-amber-500/10'
  },
  truths: { 
    name: 'Verites Genantes', 
    icon: <Zap className="w-5 h-5" />, 
    color: 'text-purple-500',
    bgColor: 'bg-purple-500/10'
  },
  temptation: { 
    name: 'Tentation et Sentiments', 
    icon: <Sparkles className="w-5 h-5" />, 
    color: 'text-pink-500',
    bgColor: 'bg-pink-500/10'
  },
}

export function TribunalGame({ sessionId }: TribunalGameProps) {
  const { currentUser, setCurrentScreen, users, setUsers } = useAppStore()
  
  const [gamePlayers, setGamePlayers] = useState<string[]>([])
  
  // Game state
  const [gamePhase, setGamePhase] = useState<GamePhase>('lobby')
  const [players, setPlayers] = useState<TribunalPlayer[]>([])
  const [currentAccused, setCurrentAccused] = useState<TribunalPlayer | null>(null)
  const [currentCategory, setCurrentCategory] = useState<Category>('attractions')
  const [currentQuestion, setCurrentQuestion] = useState('')
  const [questionsAsked, setQuestionsAsked] = useState(0)
  const [usedQuestions, setUsedQuestions] = useState<string[]>([])
  const [currentSentence, setCurrentSentence] = useState('')
  const [turnHistory, setTurnHistory] = useState<string[]>([])
  const [showRules, setShowRules] = useState(false)
  const [timerActive, setTimerActive] = useState(false)
  const [timer, setTimer] = useState(30)

  // Load online users
  useEffect(() => {
    const usersRef = ref(database, 'users')
    const unsub = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const usersData = snapshot.val()
        const usersList: UserType[] = Object.values(usersData)
        setUsers(usersList.filter(u => u.isOnline))
      }
    })

    return () => off(usersRef)
  }, [setUsers])



  // Timer effect
  useEffect(() => {
    if (timerActive && timer > 0) {
      const interval = setInterval(() => {
        setTimer(prev => prev - 1)
      }, 1000)
      return () => clearInterval(interval)
    } else if (timer === 0) {
      setTimerActive(false)
    }
  }, [timerActive, timer])

  const onlineUsers = users.filter(u => !u.isAdmin && u.isOnline)
  
  // Load players from session when sessionId provided
  useEffect(() => {
    if (!sessionId || !currentUser) return
    const sessionRef = ref(database, `tribunalGames/${sessionId}`)
    
    // Add current user to session players
    get(sessionRef).then(snap => {
      const current = snap.exists() ? (snap.val().players || []) : []
      if (!current.includes(currentUser.id)) {
        const updated = [...current, currentUser.id]
        set(ref(database, `tribunalGames/${sessionId}/players`), updated)
        setGamePlayers(updated)
      } else {
        setGamePlayers(current)
      }
    })

    // Listen to players list
    const unsub = onValue(sessionRef, snap => {
      if (snap.exists()) {
        setGamePlayers(snap.val().players || [])
      }
    })
    return () => off(sessionRef)
  }, [sessionId, currentUser])


  const initializePlayers = () => {
    // Use only players who joined via code
    const playersInRoom = users.filter(u => gamePlayers.includes(u.id) && !u.isAdmin)
    const tribunalPlayers: TribunalPlayer[] = playersInRoom.map(user => ({
      user,
      hasJoker: true,
      questionsAnswered: 0,
      sentencesReceived: 0
    }))
    setPlayers(tribunalPlayers)
  }

  const startGame = () => {
    initializePlayers()
    setGamePhase('select-accused')
    setTurnHistory([])
    setUsedQuestions([])
  }

  const selectRandomAccused = () => {
    const availablePlayers = players.filter(p => !turnHistory.includes(p.user.id))
    if (availablePlayers.length === 0) {
      // Everyone has been accused, show results
      setGamePhase('results')
      return
    }
    const randomIndex = Math.floor(Math.random() * availablePlayers.length)
    setCurrentAccused(availablePlayers[randomIndex])
    setQuestionsAsked(0)
    setGamePhase('interrogation')
    pickRandomQuestion()
  }

  const pickRandomQuestion = useCallback(() => {
    const categoryQuestions = TRIBUNAL_QUESTIONS[currentCategory]
    const availableQuestions = categoryQuestions.filter(q => !usedQuestions.includes(q))
    
    if (availableQuestions.length === 0) {
      // Reset used questions for this category
      setUsedQuestions(prev => prev.filter(q => !categoryQuestions.includes(q)))
      const randomIndex = Math.floor(Math.random() * categoryQuestions.length)
      setCurrentQuestion(categoryQuestions[randomIndex])
    } else {
      const randomIndex = Math.floor(Math.random() * availableQuestions.length)
      setCurrentQuestion(availableQuestions[randomIndex])
      setUsedQuestions(prev => [...prev, availableQuestions[randomIndex]])
    }
    
    setTimer(30)
    setTimerActive(true)
  }, [currentCategory, usedQuestions])

  const handleAnswer = () => {
    setTimerActive(false)
    const newCount = questionsAsked + 1
    setQuestionsAsked(newCount)
    
    if (currentAccused) {
      setPlayers(prev => prev.map(p => 
        p.user.id === currentAccused.user.id 
          ? { ...p, questionsAnswered: p.questionsAnswered + 1 }
          : p
      ))
    }
    
    if (newCount >= 3) {
      // Minimum questions asked, can continue or move to next
      setGamePhase('next-turn')
    } else {
      pickRandomQuestion()
    }
  }

  const handleRefuse = () => {
    setTimerActive(false)
    // Show sentence
    const randomSentence = TRIBUNAL_SENTENCES[Math.floor(Math.random() * TRIBUNAL_SENTENCES.length)]
    setCurrentSentence(randomSentence)
    
    if (currentAccused) {
      setPlayers(prev => prev.map(p => 
        p.user.id === currentAccused.user.id 
          ? { ...p, sentencesReceived: p.sentencesReceived + 1 }
          : p
      ))
    }
    
    setGamePhase('sentence')
  }

  const handleUseJoker = () => {
    if (currentAccused && currentAccused.hasJoker) {
      setPlayers(prev => prev.map(p => 
        p.user.id === currentAccused.user.id 
          ? { ...p, hasJoker: false }
          : p
      ))
      setCurrentAccused({ ...currentAccused, hasJoker: false })
      pickRandomQuestion()
    }
  }

  const continueInterrogation = () => {
    setGamePhase('interrogation')
    pickRandomQuestion()
  }

  const nextTurn = () => {
    if (currentAccused) {
      setTurnHistory(prev => [...prev, currentAccused.user.id])
    }
    setCurrentAccused(null)
    
    const remainingPlayers = players.filter(p => !turnHistory.includes(p.user.id) && p.user.id !== currentAccused?.user.id)
    if (remainingPlayers.length === 0) {
      setGamePhase('results')
    } else {
      setGamePhase('select-accused')
    }
  }

  const afterSentence = () => {
    const newCount = questionsAsked + 1
    setQuestionsAsked(newCount)
    
    if (newCount >= 3) {
      setGamePhase('next-turn')
    } else {
      setGamePhase('interrogation')
      pickRandomQuestion()
    }
  }


  // Lobby Screen
  if (gamePhase === 'lobby') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-stone-100 via-white to-red-50">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-stone-200">
          <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentScreen('games')}
              className="text-stone-600 hover:bg-stone-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold text-stone-800 flex items-center gap-2">
                <Scale className="w-5 h-5 text-red-600" />
                Le Tribunal des Desirs
              </h1>
              <p className="text-xs text-stone-500">Jeu de verite et tentations</p>
            </div>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
          {/* Hero Card */}
          <Card className="border-red-200 bg-gradient-to-br from-red-600 via-red-500 to-amber-500 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />
            <CardContent className="pt-6 pb-8 relative z-10">
              <div className="flex items-center justify-center mb-4">
                <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
                  <Gavel className="w-10 h-10 text-white" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-center mb-2">Pret pour le Tribunal ?</h2>
              <p className="text-white/80 text-center text-sm">
                Revelations, tensions et choix difficiles vous attendent...
              </p>
            </CardContent>
          </Card>

          {/* Players in Room */}
          <Card className="border-stone-200 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2 text-stone-800">
                <Users className="w-4 h-4 text-amber-600" />
                Joueurs dans le salon ({gamePlayers.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 mb-4">
                {gamePlayers.map(playerId => {
                  const user = users.find(u => u.id === playerId)
                  if (!user) return null
                  return (
                    <div 
                      key={playerId}
                      className="flex items-center gap-2 px-3 py-2 rounded-full bg-stone-100 border border-stone-200"
                    >
                      <span className="text-lg">{user.avatar}</span>
                      <span className="text-sm font-medium text-stone-700">{user.name}</span>
                    </div>
                  )
                })}
                {gamePlayers.length === 0 && (
                  <p className="text-sm text-stone-500">En attente de joueurs...</p>
                )}
              </div>
              
              {gamePlayers.length >= 2 ? (
                <Button 
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  onClick={startGame}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Commencer la partie
                </Button>
              ) : (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
                  <p className="text-sm text-amber-800 text-center">
                    Minimum 2 joueurs requis pour jouer
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Rules */}
          <Card className="border-stone-200 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2 text-stone-800">
                <Scale className="w-4 h-4 text-red-600" />
                Regles du jeu
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-stone-600">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-red-600">1</span>
                </div>
                <p>Un joueur devient <strong className="text-stone-800">l&apos;accuse</strong>, les autres forment le tribunal</p>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-red-600">2</span>
                </div>
                <p>L&apos;accuse recoit <strong className="text-stone-800">minimum 3 questions</strong> (verite, choix, tentation...)</p>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <span className="font-bold text-red-600">3</span>
                </div>
                <p>Repondre <strong className="text-stone-800">honnetement</strong> OU refuser et subir une <strong className="text-stone-800">sentence</strong></p>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <Crown className="w-4 h-4 text-amber-600" />
                </div>
                <p>Chaque joueur a <strong className="text-stone-800">1 seul joker</strong> pour passer une question</p>
              </div>
            </CardContent>
          </Card>

          {/* Categories Preview */}
          <Card className="border-stone-200 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-stone-800">Categories de questions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {Object.entries(categoryInfo).map(([key, info]) => (
                <div 
                  key={key}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg",
                    info.bgColor
                  )}
                >
                  <span className={info.color}>{info.icon}</span>
                  <span className="font-medium text-stone-700">{info.name}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  // Select Accused Screen
  if (gamePhase === 'select-accused') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-stone-100 via-white to-red-50 flex flex-col">
        <header className="bg-white/95 backdrop-blur-xl border-b border-stone-200">
          <div className="max-w-lg mx-auto px-4 py-4">
            <h1 className="text-xl font-bold text-stone-800 text-center">Selection de l&apos;Accuse</h1>
            <p className="text-sm text-stone-500 text-center">Tour {turnHistory.length + 1}</p>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-6">
          <Card className="w-full max-w-sm border-red-200 bg-white">
            <CardContent className="pt-8 pb-8 text-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-red-500 to-amber-500 flex items-center justify-center mx-auto mb-6 animate-pulse">
                <Shuffle className="w-12 h-12 text-white" />
              </div>
              <h2 className="text-xl font-bold text-stone-800 mb-2">Qui sera l&apos;accuse ?</h2>
              <p className="text-stone-500 mb-6">Cliquez pour selectionner aleatoirement</p>
              
              <Button 
                className="w-full bg-red-600 hover:bg-red-700 text-white h-14 text-lg"
                onClick={selectRandomAccused}
              >
                <Gavel className="w-5 h-5 mr-2" />
                Tirer au sort
              </Button>

              <div className="mt-6 pt-6 border-t border-stone-200">
                <p className="text-xs text-stone-500 mb-2">Joueurs restants:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {players.filter(p => !turnHistory.includes(p.user.id)).map(p => (
                    <Badge key={p.user.id} variant="outline" className="border-stone-300">
                      {p.user.avatar} {p.user.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  // Interrogation Screen
  if (gamePhase === 'interrogation' && currentAccused) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-stone-100 via-white to-red-50 flex flex-col">
        <header className="bg-white/95 backdrop-blur-xl border-b border-stone-200">
          <div className="max-w-lg mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center text-xl">
                  {currentAccused.user.avatar}
                </div>
                <div>
                  <p className="font-bold text-stone-800">{currentAccused.user.name}</p>
                  <p className="text-xs text-red-600">A la barre</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-stone-500">Question {questionsAsked + 1}</p>
                {currentAccused.hasJoker && (
                  <Badge className="bg-amber-500 text-white">Joker dispo</Badge>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 flex flex-col p-4 max-w-lg mx-auto w-full">
          {/* Category Selector */}
          <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
            {Object.entries(categoryInfo).map(([key, info]) => (
              <button
                key={key}
                onClick={() => {
                  setCurrentCategory(key as Category)
                  pickRandomQuestion()
                }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all",
                  currentCategory === key
                    ? `${info.bgColor} ${info.color} ring-2 ring-current`
                    : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
                )}
              >
                {info.icon}
                <span className="text-sm font-medium">{info.name}</span>
              </button>
            ))}
          </div>

          {/* Timer */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 text-stone-500">
                <Timer className="w-4 h-4" />
                <span className="text-sm">Temps de reflexion</span>
              </div>
              <span className={cn(
                "font-mono font-bold",
                timer <= 10 ? "text-red-600" : "text-stone-700"
              )}>
                {timer}s
              </span>
            </div>
            <Progress 
              value={(timer / 30) * 100} 
              className={cn(
                "h-2",
                timer <= 10 ? "[&>div]:bg-red-500" : "[&>div]:bg-amber-500"
              )}
            />
          </div>

          {/* Question Card */}
          <Card className="flex-1 border-red-200 bg-white mb-4">
            <CardContent className="h-full flex flex-col items-center justify-center p-6 text-center">
              <div className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center mb-6",
                categoryInfo[currentCategory].bgColor
              )}>
                <span className={categoryInfo[currentCategory].color}>
                  {categoryInfo[currentCategory].icon}
                </span>
              </div>
              <p className="text-xl font-semibold text-stone-800 leading-relaxed">
                {currentQuestion}
              </p>
              <Badge className="mt-4" variant="outline">
                {categoryInfo[currentCategory].name}
              </Badge>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                className="h-14 border-stone-300 text-stone-700 hover:bg-stone-50"
                onClick={() => pickRandomQuestion()}
              >
                <Shuffle className="w-4 h-4 mr-2" />
                Autre question
              </Button>
              {currentAccused.hasJoker && (
                <Button
                  variant="outline"
                  className="h-14 border-amber-400 text-amber-600 hover:bg-amber-50"
                  onClick={handleUseJoker}
                >
                  <Crown className="w-4 h-4 mr-2" />
                  Joker
                </Button>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Button
                className="h-14 bg-green-600 hover:bg-green-700 text-white"
                onClick={handleAnswer}
              >
                <UserCheck className="w-4 h-4 mr-2" />
                A repondu
              </Button>
              <Button
                className="h-14 bg-red-600 hover:bg-red-700 text-white"
                onClick={handleRefuse}
              >
                <X className="w-4 h-4 mr-2" />
                Refuse
              </Button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  // Sentence Screen
  if (gamePhase === 'sentence' && currentAccused) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-100 via-white to-amber-50 flex flex-col items-center justify-center p-6">
        <Card className="w-full max-w-sm border-red-300 bg-white">
          <CardContent className="pt-8 pb-8 text-center">
            <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-6">
              <Gavel className="w-10 h-10 text-red-600" />
            </div>
            <h2 className="text-xl font-bold text-red-600 mb-2">SENTENCE !</h2>
            <p className="text-stone-500 mb-6">{currentAccused.user.name} doit...</p>
            
            <div className="p-6 rounded-lg bg-red-50 border border-red-200 mb-6">
              <p className="text-lg font-semibold text-red-700">{currentSentence}</p>
            </div>
            
            <Button
              className="w-full bg-red-600 hover:bg-red-700 text-white h-12"
              onClick={afterSentence}
            >
              <ChevronRight className="w-4 h-4 mr-2" />
              Continuer
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Next Turn Screen
  if (gamePhase === 'next-turn' && currentAccused) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-stone-100 via-white to-amber-50 flex flex-col items-center justify-center p-6">
        <Card className="w-full max-w-sm border-amber-300 bg-white">
          <CardContent className="pt-8 pb-8 text-center">
            <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">{currentAccused.user.avatar}</span>
            </div>
            <h2 className="text-xl font-bold text-stone-800 mb-2">Fin de l&apos;interrogatoire</h2>
            <p className="text-stone-500 mb-2">{currentAccused.user.name} a survecu !</p>
            <div className="flex justify-center gap-4 mb-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{questionsAsked}</p>
                <p className="text-xs text-stone-500">Questions</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">{currentAccused.sentencesReceived}</p>
                <p className="text-xs text-stone-500">Sentences</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                className="h-12 border-stone-300"
                onClick={continueInterrogation}
              >
                <Play className="w-4 h-4 mr-2" />
                Continuer
              </Button>
              <Button
                className="h-12 bg-red-600 hover:bg-red-700 text-white"
                onClick={nextTurn}
              >
                <SkipForward className="w-4 h-4 mr-2" />
                Suivant
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Results Screen
  if (gamePhase === 'results') {
    const sortedPlayers = [...players].sort((a, b) => b.questionsAnswered - a.questionsAnswered)
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-100 via-white to-red-50">
        <header className="bg-white/95 backdrop-blur-xl border-b border-stone-200">
          <div className="max-w-lg mx-auto px-4 py-4 text-center">
            <h1 className="text-xl font-bold text-stone-800">Fin du Tribunal</h1>
            <p className="text-sm text-stone-500">Resultats de la session</p>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
          {/* Winner */}
          {sortedPlayers[0] && (
            <Card className="border-amber-300 bg-gradient-to-br from-amber-500 to-amber-600 text-white">
              <CardContent className="pt-6 pb-6 text-center">
                <Crown className="w-12 h-12 mx-auto mb-4 text-amber-200" />
                <p className="text-amber-200 mb-2">Champion du tribunal</p>
                <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4 text-4xl">
                  {sortedPlayers[0].user.avatar}
                </div>
                <h2 className="text-2xl font-bold">{sortedPlayers[0].user.name}</h2>
                <p className="text-amber-200 mt-2">
                  {sortedPlayers[0].questionsAnswered} questions, {sortedPlayers[0].sentencesReceived} sentences
                </p>
              </CardContent>
            </Card>
          )}

          {/* All Players */}
          <Card className="border-stone-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base text-stone-800">Classement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {sortedPlayers.map((player, index) => (
                <div
                  key={player.user.id}
                  className={cn(
                    "flex items-center gap-4 p-4 rounded-lg",
                    index === 0 ? "bg-amber-50 border border-amber-200" : "bg-stone-50"
                  )}
                >
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center font-bold",
                    index === 0 ? "bg-amber-500 text-white" :
                    index === 1 ? "bg-stone-400 text-white" :
                    index === 2 ? "bg-amber-700 text-white" :
                    "bg-stone-200 text-stone-600"
                  )}>
                    {index + 1}
                  </div>
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-2xl border border-stone-200">
                    {player.user.avatar}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-stone-800">{player.user.name}</p>
                    <p className="text-sm text-stone-500">
                      {player.questionsAnswered} questions | {player.sentencesReceived} sentences
                    </p>
                  </div>
                  {!player.hasJoker && (
                    <Badge variant="outline" className="border-amber-400 text-amber-600">
                      Joker utilise
                    </Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-12 border-stone-300"
              onClick={() => setCurrentScreen('games')}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Retour
            </Button>
            <Button
              className="h-12 bg-red-600 hover:bg-red-700 text-white"
              onClick={startGame}
            >
              <Play className="w-4 h-4 mr-2" />
              Rejouer
            </Button>
          </div>
        </main>
      </div>
    )
  }

  return null
}