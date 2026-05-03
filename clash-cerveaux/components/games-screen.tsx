"use client"

import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Brain, Scale, Lock, Gamepad2, Loader2 } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { database, ref, onValue, off } from '@/lib/firebase'

interface ActiveGame {
  type: 'clash-cerveaux' | 'tribunal'
  sessionId: string
  activatedBy: string
  activatedAt: number
}

export function GamesScreen() {
  const { setCurrentScreen, setCurrentGameCode } = useAppStore()
  const [activeGame, setActiveGame] = useState<ActiveGame | null | 'loading'>('loading')

  useEffect(() => {
    const activeGameRef = ref(database, 'activeGame')
    const unsub = onValue(activeGameRef, (snapshot) => {
      if (snapshot.exists()) {
        setActiveGame(snapshot.val() as ActiveGame)
      } else {
        setActiveGame(null)
      }
    })
    return () => off(activeGameRef)
  }, [])

  const handleJoinGame = () => {
    if (!activeGame || activeGame === 'loading') return
    setCurrentGameCode(activeGame.sessionId)
    setCurrentScreen(activeGame.type)
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-4">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-primary" />
            Jeux
          </h1>
          <p className="text-xs text-muted-foreground">Espace de jeu de la soirée</p>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-4">

        {/* Loading */}
        {activeGame === 'loading' && (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* No active game */}
        {activeGame === null && (
          <div className="space-y-4">
            <Card className="border-dashed border-2 border-muted">
              <CardContent className="py-12 text-center">
                <Lock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-bold text-lg mb-2">Aucun jeu actif</h3>
                <p className="text-sm text-muted-foreground">
                  L'administrateur n'a pas encore lancé de jeu pour ce soir.
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  Revenez un peu plus tard 🕐
                </p>
              </CardContent>
            </Card>

            {/* Preview cards (greyed out) */}
            <p className="text-xs text-muted-foreground text-center font-medium uppercase tracking-wide">Jeux disponibles</p>
            
            <Card className="opacity-50 pointer-events-none border-indigo-200/50">
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-teal-500 flex items-center justify-center">
                    <Brain className="w-7 h-7 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-base">Clash des Cerveaux</h3>
                    <p className="text-xs text-muted-foreground">Quiz en équipes avec chat stratégique</p>
                  </div>
                  <Badge variant="secondary">Fermé</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="opacity-50 pointer-events-none border-red-200/50">
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-red-500 to-amber-500 flex items-center justify-center">
                    <Scale className="w-7 h-7 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-base">Le Tribunal des Désirs</h3>
                    <p className="text-xs text-muted-foreground">Révélations, tensions et choix difficiles</p>
                  </div>
                  <Badge variant="secondary">Fermé</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Active game — join button */}
        {activeGame && activeGame !== 'loading' && (
          <div className="space-y-4">
            <div className="text-center py-2">
              <div className="inline-flex items-center gap-2 bg-accent/10 text-accent rounded-full px-4 py-1.5 text-sm font-medium">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse inline-block" />
                Jeu en cours ce soir
              </div>
            </div>

            {activeGame.type === 'clash-cerveaux' ? (
              <Card className="border-indigo-300 bg-gradient-to-br from-indigo-50 to-cyan-50 overflow-hidden shadow-md">
                <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-cyan-500 to-teal-500" />
                <CardContent className="py-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 via-cyan-500 to-teal-500 flex items-center justify-center shadow-lg">
                      <Brain className="w-10 h-10 text-white" />
                    </div>
                    <div>
                      <Badge className="bg-cyan-500 text-white mb-2">Jeu actif ✓</Badge>
                      <h2 className="text-2xl font-bold text-stone-800">Clash des Cerveaux</h2>
                      <p className="text-sm text-stone-500 mt-1">Quiz en équipes · 200+ questions · Power-ups</p>
                    </div>
                    <Button
                      size="lg"
                      className="w-full h-14 text-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg"
                      onClick={handleJoinGame}
                    >
                      Rejoindre la partie →
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-red-300 bg-gradient-to-br from-red-50 to-amber-50 overflow-hidden shadow-md">
                <div className="h-1.5 bg-gradient-to-r from-red-500 via-amber-500 to-red-500" />
                <CardContent className="py-6">
                  <div className="flex flex-col items-center text-center gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-amber-500 flex items-center justify-center shadow-lg">
                      <Scale className="w-10 h-10 text-white" />
                    </div>
                    <div>
                      <Badge className="bg-red-500 text-white mb-2">Jeu actif ✓</Badge>
                      <h2 className="text-2xl font-bold text-stone-800">Le Tribunal des Désirs</h2>
                      <p className="text-sm text-stone-500 mt-1">Révélations · Tensions · Choix difficiles</p>
                    </div>
                    <Button
                      size="lg"
                      className="w-full h-14 text-lg bg-red-600 hover:bg-red-700 text-white shadow-lg"
                      onClick={handleJoinGame}
                    >
                      Rejoindre la partie →
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

      </main>
    </div>
  )
}