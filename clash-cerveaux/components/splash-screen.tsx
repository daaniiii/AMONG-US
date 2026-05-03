"use client"

import { useEffect } from 'react'
import { Heart, Sparkles } from 'lucide-react'

interface SplashScreenProps {
  onComplete: () => void
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete()
    }, 2500)
    return () => clearTimeout(timer)
  }, [onComplete])

  return (
    <div className="fixed inset-0 bg-background flex flex-col items-center justify-center gap-8 z-50">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse delay-500" />
      </div>
      
      {/* Logo */}
      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="relative animate-float">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center animate-pulse-glow">
            <Heart className="w-12 h-12 text-primary-foreground" fill="currentColor" />
          </div>
          <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-gaming-gold animate-pulse" />
        </div>
        
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight">
            Among-Us <span className="text-primary">🔞</span><span className="text-destructive">❤️</span>
          </h1>
          <p className="text-muted-foreground mt-2 font-mono text-sm">Espace de détente & jeux</p>
        </div>
        
        {/* Loading dots */}
        <div className="flex gap-2 mt-4">
          <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 rounded-full bg-accent animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 rounded-full bg-gaming-gold animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}
