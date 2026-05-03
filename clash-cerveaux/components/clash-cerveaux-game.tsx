"use client"

import { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Brain,
  ArrowLeft, 
  Users, 
  Play, 
  Trophy,
  Timer,
  Send,
  Crown,
  Check,
  X,
  MessageCircle,
  Lock,
  Unlock,
  Zap,
  Target,
  Lightbulb,
  Calculator,
  Globe,
  Sparkles,
  Volume2,
  VolumeX,
  Star,
  Flame,
  Shield,
  Swords,
  Gift,
  Medal,
  TrendingUp,
  Clock,
  AlertCircle,
  Heart,
  Skull,
  PartyPopper,
  Dice1,
  Dice2,
  Dice3,
  Dice4,
  Dice5,
  Dice6,
  Music,
  Film,
  Gamepad2,
  Pizza,
  Car,
  Plane,
  MapPin,
  Book,
  Palette,
  Dumbbell,
  Coffee,
  Moon,
  Sun,
  ThumbsUp,
  ThumbsDown,
  Eye,
  EyeOff,
  SkipForward,
  RefreshCw,
  Award,
  Bomb,
  Laugh,
  Angry,
  Frown,
  Meh,
  Smile,
  CircleDot,
  Hourglass,
  Bolt,
  Gem,
  Ghost,
  Cigarette,
  Wine,
  Beer,
  HandMetal,
  Mic,
  Camera,
  Phone,
  Tv,
  Headphones,
  Radio,
  Podcast,
  Newspaper,
  FileText,
  Hash,
  AtSign,
  Link,
  Bookmark,
  Tag,
  Flag,
  MapPinned,
  Navigation,
  Compass,
  Mountain,
  TreePine,
  Waves,
  Snowflake,
  CloudRain,
  Wind,
  Thermometer,
  Umbrella,
  Sunrise,
  Sunset
} from 'lucide-react'
import { useAppStore, type User as UserType } from '@/lib/store'
import { database, ref, onValue, off, set, push, update } from '@/lib/firebase'
import { cn } from '@/lib/utils'
import { notificationSound } from '@/lib/notification-sound'
import { useNotifications } from '@/components/notification-provider'

// ============================================================================
// TYPES ET INTERFACES
// ============================================================================

type QuestionCategory = 
  | 'culture' 
  | 'logique' 
  | 'rapidite' 
  | 'fun' 
  | 'defi' 
  | 'verite' 
  | 'dilemme'
  | 'connaissance'
  | 'musique'
  | 'sport'
  | 'cinema'
  | 'geographie'
  | 'histoire'
  | 'sciences'
  | 'vocabulaire'
  | 'devinette'
  | 'bonus'

type QuestionDifficulty = 'facile' | 'moyen' | 'difficile' | 'expert' | 'extreme'

interface Question {
  id: number
  type: QuestionCategory
  question: string
  answers?: string[]
  isOpenEnded?: boolean
  timeLimit?: number
  points: number
  difficulty: QuestionDifficulty
  subcategory?: string
  emoji?: string
  hint?: string
}

interface Gage {
  id: number
  description: string
  severity: 'leger' | 'moyen' | 'intense' | 'extreme'
  emoji: string
  category: 'fun' | 'defi' | 'social' | 'creativite' | 'physique'
}

type PowerUpType = 'double' | 'shield' | 'steal' | 'time' | 'hint' | 'skip' | 'revenge' | 'freeze'

interface PowerUp {
  type: PowerUpType
  name: string
  description: string
  icon: React.ReactNode
  color: string
}

interface Team {
  id: string
  name: string
  color: string
  emoji: string
  players: string[]
  score: number
  streak: number
  maxStreak: number
  correctAnswers: number
  wrongAnswers: number
  gagesReceived: number
  gagesGiven: number
  powerUps: PowerUpType[]
  activePowerUp?: PowerUpType
  isEliminated?: boolean
  lives: number
}

interface ChatMessage {
  id: string
  oderId: string
  userName: string
  userAvatar: string
  message: string
  timestamp: number
  teamId?: string
  type?: 'message' | 'system' | 'answer' | 'gage' | 'powerup'
}

type GameMode = 'classic' | 'blitz' | 'survival' | 'elimination' | 'party' | 'duel'
type RoundType = 'normal' | 'bonus' | 'steal' | 'gage' | 'lightning' | 'finale'

interface GameSettings {
  maxTurns: number
  timerDuration: number
  enableGages: boolean
  enablePowerUps: boolean
  enableChat: boolean
  difficultyProgression: boolean
  allowSkip: boolean
  livesPerTeam: number
  bonusRoundFrequency: number
  gageOnWrongAnswer: boolean
  gageOnStreak: number
  autoAdvance: boolean
  showHints: boolean
  musicEnabled: boolean
  soundEffectsEnabled: boolean
  animationsEnabled: boolean
}

interface GameState {
  id: string
  code: string
  hostId: string
  status: 'waiting' | 'countdown' | 'playing' | 'paused' | 'gage' | 'finished'
  teams: Team[]
  currentTurn: number
  currentTeamIndex: number
  currentQuestion: Question | null
  currentGage: Gage | null
  gageTargetTeamId: string | null
  questionStartTime: number | null
  usedQuestions: number[]
  usedGages: number[]
  settings: GameSettings
  roundType: RoundType
  teamChatMessages: Record<string, ChatMessage[]>
  globalChatMessages: ChatMessage[]
  lastAnswer?: { teamId: string; correct: boolean; answer: string; points: number }
  gameMode: GameMode
  countdownValue: number
  specialEvents: string[]
  leaderboardHistory: Array<{ turn: number; scores: Record<string, number> }>
}

// ============================================================================
// CONSTANTES - POWER-UPS
// ============================================================================

const POWER_UPS: Record<PowerUpType, PowerUp> = {
  double: { 
    type: 'double', 
    name: 'Double', 
    description: 'Double les points de cette question', 
    icon: <Sparkles className="w-4 h-4" />,
    color: 'bg-yellow-500'
  },
  shield: { 
    type: 'shield', 
    name: 'Bouclier', 
    description: 'Protege contre les points negatifs', 
    icon: <Shield className="w-4 h-4" />,
    color: 'bg-blue-500'
  },
  steal: { 
    type: 'steal', 
    name: 'Vol', 
    description: 'Volez les points si adversaire rate', 
    icon: <Swords className="w-4 h-4" />,
    color: 'bg-red-500'
  },
  time: { 
    type: 'time', 
    name: '+15s', 
    description: '+15 secondes pour repondre', 
    icon: <Clock className="w-4 h-4" />,
    color: 'bg-green-500'
  },
  hint: { 
    type: 'hint', 
    name: 'Indice', 
    description: 'Revele un indice precieux', 
    icon: <Lightbulb className="w-4 h-4" />,
    color: 'bg-amber-500'
  },
  skip: { 
    type: 'skip', 
    name: 'Passer', 
    description: 'Passer cette question sans penalite', 
    icon: <SkipForward className="w-4 h-4" />,
    color: 'bg-purple-500'
  },
  revenge: { 
    type: 'revenge', 
    name: 'Revanche', 
    description: 'Donne un gage a une equipe', 
    icon: <Bomb className="w-4 h-4" />,
    color: 'bg-orange-500'
  },
  freeze: { 
    type: 'freeze', 
    name: 'Gel', 
    description: 'Gele le chrono pendant 5s', 
    icon: <Snowflake className="w-4 h-4" />,
    color: 'bg-cyan-500'
  }
}

// ============================================================================
// CONSTANTES - GAGES (150+ gages)
// ============================================================================

const GAGES: Gage[] = [
  // GAGES LEGERS (30)
  { id: 1, description: "Fais ton plus beau sourire pendant 10 secondes", severity: 'leger', emoji: '😁', category: 'fun' },
  { id: 2, description: "Dis le nom de tous les joueurs a l'envers", severity: 'leger', emoji: '🔄', category: 'fun' },
  { id: 3, description: "Fais un compliment sincere a chaque equipe", severity: 'leger', emoji: '💝', category: 'social' },
  { id: 4, description: "Imite un animal pendant 15 secondes", severity: 'leger', emoji: '🦁', category: 'fun' },
  { id: 5, description: "Chante le refrain de ta chanson preferee", severity: 'leger', emoji: '🎤', category: 'creativite' },
  { id: 6, description: "Fais 10 jumping jacks", severity: 'leger', emoji: '🏃', category: 'physique' },
  { id: 7, description: "Raconte une blague (meme nulle)", severity: 'leger', emoji: '😂', category: 'fun' },
  { id: 8, description: "Dis 'je suis le/la meilleur(e)' avec conviction", severity: 'leger', emoji: '🏆', category: 'fun' },
  { id: 9, description: "Fais un high-five virtuel a tout le monde", severity: 'leger', emoji: '🖐️', category: 'social' },
  { id: 10, description: "Dis 3 choses que tu aimes chez toi", severity: 'leger', emoji: '❤️', category: 'social' },
  { id: 11, description: "Fais ton meilleur accent etranger", severity: 'leger', emoji: '🗣️', category: 'creativite' },
  { id: 12, description: "Mime ton emoji prefere", severity: 'leger', emoji: '🎭', category: 'creativite' },
  { id: 13, description: "Dis l'alphabet a l'envers jusqu'a T", severity: 'leger', emoji: '🔤', category: 'defi' },
  { id: 14, description: "Fais une pose de super-heros pendant 10s", severity: 'leger', emoji: '🦸', category: 'fun' },
  { id: 15, description: "Dis ton nom complet en rappant", severity: 'leger', emoji: '🎵', category: 'creativite' },
  { id: 16, description: "Fais un clin d'oeil a la camera/groupe", severity: 'leger', emoji: '😉', category: 'fun' },
  { id: 17, description: "Dis 'papillon' 5 fois tres vite", severity: 'leger', emoji: '🦋', category: 'fun' },
  { id: 18, description: "Montre ta danse de victoire", severity: 'leger', emoji: '💃', category: 'fun' },
  { id: 19, description: "Fais le bruit d'un klaxon de voiture", severity: 'leger', emoji: '🚗', category: 'fun' },
  { id: 20, description: "Dis quelque chose de gentil sur l'equipe gagnante", severity: 'leger', emoji: '🌟', category: 'social' },
  { id: 21, description: "Compte jusqu'a 20 en tapant des mains", severity: 'leger', emoji: '👏', category: 'physique' },
  { id: 22, description: "Fais semblant d'etre un robot pendant 15s", severity: 'leger', emoji: '🤖', category: 'creativite' },
  { id: 23, description: "Dis le mot 'anticonstitutionnellement'", severity: 'leger', emoji: '📚', category: 'defi' },
  { id: 24, description: "Fais un bisou a ta main et envoie-le", severity: 'leger', emoji: '💋', category: 'fun' },
  { id: 25, description: "Dis 'Je suis une patate' avec serieux", severity: 'leger', emoji: '🥔', category: 'fun' },
  { id: 26, description: "Nomme 5 pays en 10 secondes", severity: 'leger', emoji: '🌍', category: 'defi' },
  { id: 27, description: "Fais ton meilleur rugissement de lion", severity: 'leger', emoji: '🦁', category: 'fun' },
  { id: 28, description: "Dis un virelangue de ton choix", severity: 'leger', emoji: '👅', category: 'defi' },
  { id: 29, description: "Fais 5 squats", severity: 'leger', emoji: '🏋️', category: 'physique' },
  { id: 30, description: "Applaudis pendant 10 secondes sans t'arreter", severity: 'leger', emoji: '👏', category: 'physique' },

  // GAGES MOYENS (50)
  { id: 31, description: "Appelle quelqu'un et dis 'Je t'aime' puis raccroche", severity: 'moyen', emoji: '📱', category: 'social' },
  { id: 32, description: "Poste une story/statut embarrassant(e)", severity: 'moyen', emoji: '📸', category: 'social' },
  { id: 33, description: "Fais 20 pompes", severity: 'moyen', emoji: '💪', category: 'physique' },
  { id: 34, description: "Imite quelqu'un du groupe pendant 30s", severity: 'moyen', emoji: '🎭', category: 'creativite' },
  { id: 35, description: "Raconte ton moment le plus genant", severity: 'moyen', emoji: '😳', category: 'social' },
  { id: 36, description: "Laisse les autres choisir ta photo de profil pour 24h", severity: 'moyen', emoji: '🖼️', category: 'social' },
  { id: 37, description: "Envoie un message a ton dernier message non lu", severity: 'moyen', emoji: '💬', category: 'social' },
  { id: 38, description: "Fais une declaration d'amour a un objet proche", severity: 'moyen', emoji: '💕', category: 'creativite' },
  { id: 39, description: "Chante une chanson complete choisie par les autres", severity: 'moyen', emoji: '🎶', category: 'creativite' },
  { id: 40, description: "Fais le tour de la piece en marchant comme un crabe", severity: 'moyen', emoji: '🦀', category: 'physique' },
  { id: 41, description: "Dis ce que tu penses vraiment de quelqu'un du groupe", severity: 'moyen', emoji: '💭', category: 'social' },
  { id: 42, description: "Montre ta galerie photo pendant 30 secondes", severity: 'moyen', emoji: '📷', category: 'social' },
  { id: 43, description: "Fais une seance de twerk pendant 15s", severity: 'moyen', emoji: '🍑', category: 'fun' },
  { id: 44, description: "Dis tes 3 plus grandes peurs", severity: 'moyen', emoji: '😨', category: 'social' },
  { id: 45, description: "Envoie un emoji coeur a la 3eme personne dans tes DM", severity: 'moyen', emoji: '❤️', category: 'social' },
  { id: 46, description: "Fais un freestyle rap de 30 secondes", severity: 'moyen', emoji: '🎤', category: 'creativite' },
  { id: 47, description: "Dis une chose que tu n'as jamais dite a personne", severity: 'moyen', emoji: '🤫', category: 'social' },
  { id: 48, description: "Imite une celebrite pendant 1 minute", severity: 'moyen', emoji: '⭐', category: 'creativite' },
  { id: 49, description: "Montre tes recherches Google recentes", severity: 'moyen', emoji: '🔍', category: 'social' },
  { id: 50, description: "Fais une planche pendant 30 secondes", severity: 'moyen', emoji: '🧘', category: 'physique' },
  { id: 51, description: "Dis ce qui te plait chez chaque personne du groupe", severity: 'moyen', emoji: '💝', category: 'social' },
  { id: 52, description: "Fais semblant de pleurer pendant 20s", severity: 'moyen', emoji: '😭', category: 'creativite' },
  { id: 53, description: "Raconte ton reve le plus bizarre", severity: 'moyen', emoji: '💤', category: 'social' },
  { id: 54, description: "Fais une danse TikTok de ton choix", severity: 'moyen', emoji: '📱', category: 'fun' },
  { id: 55, description: "Dis ton crush actuel ou passe", severity: 'moyen', emoji: '😍', category: 'social' },
  { id: 56, description: "Fais 30 abdos", severity: 'moyen', emoji: '💪', category: 'physique' },
  { id: 57, description: "Envoie un vocal chantant a quelqu'un", severity: 'moyen', emoji: '🎵', category: 'social' },
  { id: 58, description: "Dis ta plus grande honte", severity: 'moyen', emoji: '🙈', category: 'social' },
  { id: 59, description: "Fais le moonwalk (ou essaie)", severity: 'moyen', emoji: '🌙', category: 'fun' },
  { id: 60, description: "Raconte ta pire date/rendez-vous", severity: 'moyen', emoji: '💔', category: 'social' },
  { id: 61, description: "Montre la derniere photo de ta galerie", severity: 'moyen', emoji: '📸', category: 'social' },
  { id: 62, description: "Dis un secret sur toi que personne ne connait", severity: 'moyen', emoji: '🔐', category: 'social' },
  { id: 63, description: "Fais une seance de yoga pose pendant 1 minute", severity: 'moyen', emoji: '🧘', category: 'physique' },
  { id: 64, description: "Imite ton professeur/boss prefere", severity: 'moyen', emoji: '👨‍🏫', category: 'creativite' },
  { id: 65, description: "Dis quelque chose que tu regrettes d'avoir fait", severity: 'moyen', emoji: '😔', category: 'social' },
  { id: 66, description: "Fais une battle de danse avec quelqu'un", severity: 'moyen', emoji: '💃', category: 'fun' },
  { id: 67, description: "Envoie un message bizarre a ton/ta meilleur(e) ami(e)", severity: 'moyen', emoji: '💬', category: 'social' },
  { id: 68, description: "Montre ton fond d'ecran", severity: 'moyen', emoji: '📱', category: 'social' },
  { id: 69, description: "Dis ce que tu changerais chez toi physiquement", severity: 'moyen', emoji: '🪞', category: 'social' },
  { id: 70, description: "Fais le bruit de 5 animaux differents", severity: 'moyen', emoji: '🐘', category: 'fun' },
  { id: 71, description: "Raconte ta plus grosse betise d'enfance", severity: 'moyen', emoji: '👶', category: 'social' },
  { id: 72, description: "Fais une pub pour un produit imaginaire", severity: 'moyen', emoji: '📺', category: 'creativite' },
  { id: 73, description: "Dis ce que tu penses de ce jeu honnetement", severity: 'moyen', emoji: '🎮', category: 'social' },
  { id: 74, description: "Montre ta playlist musicale", severity: 'moyen', emoji: '🎧', category: 'social' },
  { id: 75, description: "Fais une imitation de bebe pendant 20s", severity: 'moyen', emoji: '👶', category: 'fun' },
  { id: 76, description: "Dis la chose la plus folle que tu as faite", severity: 'moyen', emoji: '🤪', category: 'social' },
  { id: 77, description: "Fais 15 burpees", severity: 'moyen', emoji: '🏃', category: 'physique' },
  { id: 78, description: "Envoie un selfie sans filtre dans le chat", severity: 'moyen', emoji: '🤳', category: 'social' },
  { id: 79, description: "Dis ce qui t'attire chez quelqu'un du groupe", severity: 'moyen', emoji: '👀', category: 'social' },
  { id: 80, description: "Fais une confession que tu n'as jamais faite", severity: 'moyen', emoji: '🙊', category: 'social' },

  // GAGES INTENSES (50)
  { id: 81, description: "Appelle ton ex et demande de ses nouvelles", severity: 'intense', emoji: '💔', category: 'social' },
  { id: 82, description: "Publie un statut declarant ton amour a quelqu'un", severity: 'intense', emoji: '💕', category: 'social' },
  { id: 83, description: "Dis la verite sur ce que tu penses d'un membre du groupe", severity: 'intense', emoji: '🗣️', category: 'social' },
  { id: 84, description: "Montre ta derniere conversation privee", severity: 'intense', emoji: '💬', category: 'social' },
  { id: 85, description: "Fais 50 pompes (ou autant que possible)", severity: 'intense', emoji: '💪', category: 'physique' },
  { id: 86, description: "Avoue quelque chose d'embarrassant sur toi", severity: 'intense', emoji: '😳', category: 'social' },
  { id: 87, description: "Envoie un message a ton crush actuel", severity: 'intense', emoji: '💘', category: 'social' },
  { id: 88, description: "Fais une seance de roast a une personne du groupe", severity: 'intense', emoji: '🔥', category: 'social' },
  { id: 89, description: "Raconte ta pire experience de vie", severity: 'intense', emoji: '😢', category: 'social' },
  { id: 90, description: "Dis un mensonge que tu as deja dit a tes parents", severity: 'intense', emoji: '🤥', category: 'social' },
  { id: 91, description: "Montre les 10 dernieres photos de ta galerie", severity: 'intense', emoji: '📷', category: 'social' },
  { id: 92, description: "Envoie un message d'amour a un numero au hasard", severity: 'intense', emoji: '💌', category: 'social' },
  { id: 93, description: "Fais une declaration a quelqu'un du groupe", severity: 'intense', emoji: '❤️', category: 'social' },
  { id: 94, description: "Dis ce que tu penses vraiment de l'equipe adverse", severity: 'intense', emoji: '💭', category: 'social' },
  { id: 95, description: "Montre tes messages Instagram/WhatsApp a quelqu'un", severity: 'intense', emoji: '📱', category: 'social' },
  { id: 96, description: "Fais une video embarrassante a poster plus tard", severity: 'intense', emoji: '🎬', category: 'social' },
  { id: 97, description: "Dis ta plus grande insecurite", severity: 'intense', emoji: '😥', category: 'social' },
  { id: 98, description: "Appelle quelqu'un et chante une chanson complete", severity: 'intense', emoji: '🎤', category: 'social' },
  { id: 99, description: "Raconte ton experience la plus embarrassante en public", severity: 'intense', emoji: '🙈', category: 'social' },
  { id: 100, description: "Dis ce que tu detestes chez quelqu'un present", severity: 'intense', emoji: '😤', category: 'social' },
  { id: 101, description: "Fais une planche pendant 1 minute complete", severity: 'intense', emoji: '🧘', category: 'physique' },
  { id: 102, description: "Envoie un message random a 5 personnes", severity: 'intense', emoji: '💬', category: 'social' },
  { id: 103, description: "Dis le pire mensonge que tu as raconte", severity: 'intense', emoji: '🤥', category: 'social' },
  { id: 104, description: "Montre ton historique de recherche YouTube", severity: 'intense', emoji: '▶️', category: 'social' },
  { id: 105, description: "Fais une declaration video pour poster sur les reseaux", severity: 'intense', emoji: '📹', category: 'social' },
  { id: 106, description: "Dis ce que tu ferais si tu gagnais au loto", severity: 'intense', emoji: '💰', category: 'social' },
  { id: 107, description: "Raconte ta plus grosse trahison", severity: 'intense', emoji: '🗡️', category: 'social' },
  { id: 108, description: "Fais 100 squats (ou autant que possible)", severity: 'intense', emoji: '🏋️', category: 'physique' },
  { id: 109, description: "Envoie un emoji bizarre a ton/ta boss/prof", severity: 'intense', emoji: '👔', category: 'social' },
  { id: 110, description: "Dis ton plus gros regret dans la vie", severity: 'intense', emoji: '😞', category: 'social' },
  { id: 111, description: "Montre ta liste de musique la plus embarrassante", severity: 'intense', emoji: '🎵', category: 'social' },
  { id: 112, description: "Fais une seance de stand-up comedy de 2 minutes", severity: 'intense', emoji: '🎤', category: 'creativite' },
  { id: 113, description: "Dis quelque chose que tu n'as jamais dit a personne", severity: 'intense', emoji: '🤫', category: 'social' },
  { id: 114, description: "Appelle ta mere/pere et dis 'je t'aime' 5 fois", severity: 'intense', emoji: '👨‍👩‍👧', category: 'social' },
  { id: 115, description: "Raconte ton premier baiser en detail", severity: 'intense', emoji: '💋', category: 'social' },
  { id: 116, description: "Montre tes notes/app la plus utilisee", severity: 'intense', emoji: '📝', category: 'social' },
  { id: 117, description: "Fais un strip poker... emotionnel (dis 5 secrets)", severity: 'intense', emoji: '🃏', category: 'social' },
  { id: 118, description: "Envoie un message a quelqu'un que tu as ghoste", severity: 'intense', emoji: '👻', category: 'social' },
  { id: 119, description: "Dis ce qui te rend le plus jaloux", severity: 'intense', emoji: '😒', category: 'social' },
  { id: 120, description: "Fais une video drole a envoyer a quelqu'un", severity: 'intense', emoji: '🎥', category: 'social' },
  { id: 121, description: "Raconte ta plus grosse deception amoureuse", severity: 'intense', emoji: '💔', category: 'social' },
  { id: 122, description: "Dis ce que tu penses de la relation de quelqu'un", severity: 'intense', emoji: '💑', category: 'social' },
  { id: 123, description: "Montre ton dernier achat en ligne", severity: 'intense', emoji: '🛒', category: 'social' },
  { id: 124, description: "Fais une declaration d'amitie sincere a quelqu'un", severity: 'intense', emoji: '🤝', category: 'social' },
  { id: 125, description: "Dis ta plus grande qualite et ton plus gros defaut", severity: 'intense', emoji: '⚖️', category: 'social' },
  { id: 126, description: "Envoie une demande d'ami a ton premier ex", severity: 'intense', emoji: '👤', category: 'social' },
  { id: 127, description: "Raconte une situation ou tu as eu tres peur", severity: 'intense', emoji: '😱', category: 'social' },
  { id: 128, description: "Fais un defi physique choisi par l'autre equipe", severity: 'intense', emoji: '🏃', category: 'physique' },
  { id: 129, description: "Dis ce que tu changerais dans ta vie si possible", severity: 'intense', emoji: '🔄', category: 'social' },
  { id: 130, description: "Montre ta boite de reception non lue", severity: 'intense', emoji: '📬', category: 'social' },

  // GAGES EXTREMES (20)
  { id: 131, description: "Publie une photo embarrassante de toi", severity: 'extreme', emoji: '📸', category: 'social' },
  { id: 132, description: "Appelle ton crush et avoue tes sentiments", severity: 'extreme', emoji: '💕', category: 'social' },
  { id: 133, description: "Laisse quelqu'un poster sur tes reseaux", severity: 'extreme', emoji: '📱', category: 'social' },
  { id: 134, description: "Dis quelque chose que tu n'as JAMAIS dit a personne", severity: 'extreme', emoji: '🤐', category: 'social' },
  { id: 135, description: "Fais 100 pompes ou reste jusqu'a l'echec", severity: 'extreme', emoji: '💪', category: 'physique' },
  { id: 136, description: "Envoie un message d'amour a la personne que tu detestes", severity: 'extreme', emoji: '💌', category: 'social' },
  { id: 137, description: "Montre TOUTES tes conversations recentes", severity: 'extreme', emoji: '💬', category: 'social' },
  { id: 138, description: "Fais une live video de 1 minute embarrassante", severity: 'extreme', emoji: '🔴', category: 'social' },
  { id: 139, description: "Dis la chose la plus mechante que tu as pensee", severity: 'extreme', emoji: '😈', category: 'social' },
  { id: 140, description: "Appelle un numero au hasard et chante", severity: 'extreme', emoji: '🎤', category: 'social' },
  { id: 141, description: "Montre ton compte bancaire (le solde)", severity: 'extreme', emoji: '💳', category: 'social' },
  { id: 142, description: "Dis ton secret le plus profond", severity: 'extreme', emoji: '🔐', category: 'social' },
  { id: 143, description: "Fais quelque chose d'embarrassant en public", severity: 'extreme', emoji: '🏙️', category: 'social' },
  { id: 144, description: "Envoie 'Tu me manques' a 3 ex differents", severity: 'extreme', emoji: '💔', category: 'social' },
  { id: 145, description: "Laisse le groupe choisir ton statut pour 24h", severity: 'extreme', emoji: '✍️', category: 'social' },
  { id: 146, description: "Dis ce que tu penses VRAIMENT de chaque personne", severity: 'extreme', emoji: '💯', category: 'social' },
  { id: 147, description: "Montre tes photos archivees/cachees", severity: 'extreme', emoji: '📷', category: 'social' },
  { id: 148, description: "Fais une declaration publique embarrassante", severity: 'extreme', emoji: '📢', category: 'social' },
  { id: 149, description: "Dis quelque chose que tu regretteras peut-etre", severity: 'extreme', emoji: '😬', category: 'social' },
  { id: 150, description: "Laisse quelqu'un envoyer un message de ton tel", severity: 'extreme', emoji: '📲', category: 'social' }
]

// ============================================================================
// CONSTANTES - QUESTIONS (300+ questions variees et fun)
// ============================================================================

const QUESTIONS: Question[] = [
  // CULTURE GENERALE (60 questions)
  { id: 1, type: 'culture', question: "Capitale du Japon ?", answers: ["tokyo", "Tokyo"], difficulty: 'facile', points: 10, emoji: '🗾', subcategory: 'Geographie' },
  { id: 2, type: 'culture', question: "Plus grand ocean du monde ?", answers: ["pacifique", "Pacifique", "ocean pacifique"], difficulty: 'facile', points: 10, emoji: '🌊', subcategory: 'Geographie' },
  { id: 3, type: 'culture', question: "Nombre de planetes dans le systeme solaire ?", answers: ["8", "huit"], difficulty: 'facile', points: 10, emoji: '🪐', subcategory: 'Sciences' },
  { id: 4, type: 'culture', question: "Createur de Facebook ?", answers: ["mark zuckerberg", "Mark Zuckerberg", "zuckerberg"], difficulty: 'facile', points: 10, emoji: '📘', subcategory: 'Tech' },
  { id: 5, type: 'culture', question: "Capitale de la France ?", answers: ["paris", "Paris"], difficulty: 'facile', points: 10, emoji: '🗼', subcategory: 'Geographie' },
  { id: 6, type: 'culture', question: "Qui a peint la Joconde ?", answers: ["leonard de vinci", "Leonard de Vinci", "da vinci", "De Vinci"], difficulty: 'moyen', points: 15, emoji: '🎨', subcategory: 'Art' },
  { id: 7, type: 'culture', question: "Plus haut sommet du monde ?", answers: ["everest", "Everest", "mont everest"], difficulty: 'facile', points: 10, emoji: '🏔️', subcategory: 'Geographie' },
  { id: 8, type: 'culture', question: "Symbole chimique de l'or ?", answers: ["au", "Au", "AU"], difficulty: 'moyen', points: 15, emoji: '⚗️', subcategory: 'Sciences' },
  { id: 9, type: 'culture', question: "Annee de la Revolution francaise ?", answers: ["1789"], difficulty: 'moyen', points: 15, emoji: '🇫🇷', subcategory: 'Histoire' },
  { id: 10, type: 'culture', question: "Capitale du Bresil ?", answers: ["brasilia", "Brasilia"], difficulty: 'difficile', points: 20, emoji: '🇧🇷', subcategory: 'Geographie' },
  { id: 11, type: 'culture', question: "Premier homme sur la Lune ?", answers: ["neil armstrong", "Neil Armstrong", "armstrong"], difficulty: 'moyen', points: 15, emoji: '🌙', subcategory: 'Histoire' },
  { id: 12, type: 'culture', question: "Nombre de joueurs dans une equipe de foot ?", answers: ["11", "onze"], difficulty: 'facile', points: 10, emoji: '⚽', subcategory: 'Sport' },
  { id: 13, type: 'culture', question: "Capitale du Canada ?", answers: ["ottawa", "Ottawa"], difficulty: 'moyen', points: 15, emoji: '🍁', subcategory: 'Geographie' },
  { id: 14, type: 'culture', question: "Inventeur de l'ampoule ?", answers: ["edison", "Edison", "thomas edison"], difficulty: 'moyen', points: 15, emoji: '💡', subcategory: 'Histoire' },
  { id: 15, type: 'culture', question: "Plus grand desert chaud du monde ?", answers: ["sahara", "Sahara"], difficulty: 'moyen', points: 15, emoji: '🏜️', subcategory: 'Geographie' },
  { id: 16, type: 'culture', question: "Createur de Microsoft ?", answers: ["bill gates", "Bill Gates", "gates"], difficulty: 'facile', points: 10, emoji: '💻', subcategory: 'Tech' },
  { id: 17, type: 'culture', question: "Capitale de l'Australie ?", answers: ["canberra", "Canberra"], difficulty: 'difficile', points: 20, emoji: '🦘', subcategory: 'Geographie' },
  { id: 18, type: 'culture', question: "Auteur de Harry Potter ?", answers: ["jk rowling", "J.K. Rowling", "rowling"], difficulty: 'facile', points: 10, emoji: '🧙', subcategory: 'Litterature' },
  { id: 19, type: 'culture', question: "Monnaie du Japon ?", answers: ["yen", "Yen"], difficulty: 'moyen', points: 15, emoji: '💴', subcategory: 'Economie' },
  { id: 20, type: 'culture', question: "Plus long fleuve du monde ?", answers: ["nil", "Nil", "amazone", "Amazone"], difficulty: 'moyen', points: 15, emoji: '🌊', subcategory: 'Geographie' },
  { id: 21, type: 'culture', question: "Capitale de l'Allemagne ?", answers: ["berlin", "Berlin"], difficulty: 'facile', points: 10, emoji: '🇩🇪', subcategory: 'Geographie' },
  { id: 22, type: 'culture', question: "Createur de Tesla ?", answers: ["elon musk", "Elon Musk", "musk"], difficulty: 'facile', points: 10, emoji: '🚗', subcategory: 'Tech' },
  { id: 23, type: 'culture', question: "Plus petit pays du monde ?", answers: ["vatican", "Vatican"], difficulty: 'difficile', points: 20, emoji: '🏛️', subcategory: 'Geographie' },
  { id: 24, type: 'culture', question: "Langue la plus parlee au monde ?", answers: ["chinois", "Chinois", "mandarin", "anglais", "Anglais"], difficulty: 'moyen', points: 15, emoji: '🗣️', subcategory: 'Culture' },
  { id: 25, type: 'culture', question: "Capitale de l'Espagne ?", answers: ["madrid", "Madrid"], difficulty: 'facile', points: 10, emoji: '🇪🇸', subcategory: 'Geographie' },
  { id: 26, type: 'culture', question: "Nombre de continents ?", answers: ["7", "sept"], difficulty: 'facile', points: 10, emoji: '🌍', subcategory: 'Geographie' },
  { id: 27, type: 'culture', question: "Capitale de la Russie ?", answers: ["moscou", "Moscou", "Moscow"], difficulty: 'facile', points: 10, emoji: '🇷🇺', subcategory: 'Geographie' },
  { id: 28, type: 'culture', question: "Element chimique symbole Fe ?", answers: ["fer", "Fer"], difficulty: 'moyen', points: 15, emoji: '⚗️', subcategory: 'Sciences' },
  { id: 29, type: 'culture', question: "Capitale de l'Italie ?", answers: ["rome", "Rome"], difficulty: 'facile', points: 10, emoji: '🇮🇹', subcategory: 'Geographie' },
  { id: 30, type: 'culture', question: "Qui a decouvert l'Amerique ?", answers: ["christophe colomb", "Christophe Colomb", "colomb"], difficulty: 'moyen', points: 15, emoji: '🚢', subcategory: 'Histoire' },
  { id: 31, type: 'culture', question: "Capitale du Maroc ?", answers: ["rabat", "Rabat"], difficulty: 'moyen', points: 15, emoji: '🇲🇦', subcategory: 'Geographie' },
  { id: 32, type: 'culture', question: "Capitale du Senegal ?", answers: ["dakar", "Dakar"], difficulty: 'moyen', points: 15, emoji: '🇸🇳', subcategory: 'Geographie' },
  { id: 33, type: 'culture', question: "Capitale du Cameroun ?", answers: ["yaounde", "Yaounde", "yaoundé"], difficulty: 'moyen', points: 15, emoji: '🇨🇲', subcategory: 'Geographie' },
  { id: 34, type: 'culture', question: "Capitale de la Cote d'Ivoire ?", answers: ["yamoussoukro", "Yamoussoukro", "abidjan", "Abidjan"], difficulty: 'difficile', points: 20, emoji: '🇨🇮', subcategory: 'Geographie' },
  { id: 35, type: 'culture', question: "Plus grand lac d'Afrique ?", answers: ["victoria", "Victoria", "lac victoria"], difficulty: 'moyen', points: 15, emoji: '💧', subcategory: 'Geographie' },
  { id: 36, type: 'culture', question: "Capitale du Nigeria ?", answers: ["abuja", "Abuja"], difficulty: 'difficile', points: 20, emoji: '🇳🇬', subcategory: 'Geographie' },
  { id: 37, type: 'culture', question: "Capitale de l'Egypte ?", answers: ["le caire", "Le Caire", "caire", "Cairo"], difficulty: 'moyen', points: 15, emoji: '🇪🇬', subcategory: 'Geographie' },
  { id: 38, type: 'culture', question: "Pays le plus peuple d'Afrique ?", answers: ["nigeria", "Nigeria"], difficulty: 'moyen', points: 15, emoji: '🌍', subcategory: 'Geographie' },
  { id: 39, type: 'culture', question: "Capitale de l'Algerie ?", answers: ["alger", "Alger"], difficulty: 'moyen', points: 15, emoji: '🇩🇿', subcategory: 'Geographie' },
  { id: 40, type: 'culture', question: "Plus grand pays d'Afrique ?", answers: ["algerie", "Algerie", "Algérie"], difficulty: 'moyen', points: 15, emoji: '🌍', subcategory: 'Geographie' },
  
  // RAPIDITE (50 questions faciles et rapides)
  { id: 41, type: 'rapidite', question: "Couleur du ciel par beau temps ?", answers: ["bleu", "Bleu"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '☀️' },
  { id: 42, type: 'rapidite', question: "Contraire de 'chaud' ?", answers: ["froid", "Froid"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '❄️' },
  { id: 43, type: 'rapidite', question: "Animal qui miaule ?", answers: ["chat", "Chat"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🐱' },
  { id: 44, type: 'rapidite', question: "Couleur de l'herbe ?", answers: ["vert", "Vert", "verte"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🌿' },
  { id: 45, type: 'rapidite', question: "Fruit jaune en forme de croissant ?", answers: ["banane", "Banane"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🍌' },
  { id: 46, type: 'rapidite', question: "Nombre de pattes d'une araignee ?", answers: ["8", "huit"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🕷️' },
  { id: 47, type: 'rapidite', question: "Couleur du sang ?", answers: ["rouge", "Rouge"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🩸' },
  { id: 48, type: 'rapidite', question: "Animal roi de la savane ?", answers: ["lion", "Lion"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🦁' },
  { id: 49, type: 'rapidite', question: "Combien de doigts sur une main ?", answers: ["5", "cinq"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '✋' },
  { id: 50, type: 'rapidite', question: "Saison la plus chaude ?", answers: ["ete", "Ete", "été"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '☀️' },
  { id: 51, type: 'rapidite', question: "Animal qui aboie ?", answers: ["chien", "Chien"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🐕' },
  { id: 52, type: 'rapidite', question: "Couleur du soleil ?", answers: ["jaune", "Jaune", "orange"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🌞' },
  { id: 53, type: 'rapidite', question: "Combien de jours dans une semaine ?", answers: ["7", "sept"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '📅' },
  { id: 54, type: 'rapidite', question: "Fruit rouge avec des graines ?", answers: ["fraise", "Fraise"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🍓' },
  { id: 55, type: 'rapidite', question: "Contraire de 'grand' ?", answers: ["petit", "Petit"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '📏' },
  { id: 56, type: 'rapidite', question: "Animal avec une trompe ?", answers: ["elephant", "Elephant", "éléphant"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🐘' },
  { id: 57, type: 'rapidite', question: "Couleur de la neige ?", answers: ["blanc", "Blanc", "blanche"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '❄️' },
  { id: 58, type: 'rapidite', question: "Legume orange ?", answers: ["carotte", "Carotte"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🥕' },
  { id: 59, type: 'rapidite', question: "Nombre de cotes d'un carre ?", answers: ["4", "quatre"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '⬜' },
  { id: 60, type: 'rapidite', question: "Premier mois de l'annee ?", answers: ["janvier", "Janvier"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '📆' },
  { id: 61, type: 'rapidite', question: "Animal noir et blanc qui vit en Chine ?", answers: ["panda", "Panda"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🐼' },
  { id: 62, type: 'rapidite', question: "Combien de roues sur une voiture ?", answers: ["4", "quatre"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🚗' },
  { id: 63, type: 'rapidite', question: "Contraire de 'jour' ?", answers: ["nuit", "Nuit"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🌙' },
  { id: 64, type: 'rapidite', question: "Fruit orange du meme nom ?", answers: ["orange", "Orange"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🍊' },
  { id: 65, type: 'rapidite', question: "Dernier mois de l'annee ?", answers: ["decembre", "Decembre", "décembre"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🎄' },
  { id: 66, type: 'rapidite', question: "Animal avec des rayures ?", answers: ["zebre", "Zebre", "zèbre", "tigre", "Tigre"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🦓' },
  { id: 67, type: 'rapidite', question: "Couleur du charbon ?", answers: ["noir", "Noir"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '⚫' },
  { id: 68, type: 'rapidite', question: "Combien de saisons dans l'annee ?", answers: ["4", "quatre"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🍂' },
  { id: 69, type: 'rapidite', question: "Animal qui pond des oeufs ?", answers: ["poule", "Poule", "oiseau"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🐔' },
  { id: 70, type: 'rapidite', question: "Contraire de 'ouvert' ?", answers: ["ferme", "Ferme", "fermé"], difficulty: 'facile', points: 5, timeLimit: 5, emoji: '🚪' },
  
  // LOGIQUE ET CALCUL (50 questions)
  { id: 71, type: 'logique', question: "2 + 2 x 2 = ?", answers: ["6", "six"], difficulty: 'facile', points: 10, emoji: '🧮' },
  { id: 72, type: 'logique', question: "Suite : 2, 4, 8, 16, ?", answers: ["32", "trente-deux"], difficulty: 'facile', points: 10, emoji: '🔢' },
  { id: 73, type: 'logique', question: "7 x 8 = ?", answers: ["56", "cinquante-six"], difficulty: 'facile', points: 10, emoji: '✖️' },
  { id: 74, type: 'logique', question: "Racine carree de 144 ?", answers: ["12", "douze"], difficulty: 'moyen', points: 15, emoji: '√' },
  { id: 75, type: 'logique', question: "25% de 200 = ?", answers: ["50", "cinquante"], difficulty: 'moyen', points: 15, emoji: '%' },
  { id: 76, type: 'logique', question: "Combien de secondes dans 1 heure ?", answers: ["3600"], difficulty: 'moyen', points: 15, emoji: '⏱️' },
  { id: 77, type: 'logique', question: "Suite : 1, 1, 2, 3, 5, 8, ?", answers: ["13", "treize"], difficulty: 'difficile', points: 20, emoji: '🔢' },
  { id: 78, type: 'logique', question: "9 au carre = ?", answers: ["81", "quatre-vingt-un"], difficulty: 'facile', points: 10, emoji: '²' },
  { id: 79, type: 'logique', question: "Double de 37 ?", answers: ["74", "soixante-quatorze"], difficulty: 'facile', points: 10, emoji: 'x2' },
  { id: 80, type: 'logique', question: "Moitie de 88 ?", answers: ["44", "quarante-quatre"], difficulty: 'facile', points: 10, emoji: '÷2' },
  { id: 81, type: 'logique', question: "15 x 4 = ?", answers: ["60", "soixante"], difficulty: 'facile', points: 10, emoji: '✖️' },
  { id: 82, type: 'logique', question: "100 - 37 = ?", answers: ["63", "soixante-trois"], difficulty: 'facile', points: 10, emoji: '➖' },
  { id: 83, type: 'logique', question: "Combien de minutes dans 2 heures ?", answers: ["120", "cent vingt"], difficulty: 'facile', points: 10, emoji: '⏰' },
  { id: 84, type: 'logique', question: "123 + 456 = ?", answers: ["579"], difficulty: 'moyen', points: 15, emoji: '➕' },
  { id: 85, type: 'logique', question: "Suite : 3, 6, 12, 24, ?", answers: ["48", "quarante-huit"], difficulty: 'moyen', points: 15, emoji: '🔢' },
  { id: 86, type: 'logique', question: "Combien d'heures dans 3 jours ?", answers: ["72", "soixante-douze"], difficulty: 'moyen', points: 15, emoji: '⏰' },
  { id: 87, type: 'logique', question: "13 x 11 = ?", answers: ["143"], difficulty: 'moyen', points: 15, emoji: '✖️' },
  { id: 88, type: 'logique', question: "Combien de zeros dans un million ?", answers: ["6", "six"], difficulty: 'moyen', points: 15, emoji: '0️⃣' },
  { id: 89, type: 'logique', question: "15 au carre = ?", answers: ["225"], difficulty: 'moyen', points: 15, emoji: '²' },
  { id: 90, type: 'logique', question: "75% de 80 = ?", answers: ["60", "soixante"], difficulty: 'moyen', points: 15, emoji: '%' },
  { id: 91, type: 'logique', question: "Suite : 100, 81, 64, 49, ?", answers: ["36", "trente-six"], difficulty: 'difficile', points: 20, emoji: '🔢' },
  { id: 92, type: 'logique', question: "17 x 17 = ?", answers: ["289"], difficulty: 'difficile', points: 20, emoji: '✖️' },
  { id: 93, type: 'logique', question: "Somme des angles d'un triangle ?", answers: ["180", "180 degres"], difficulty: 'moyen', points: 15, emoji: '📐' },
  { id: 94, type: 'logique', question: "2 puissance 10 = ?", answers: ["1024"], difficulty: 'difficile', points: 20, emoji: '^' },
  { id: 95, type: 'logique', question: "1/3 de 99 ?", answers: ["33", "trente-trois"], difficulty: 'facile', points: 10, emoji: '÷' },
  { id: 96, type: 'logique', question: "Nombre premier apres 7 ?", answers: ["11", "onze"], difficulty: 'moyen', points: 15, emoji: '🔢' },
  { id: 97, type: 'logique', question: "144 divise par 12 = ?", answers: ["12", "douze"], difficulty: 'facile', points: 10, emoji: '÷' },
  { id: 98, type: 'logique', question: "30% de 150 = ?", answers: ["45", "quarante-cinq"], difficulty: 'moyen', points: 15, emoji: '%' },
  { id: 99, type: 'logique', question: "Cube de 3 ?", answers: ["27", "vingt-sept"], difficulty: 'moyen', points: 15, emoji: '³' },
  { id: 100, type: 'logique', question: "Suite : 5, 10, 20, 40, ?", answers: ["80", "quatre-vingts"], difficulty: 'facile', points: 10, emoji: '🔢' },
  
  // FUN ET DIVERTISSEMENT (50 questions)
  { id: 101, type: 'fun', question: "Cite une marque de voiture de luxe", answers: ["ferrari", "Ferrari", "lamborghini", "Lamborghini", "porsche", "Porsche", "mercedes", "Mercedes", "bmw", "BMW", "audi", "Audi", "bentley", "Bentley", "rolls royce", "Rolls Royce", "maserati", "Maserati"], difficulty: 'facile', points: 10, emoji: '🚗', isOpenEnded: true },
  { id: 102, type: 'fun', question: "Cite un fruit exotique", answers: ["mangue", "Mangue", "ananas", "Ananas", "papaye", "Papaye", "litchi", "Litchi", "fruit de la passion", "kiwi", "Kiwi", "goyave", "Goyave", "carambole", "Carambole"], difficulty: 'facile', points: 10, emoji: '🥭', isOpenEnded: true },
  { id: 103, type: 'fun', question: "Cite une marque de telephone", answers: ["apple", "Apple", "iphone", "iPhone", "samsung", "Samsung", "huawei", "Huawei", "xiaomi", "Xiaomi", "oppo", "Oppo", "oneplus", "OnePlus", "google", "Google", "sony", "Sony"], difficulty: 'facile', points: 10, emoji: '📱', isOpenEnded: true },
  { id: 104, type: 'fun', question: "Cite un super-heros Marvel", answers: ["spiderman", "Spiderman", "spider-man", "Spider-Man", "iron man", "Iron Man", "thor", "Thor", "hulk", "Hulk", "captain america", "Captain America", "black panther", "Black Panther", "wolverine", "Wolverine"], difficulty: 'facile', points: 10, emoji: '🦸', isOpenEnded: true },
  { id: 105, type: 'fun', question: "Cite un rappeur francais", answers: ["booba", "Booba", "pnl", "PNL", "jul", "Jul", "ninho", "Ninho", "nekfeu", "Nekfeu", "orelsan", "Orelsan", "gims", "Gims", "dadju", "Dadju", "aya nakamura", "Aya Nakamura", "kaaris", "Kaaris"], difficulty: 'facile', points: 10, emoji: '🎤', isOpenEnded: true },
  { id: 106, type: 'fun', question: "Cite une equipe de foot europeenne", answers: ["psg", "PSG", "paris", "Paris", "real madrid", "Real Madrid", "barcelona", "Barcelona", "barça", "manchester", "Manchester", "liverpool", "Liverpool", "bayern", "Bayern", "juventus", "Juventus"], difficulty: 'facile', points: 10, emoji: '⚽', isOpenEnded: true },
  { id: 107, type: 'fun', question: "Cite un reseau social", answers: ["instagram", "Instagram", "facebook", "Facebook", "twitter", "Twitter", "x", "X", "tiktok", "TikTok", "snapchat", "Snapchat", "linkedin", "LinkedIn", "youtube", "YouTube"], difficulty: 'facile', points: 10, emoji: '📲', isOpenEnded: true },
  { id: 108, type: 'fun', question: "Cite un plat africain", answers: ["thieboudienne", "Thieboudienne", "tiep", "Tiep", "mafe", "Mafe", "yassa", "Yassa", "couscous", "Couscous", "ndole", "Ndole", "jollof", "Jollof", "fufu", "Fufu", "poulet dg", "Poulet DG", "alloco", "Alloco"], difficulty: 'moyen', points: 15, emoji: '🍲', isOpenEnded: true },
  { id: 109, type: 'fun', question: "Cite une marque de sport", answers: ["nike", "Nike", "adidas", "Adidas", "puma", "Puma", "reebok", "Reebok", "new balance", "New Balance", "under armour", "Under Armour", "jordan", "Jordan"], difficulty: 'facile', points: 10, emoji: '👟', isOpenEnded: true },
  { id: 110, type: 'fun', question: "Cite un film de Disney", answers: ["roi lion", "Roi Lion", "la reine des neiges", "frozen", "Frozen", "aladdin", "Aladdin", "mulan", "Mulan", "moana", "Moana", "encanto", "Encanto", "coco", "Coco", "toy story", "Toy Story"], difficulty: 'facile', points: 10, emoji: '🎬', isOpenEnded: true },
  { id: 111, type: 'fun', question: "Cite un pays asiatique", answers: ["japon", "Japon", "chine", "Chine", "coree", "Coree", "inde", "Inde", "thailande", "Thailande", "vietnam", "Vietnam", "indonesie", "Indonesie", "philippines", "Philippines"], difficulty: 'facile', points: 10, emoji: '🌏', isOpenEnded: true },
  { id: 112, type: 'fun', question: "Cite une boisson gazeuse", answers: ["coca", "Coca", "coca-cola", "Coca-Cola", "pepsi", "Pepsi", "fanta", "Fanta", "sprite", "Sprite", "orangina", "Orangina", "7up", "7Up"], difficulty: 'facile', points: 10, emoji: '🥤', isOpenEnded: true },
  { id: 113, type: 'fun', question: "Cite un jeu video populaire", answers: ["fifa", "FIFA", "gta", "GTA", "fortnite", "Fortnite", "minecraft", "Minecraft", "call of duty", "Call of Duty", "cod", "COD", "league of legends", "lol", "LOL", "pokemon", "Pokemon"], difficulty: 'facile', points: 10, emoji: '🎮', isOpenEnded: true },
  { id: 114, type: 'fun', question: "Cite un artiste americain", answers: ["drake", "Drake", "kanye", "Kanye", "beyonce", "Beyonce", "rihanna", "Rihanna", "taylor swift", "Taylor Swift", "eminem", "Eminem", "travis scott", "Travis Scott", "kendrick", "Kendrick"], difficulty: 'facile', points: 10, emoji: '🎵', isOpenEnded: true },
  { id: 115, type: 'fun', question: "Cite une marque de fast food", answers: ["mcdonald", "McDonald", "mcdo", "McDo", "burger king", "Burger King", "kfc", "KFC", "subway", "Subway", "dominos", "Dominos", "pizza hut", "Pizza Hut"], difficulty: 'facile', points: 10, emoji: '🍔', isOpenEnded: true },
  { id: 116, type: 'fun', question: "Cite un animal marin", answers: ["dauphin", "Dauphin", "requin", "Requin", "baleine", "Baleine", "tortue", "Tortue", "pieuvre", "Pieuvre", "poisson", "Poisson", "meduse", "Meduse", "crabe", "Crabe"], difficulty: 'facile', points: 10, emoji: '🐬', isOpenEnded: true },
  { id: 117, type: 'fun', question: "Cite une serie Netflix populaire", answers: ["stranger things", "Stranger Things", "squid game", "Squid Game", "money heist", "Money Heist", "la casa de papel", "wednesday", "Wednesday", "bridgerton", "Bridgerton", "ozark", "Ozark"], difficulty: 'moyen', points: 15, emoji: '📺', isOpenEnded: true },
  { id: 118, type: 'fun', question: "Cite une capitale europeenne", answers: ["paris", "Paris", "londres", "Londres", "berlin", "Berlin", "madrid", "Madrid", "rome", "Rome", "amsterdam", "Amsterdam", "bruxelles", "Bruxelles", "lisbonne", "Lisbonne"], difficulty: 'facile', points: 10, emoji: '🏛️', isOpenEnded: true },
  { id: 119, type: 'fun', question: "Cite un dessert", answers: ["tiramisu", "Tiramisu", "gateau", "Gateau", "creme brulee", "glace", "Glace", "mousse", "Mousse", "tarte", "Tarte", "crepe", "Crepe", "brownie", "Brownie"], difficulty: 'facile', points: 10, emoji: '🍰', isOpenEnded: true },
  { id: 120, type: 'fun', question: "Cite un instrument de musique", answers: ["guitare", "Guitare", "piano", "Piano", "batterie", "Batterie", "violon", "Violon", "trompette", "Trompette", "saxophone", "Saxophone", "flute", "Flute"], difficulty: 'facile', points: 10, emoji: '🎸', isOpenEnded: true },
  
  // MUSIQUE (30 questions)
  { id: 121, type: 'musique', question: "Qui chante 'Billie Jean' ?", answers: ["michael jackson", "Michael Jackson", "jackson"], difficulty: 'facile', points: 10, emoji: '🎵' },
  { id: 122, type: 'musique', question: "Groupe de 'Bohemian Rhapsody' ?", answers: ["queen", "Queen"], difficulty: 'facile', points: 10, emoji: '🎸' },
  { id: 123, type: 'musique', question: "Qui chante 'Djadja' ?", answers: ["aya nakamura", "Aya Nakamura", "aya"], difficulty: 'facile', points: 10, emoji: '🎤' },
  { id: 124, type: 'musique', question: "Artiste de 'Hotline Bling' ?", answers: ["drake", "Drake"], difficulty: 'facile', points: 10, emoji: '📱' },
  { id: 125, type: 'musique', question: "Groupe de 'Yellow' ?", answers: ["coldplay", "Coldplay"], difficulty: 'moyen', points: 15, emoji: '🎵' },
  { id: 126, type: 'musique', question: "Qui chante 'Shape of You' ?", answers: ["ed sheeran", "Ed Sheeran", "sheeran"], difficulty: 'facile', points: 10, emoji: '🎤' },
  { id: 127, type: 'musique', question: "Artiste de 'Bad Guy' ?", answers: ["billie eilish", "Billie Eilish", "billie"], difficulty: 'facile', points: 10, emoji: '🎵' },
  { id: 128, type: 'musique', question: "Groupe de 'Smells Like Teen Spirit' ?", answers: ["nirvana", "Nirvana"], difficulty: 'moyen', points: 15, emoji: '🎸' },
  { id: 129, type: 'musique', question: "Qui chante 'Umbrella' ?", answers: ["rihanna", "Rihanna"], difficulty: 'facile', points: 10, emoji: '☂️' },
  { id: 130, type: 'musique', question: "Groupe de 'Creep' ?", answers: ["radiohead", "Radiohead"], difficulty: 'moyen', points: 15, emoji: '🎵' },
  { id: 131, type: 'musique', question: "Qui chante 'Alors on danse' ?", answers: ["stromae", "Stromae"], difficulty: 'facile', points: 10, emoji: '💃' },
  { id: 132, type: 'musique', question: "Artiste de 'In My Feelings' ?", answers: ["drake", "Drake"], difficulty: 'facile', points: 10, emoji: '💕' },
  { id: 133, type: 'musique', question: "Groupe de 'Stairway to Heaven' ?", answers: ["led zeppelin", "Led Zeppelin"], difficulty: 'moyen', points: 15, emoji: '🎸' },
  { id: 134, type: 'musique', question: "Qui chante 'Rolling in the Deep' ?", answers: ["adele", "Adele"], difficulty: 'facile', points: 10, emoji: '🎤' },
  { id: 135, type: 'musique', question: "Artiste de 'Old Town Road' ?", answers: ["lil nas x", "Lil Nas X"], difficulty: 'facile', points: 10, emoji: '🤠' },
  { id: 136, type: 'musique', question: "Groupe de 'Back in Black' ?", answers: ["ac/dc", "AC/DC", "acdc"], difficulty: 'moyen', points: 15, emoji: '🎸' },
  { id: 137, type: 'musique', question: "Qui chante 'Single Ladies' ?", answers: ["beyonce", "Beyonce", "beyoncé"], difficulty: 'facile', points: 10, emoji: '💍' },
  { id: 138, type: 'musique', question: "Artiste de 'Lose Yourself' ?", answers: ["eminem", "Eminem"], difficulty: 'facile', points: 10, emoji: '🎤' },
  { id: 139, type: 'musique', question: "Groupe de 'Viva la Vida' ?", answers: ["coldplay", "Coldplay"], difficulty: 'moyen', points: 15, emoji: '🎵' },
  { id: 140, type: 'musique', question: "Qui chante 'Havana' ?", answers: ["camila cabello", "Camila Cabello", "camila"], difficulty: 'facile', points: 10, emoji: '🌴' },
  
  // CINEMA (30 questions)
  { id: 141, type: 'cinema', question: "Realisateur de Titanic ?", answers: ["james cameron", "James Cameron", "cameron"], difficulty: 'moyen', points: 15, emoji: '🎬' },
  { id: 142, type: 'cinema', question: "Acteur principal de Matrix ?", answers: ["keanu reeves", "Keanu Reeves", "keanu"], difficulty: 'moyen', points: 15, emoji: '🕶️' },
  { id: 143, type: 'cinema', question: "Film ou apparait le Joker et Batman ?", answers: ["dark knight", "Dark Knight", "batman", "Batman"], difficulty: 'facile', points: 10, emoji: '🦇' },
  { id: 144, type: 'cinema', question: "Saga avec 'Un Anneau pour les gouverner tous' ?", answers: ["seigneur des anneaux", "Seigneur des Anneaux", "lord of the rings"], difficulty: 'facile', points: 10, emoji: '💍' },
  { id: 145, type: 'cinema', question: "Film d'animation avec un poisson perdu ?", answers: ["nemo", "Nemo", "le monde de nemo", "finding nemo"], difficulty: 'facile', points: 10, emoji: '🐠' },
  { id: 146, type: 'cinema', question: "Acteur de Iron Man ?", answers: ["robert downey jr", "Robert Downey Jr", "downey"], difficulty: 'moyen', points: 15, emoji: '🦸' },
  { id: 147, type: 'cinema', question: "Film avec 'Je suis ton pere' ?", answers: ["star wars", "Star Wars"], difficulty: 'facile', points: 10, emoji: '⭐' },
  { id: 148, type: 'cinema', question: "Realisateur de Inception ?", answers: ["christopher nolan", "Christopher Nolan", "nolan"], difficulty: 'moyen', points: 15, emoji: '🎬' },
  { id: 149, type: 'cinema', question: "Acteur de Forrest Gump ?", answers: ["tom hanks", "Tom Hanks", "hanks"], difficulty: 'moyen', points: 15, emoji: '🏃' },
  { id: 150, type: 'cinema', question: "Film avec le dinosaure T-Rex ?", answers: ["jurassic park", "Jurassic Park", "jurassic"], difficulty: 'facile', points: 10, emoji: '🦖' },
  { id: 151, type: 'cinema', question: "Acteur de Pirates des Caraibes ?", answers: ["johnny depp", "Johnny Depp", "depp"], difficulty: 'facile', points: 10, emoji: '🏴‍☠️' },
  { id: 152, type: 'cinema', question: "Film d'animation de Pixar avec des jouets ?", answers: ["toy story", "Toy Story"], difficulty: 'facile', points: 10, emoji: '🤠' },
  { id: 153, type: 'cinema', question: "Acteur de Mission Impossible ?", answers: ["tom cruise", "Tom Cruise", "cruise"], difficulty: 'facile', points: 10, emoji: '🕵️' },
  { id: 154, type: 'cinema', question: "Realisateur de Pulp Fiction ?", answers: ["tarantino", "Tarantino", "quentin tarantino"], difficulty: 'moyen', points: 15, emoji: '🎬' },
  { id: 155, type: 'cinema', question: "Film avec le requin tueur ?", answers: ["les dents de la mer", "jaws", "Jaws"], difficulty: 'moyen', points: 15, emoji: '🦈' },
  { id: 156, type: 'cinema', question: "Actrice de Hunger Games ?", answers: ["jennifer lawrence", "Jennifer Lawrence", "lawrence"], difficulty: 'moyen', points: 15, emoji: '🏹' },
  { id: 157, type: 'cinema', question: "Film avec le paquebot qui coule ?", answers: ["titanic", "Titanic"], difficulty: 'facile', points: 10, emoji: '🚢' },
  { id: 158, type: 'cinema', question: "Acteur de Avengers (Captain America) ?", answers: ["chris evans", "Chris Evans", "evans"], difficulty: 'moyen', points: 15, emoji: '🛡️' },
  { id: 159, type: 'cinema', question: "Film ou on dit 'Hakuna Matata' ?", answers: ["roi lion", "Roi Lion", "lion king", "Lion King"], difficulty: 'facile', points: 10, emoji: '🦁' },
  { id: 160, type: 'cinema', question: "Saga avec Wolverine et Magneto ?", answers: ["x-men", "X-Men", "xmen"], difficulty: 'facile', points: 10, emoji: '🦸' },
  
  // SPORT (30 questions)
  { id: 161, type: 'sport', question: "Meilleur buteur de l'histoire en selection ?", answers: ["cristiano ronaldo", "Cristiano Ronaldo", "ronaldo", "cr7"], difficulty: 'moyen', points: 15, emoji: '⚽' },
  { id: 162, type: 'sport', question: "Pays avec le plus de Coupes du Monde ?", answers: ["bresil", "Bresil", "brésil"], difficulty: 'moyen', points: 15, emoji: '🏆' },
  { id: 163, type: 'sport', question: "Sport avec un panier a 3 metres ?", answers: ["basket", "Basket", "basketball", "Basketball"], difficulty: 'facile', points: 10, emoji: '🏀' },
  { id: 164, type: 'sport', question: "Joueur NBA avec le plus de titres ?", answers: ["bill russell", "Bill Russell", "russell"], difficulty: 'expert', points: 25, emoji: '🏀' },
  { id: 165, type: 'sport', question: "Pays qui accueille Roland Garros ?", answers: ["france", "France"], difficulty: 'facile', points: 10, emoji: '🎾' },
  { id: 166, type: 'sport', question: "Sport avec un try qui vaut 5 points ?", answers: ["rugby", "Rugby"], difficulty: 'moyen', points: 15, emoji: '🏉' },
  { id: 167, type: 'sport', question: "Athlete le plus rapide du monde (record) ?", answers: ["usain bolt", "Usain Bolt", "bolt"], difficulty: 'facile', points: 10, emoji: '🏃' },
  { id: 168, type: 'sport', question: "Club de Messi a Paris ?", answers: ["psg", "PSG", "paris saint-germain", "Paris Saint-Germain"], difficulty: 'facile', points: 10, emoji: '⚽' },
  { id: 169, type: 'sport', question: "Sport avec un 'hole in one' ?", answers: ["golf", "Golf"], difficulty: 'facile', points: 10, emoji: '⛳' },
  { id: 170, type: 'sport', question: "Nombre de joueurs au volley ?", answers: ["6", "six"], difficulty: 'moyen', points: 15, emoji: '🏐' },
  { id: 171, type: 'sport', question: "Ville des Lakers en NBA ?", answers: ["los angeles", "Los Angeles", "la", "LA"], difficulty: 'facile', points: 10, emoji: '🏀' },
  { id: 172, type: 'sport', question: "Sport de Serena Williams ?", answers: ["tennis", "Tennis"], difficulty: 'facile', points: 10, emoji: '🎾' },
  { id: 173, type: 'sport', question: "Pays d'origine de Neymar ?", answers: ["bresil", "Bresil", "brésil"], difficulty: 'facile', points: 10, emoji: '🇧🇷' },
  { id: 174, type: 'sport', question: "Course cycliste en France en juillet ?", answers: ["tour de france", "Tour de France"], difficulty: 'facile', points: 10, emoji: '🚴' },
  { id: 175, type: 'sport', question: "Sport de Michael Phelps ?", answers: ["natation", "Natation", "swimming"], difficulty: 'facile', points: 10, emoji: '🏊' },
  { id: 176, type: 'sport', question: "Equipe de LeBron James actuellement ?", answers: ["lakers", "Lakers", "los angeles lakers"], difficulty: 'moyen', points: 15, emoji: '🏀' },
  { id: 177, type: 'sport', question: "Sport de Tiger Woods ?", answers: ["golf", "Golf"], difficulty: 'facile', points: 10, emoji: '⛳' },
  { id: 178, type: 'sport', question: "Nombre de joueurs au handball ?", answers: ["7", "sept"], difficulty: 'moyen', points: 15, emoji: '🤾' },
  { id: 179, type: 'sport', question: "Pays de Mohamed Salah ?", answers: ["egypte", "Egypte"], difficulty: 'moyen', points: 15, emoji: '🇪🇬' },
  { id: 180, type: 'sport', question: "Sport avec des gants de boxe ?", answers: ["boxe", "Boxe", "boxing"], difficulty: 'facile', points: 10, emoji: '🥊' },
  
  // DEVINETTES (40 questions)
  { id: 181, type: 'devinette', question: "Qu'est-ce qui tombe sans faire de bruit ?", answers: ["nuit", "Nuit", "la nuit", "neige", "Neige"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 182, type: 'devinette', question: "Qu'est-ce qui est toujours devant toi mais invisible ?", answers: ["futur", "Futur", "l'avenir", "avenir"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 183, type: 'devinette', question: "Qu'est-ce qu'on peut casser sans toucher ?", answers: ["silence", "Silence", "promesse", "Promesse", "coeur"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 184, type: 'devinette', question: "Plus je seche, plus je suis mouillee. Qui suis-je ?", answers: ["serviette", "Serviette", "une serviette"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 185, type: 'devinette', question: "J'ai des mains mais pas de bras. Qui suis-je ?", answers: ["horloge", "Horloge", "montre", "Montre", "pendule"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 186, type: 'devinette', question: "Je parle sans bouche et j'entends sans oreilles. Qui suis-je ?", answers: ["echo", "Echo", "écho"], difficulty: 'difficile', points: 20, emoji: '🤔' },
  { id: 187, type: 'devinette', question: "Plus on me tire, plus je suis courte. Qui suis-je ?", answers: ["cigarette", "Cigarette"], difficulty: 'difficile', points: 20, emoji: '🤔' },
  { id: 188, type: 'devinette', question: "J'ai un lit mais je ne dors pas. Qui suis-je ?", answers: ["riviere", "Riviere", "rivière", "fleuve", "Fleuve"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 189, type: 'devinette', question: "Je suis pleine de trous mais je retiens l'eau. Qui suis-je ?", answers: ["eponge", "Eponge", "éponge"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 190, type: 'devinette', question: "On me trouve deux fois dans l'annee mais jamais dans le jour. Qui suis-je ?", answers: ["lettre n", "N", "n", "la lettre n"], difficulty: 'difficile', points: 20, emoji: '🤔' },
  { id: 191, type: 'devinette', question: "Je monte et je descends sans jamais bouger. Qui suis-je ?", answers: ["escalier", "Escalier", "temperature", "Température"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 192, type: 'devinette', question: "Plus je suis chaude, plus je suis fraiche. Qui suis-je ?", answers: ["baguette", "Baguette", "pain", "Pain"], difficulty: 'difficile', points: 20, emoji: '🤔' },
  { id: 193, type: 'devinette', question: "J'ai des dents mais je ne mange pas. Qui suis-je ?", answers: ["peigne", "Peigne", "scie", "Scie"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 194, type: 'devinette', question: "Je n'ai pas de pattes mais je cours toujours. Qui suis-je ?", answers: ["eau", "Eau", "riviere", "Rivière", "temps", "Temps"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 195, type: 'devinette', question: "On m'enleve ma peau mais c'est toi qui pleures. Qui suis-je ?", answers: ["oignon", "Oignon"], difficulty: 'facile', points: 10, emoji: '🧅' },
  { id: 196, type: 'devinette', question: "Je suis dans l'eau mais je ne suis jamais mouillee. Qui suis-je ?", answers: ["reflet", "Reflet", "ombre", "Ombre"], difficulty: 'difficile', points: 20, emoji: '🤔' },
  { id: 197, type: 'devinette', question: "J'ai une tete mais pas de cerveau. Qui suis-je ?", answers: ["clou", "Clou", "epingle", "Épingle", "allumette", "Allumette"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 198, type: 'devinette', question: "Plus je suis noire, plus je suis propre. Qui suis-je ?", answers: ["tableau", "Tableau", "tableau noir"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 199, type: 'devinette', question: "J'existe quand il y a de la lumiere mais je meurs quand elle me touche. Qui suis-je ?", answers: ["ombre", "Ombre"], difficulty: 'moyen', points: 15, emoji: '🤔' },
  { id: 200, type: 'devinette', question: "Je vole sans ailes, je pleure sans yeux. Qui suis-je ?", answers: ["nuage", "Nuage"], difficulty: 'moyen', points: 15, emoji: '☁️' },
  
  // VERITE (Questions personnelles - open-ended, pour creer l'ambiance)
  { id: 201, type: 'verite', question: "Quel est ton plus grand reve ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '💭' },
  { id: 202, type: 'verite', question: "Quelle est ta plus grande peur ?", isOpenEnded: true, difficulty: 'moyen', points: 20, emoji: '😨' },
  { id: 203, type: 'verite', question: "Quel est ton plus beau souvenir d'enfance ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '👶' },
  { id: 204, type: 'verite', question: "Qu'est-ce qui te rend le plus heureux ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '😊' },
  { id: 205, type: 'verite', question: "Quel super-pouvoir aimerais-tu avoir ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '🦸' },
  { id: 206, type: 'verite', question: "Si tu pouvais vivre n'importe ou, ou irais-tu ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '🌍' },
  { id: 207, type: 'verite', question: "Quel est ton talent cache ?", isOpenEnded: true, difficulty: 'moyen', points: 20, emoji: '🎭' },
  { id: 208, type: 'verite', question: "Quelle est la chose la plus folle que tu aies faite ?", isOpenEnded: true, difficulty: 'moyen', points: 20, emoji: '🤪' },
  { id: 209, type: 'verite', question: "Quel est ton plaisir coupable ?", isOpenEnded: true, difficulty: 'moyen', points: 20, emoji: '😏' },
  { id: 210, type: 'verite', question: "Quelle habitude bizarre as-tu ?", isOpenEnded: true, difficulty: 'moyen', points: 20, emoji: '🤔' },
  { id: 211, type: 'verite', question: "Si tu gagnais au loto, que ferais-tu en premier ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '💰' },
  { id: 212, type: 'verite', question: "Quel est le pire conseil qu'on t'ait donne ?", isOpenEnded: true, difficulty: 'moyen', points: 20, emoji: '🙄' },
  { id: 213, type: 'verite', question: "Quelle est ta plus grande qualite ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '⭐' },
  { id: 214, type: 'verite', question: "Quel est ton defaut principal ?", isOpenEnded: true, difficulty: 'moyen', points: 20, emoji: '🤷' },
  { id: 215, type: 'verite', question: "Quelle est la chose la plus gentille qu'on t'ait dite ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '💕' },
  { id: 216, type: 'verite', question: "Si tu pouvais rencontrer une celebrite, laquelle ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '🌟' },
  { id: 217, type: 'verite', question: "Quel est ton film prefere de tous les temps ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '🎬' },
  { id: 218, type: 'verite', question: "Quelle chanson te met toujours de bonne humeur ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '🎵' },
  { id: 219, type: 'verite', question: "Quel est ton plat prefere ?", isOpenEnded: true, difficulty: 'facile', points: 15, emoji: '🍽️' },
  { id: 220, type: 'verite', question: "Quelle est la chose que tu regrettes le plus ?", isOpenEnded: true, difficulty: 'difficile', points: 25, emoji: '😔' },
  
  // DILEMME (30 questions Would you rather)
  { id: 221, type: 'dilemme', question: "Preferes-tu etre invisible ou voler ?", answers: ["invisible", "Invisible", "voler", "Voler"], isOpenEnded: true, difficulty: 'facile', points: 10, emoji: '🤔' },
  { id: 222, type: 'dilemme', question: "Preferes-tu ne plus jamais manger de sucre ou de sel ?", answers: ["sucre", "Sucre", "sel", "Sel"], isOpenEnded: true, difficulty: 'facile', points: 10, emoji: '🤔' },
  { id: 223, type: 'dilemme', question: "Preferes-tu connaitre ta date de mort ou sa cause ?", answers: ["date", "Date", "cause", "Cause"], isOpenEnded: true, difficulty: 'difficile', points: 20, emoji: '💀' },
  { id: 224, type: 'dilemme', question: "Preferes-tu etre riche et seul ou pauvre et entoure ?", answers: ["riche", "Riche", "pauvre", "Pauvre", "entoure", "Entouré"], isOpenEnded: true, difficulty: 'moyen', points: 15, emoji: '💰' },
  { id: 225, type: 'dilemme', question: "Preferes-tu perdre la vue ou l'ouie ?", answers: ["vue", "Vue", "ouie", "Ouïe", "ouïe"], isOpenEnded: true, difficulty: 'difficile', points: 20, emoji: '👀' },
  { id: 226, type: 'dilemme', question: "Preferes-tu vivre 100 ans ennuyeux ou 50 ans passionnants ?", answers: ["100", "100 ans", "50", "50 ans"], isOpenEnded: true, difficulty: 'moyen', points: 15, emoji: '⏰' },
  { id: 227, type: 'dilemme', question: "Preferes-tu etre toujours en retard ou toujours trop tot ?", answers: ["retard", "Retard", "tot", "Tôt", "tôt", "avance"], isOpenEnded: true, difficulty: 'facile', points: 10, emoji: '⏱️' },
  { id: 228, type: 'dilemme', question: "Preferes-tu ne jamais dormir ou ne jamais manger ?", answers: ["dormir", "Dormir", "manger", "Manger"], isOpenEnded: true, difficulty: 'moyen', points: 15, emoji: '😴' },
  { id: 229, type: 'dilemme', question: "Preferes-tu avoir trop chaud ou trop froid ?", answers: ["chaud", "Chaud", "froid", "Froid"], isOpenEnded: true, difficulty: 'facile', points: 10, emoji: '🌡️' },
  { id: 230, type: 'dilemme', question: "Preferes-tu lire les pensees ou controler les esprits ?", answers: ["lire", "Lire", "controler", "Contrôler", "contrôler"], isOpenEnded: true, difficulty: 'moyen', points: 15, emoji: '🧠' },
  { id: 231, type: 'dilemme', question: "Preferes-tu etre le plus beau ou le plus intelligent ?", answers: ["beau", "Beau", "belle", "Belle", "intelligent", "Intelligent", "intelligente"], isOpenEnded: true, difficulty: 'facile', points: 10, emoji: '✨' },
  { id: 232, type: 'dilemme', question: "Preferes-tu vivre sans musique ou sans cinema ?", answers: ["musique", "Musique", "cinema", "Cinéma", "cinéma"], isOpenEnded: true, difficulty: 'facile', points: 10, emoji: '🎬' },
  { id: 233, type: 'dilemme', question: "Preferes-tu revivre le passe ou voir le futur ?", answers: ["passe", "Passé", "passé", "futur", "Futur"], isOpenEnded: true, difficulty: 'moyen', points: 15, emoji: '⏳' },
  { id: 234, type: 'dilemme', question: "Preferes-tu etre celebre de ton vivant ou apres ta mort ?", answers: ["vivant", "Vivant", "mort", "Mort", "apres"], isOpenEnded: true, difficulty: 'moyen', points: 15, emoji: '⭐' },
  { id: 235, type: 'dilemme', question: "Preferes-tu vivre 1000 ans dans le passe ou 1000 ans dans le futur ?", answers: ["passe", "Passé", "passé", "futur", "Futur"], isOpenEnded: true, difficulty: 'moyen', points: 15, emoji: '🕰️' },
  
  // BONUS (20 questions difficiles avec plus de points)
  { id: 236, type: 'bonus', question: "BONUS: Formule chimique du glucose ?", answers: ["c6h12o6", "C6H12O6"], difficulty: 'expert', points: 50, emoji: '🧪' },
  { id: 237, type: 'bonus', question: "BONUS: Annee de la chute du mur de Berlin ?", answers: ["1989"], difficulty: 'expert', points: 50, emoji: '🧱' },
  { id: 238, type: 'bonus', question: "BONUS: Nombre de pays dans l'ONU ?", answers: ["193"], difficulty: 'expert', points: 50, emoji: '🌐' },
  { id: 239, type: 'bonus', question: "BONUS: Vitesse de la lumiere en km/s (arrondi) ?", answers: ["300000", "300 000"], difficulty: 'expert', points: 50, emoji: '💡' },
  { id: 240, type: 'bonus', question: "BONUS: Plus grand organe du corps humain ?", answers: ["peau", "Peau"], difficulty: 'expert', points: 50, emoji: '🫀' },
  { id: 241, type: 'bonus', question: "BONUS: Capitale du Kazakhstan ?", answers: ["astana", "Astana", "nur-sultan", "Nur-Sultan"], difficulty: 'expert', points: 50, emoji: '🌍' },
  { id: 242, type: 'bonus', question: "BONUS: Element chimique numero 79 ?", answers: ["or", "Or", "au", "Au", "gold"], difficulty: 'expert', points: 50, emoji: '⚗️' },
  { id: 243, type: 'bonus', question: "BONUS: Premiere femme dans l'espace ?", answers: ["valentina terechkova", "Valentina Terechkova", "terechkova"], difficulty: 'expert', points: 50, emoji: '🚀' },
  { id: 244, type: 'bonus', question: "BONUS: Fleuve qui traverse 10 pays ?", answers: ["danube", "Danube"], difficulty: 'expert', points: 50, emoji: '🌊' },
  { id: 245, type: 'bonus', question: "BONUS: Plus petit os du corps humain ?", answers: ["etrier", "Étrier", "étrier", "stapes"], difficulty: 'expert', points: 50, emoji: '🦴' },
  { id: 246, type: 'bonus', question: "BONUS: Inventeur de la dynamite ?", answers: ["alfred nobel", "Alfred Nobel", "nobel"], difficulty: 'expert', points: 50, emoji: '💥' },
  { id: 247, type: 'bonus', question: "BONUS: Annee de creation de l'ONU ?", answers: ["1945"], difficulty: 'expert', points: 50, emoji: '🌐' },
  { id: 248, type: 'bonus', question: "BONUS: Plus haute cascade du monde ?", answers: ["angel", "Angel", "salto angel", "Salto Angel"], difficulty: 'expert', points: 50, emoji: '💧' },
  { id: 249, type: 'bonus', question: "BONUS: Combien de dents un adulte a-t-il ?", answers: ["32", "trente-deux"], difficulty: 'expert', points: 50, emoji: '🦷' },
  { id: 250, type: 'bonus', question: "BONUS: Premier pays a legaliser le mariage homosexuel ?", answers: ["pays-bas", "Pays-Bas", "hollande", "Hollande"], difficulty: 'expert', points: 50, emoji: '🏳️‍🌈' },
  
  // CONNAISSANCE PERSONNELLE - Questions pour ambiancer (30)
  { id: 251, type: 'connaissance', question: "Qui dans cette salle ferait la meilleure surprise a quelqu'un ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '🎁' },
  { id: 252, type: 'connaissance', question: "Qui ici est le plus susceptible de devenir celebre ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '🌟' },
  { id: 253, type: 'connaissance', question: "Qui est le plus drole du groupe ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '😂' },
  { id: 254, type: 'connaissance', question: "Qui serait le premier a s'endormir en soiree ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '😴' },
  { id: 255, type: 'connaissance', question: "Qui a le plus de chance d'etre en couple bientot ?", isOpenEnded: true, difficulty: 'moyen', points: 25, emoji: '💕' },
  { id: 256, type: 'connaissance', question: "Qui ment le mieux dans ce groupe ?", isOpenEnded: true, difficulty: 'moyen', points: 25, emoji: '🤥' },
  { id: 257, type: 'connaissance', question: "Qui est le plus romantique ici ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '💝' },
  { id: 258, type: 'connaissance', question: "Qui a le meilleur style vestimentaire ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '👗' },
  { id: 259, type: 'connaissance', question: "Qui serait le pire en camping ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '⛺' },
  { id: 260, type: 'connaissance', question: "Qui est le plus genereux du groupe ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '🤝' },
  { id: 261, type: 'connaissance', question: "Qui garde le mieux les secrets ?", isOpenEnded: true, difficulty: 'moyen', points: 25, emoji: '🤫' },
  { id: 262, type: 'connaissance', question: "Qui est le plus aventurier ici ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '🧗' },
  { id: 263, type: 'connaissance', question: "Qui ferait le meilleur cuisinier ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '👨‍🍳' },
  { id: 264, type: 'connaissance', question: "Qui a le plus de chance de faire une betise ce soir ?", isOpenEnded: true, difficulty: 'moyen', points: 25, emoji: '🤦' },
  { id: 265, type: 'connaissance', question: "Qui est le plus intelligent du groupe ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '🧠' },
  { id: 266, type: 'connaissance', question: "Qui serait le pire colocataire ?", isOpenEnded: true, difficulty: 'moyen', points: 25, emoji: '🏠' },
  { id: 267, type: 'connaissance', question: "Qui est le plus creatif ici ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '🎨' },
  { id: 268, type: 'connaissance', question: "Qui parle le plus ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '🗣️' },
  { id: 269, type: 'connaissance', question: "Qui est le plus timide du groupe ?", isOpenEnded: true, difficulty: 'facile', points: 20, emoji: '😊' },
  { id: 270, type: 'connaissance', question: "Qui survivrait le plus longtemps sur une ile deserte ?", isOpenEnded: true, difficulty: 'moyen', points: 25, emoji: '🏝️' },
  
  // DEFI RAPIDE (20 questions express)
  { id: 271, type: 'defi', question: "Nomme 3 pays commencant par 'M' en 10 secondes", isOpenEnded: true, timeLimit: 10, difficulty: 'moyen', points: 25, emoji: '⏰' },
  { id: 272, type: 'defi', question: "Nomme 5 animaux en 10 secondes", isOpenEnded: true, timeLimit: 10, difficulty: 'facile', points: 20, emoji: '🦁' },
  { id: 273, type: 'defi', question: "Nomme 4 couleurs en anglais en 8 secondes", isOpenEnded: true, timeLimit: 8, difficulty: 'facile', points: 20, emoji: '🌈' },
  { id: 274, type: 'defi', question: "Compte de 10 a 0 en 5 secondes", isOpenEnded: true, timeLimit: 5, difficulty: 'facile', points: 15, emoji: '🔢' },
  { id: 275, type: 'defi', question: "Nomme 3 marques de voiture en 8 secondes", isOpenEnded: true, timeLimit: 8, difficulty: 'facile', points: 20, emoji: '🚗' },
  { id: 276, type: 'defi', question: "Nomme 5 fruits en 10 secondes", isOpenEnded: true, timeLimit: 10, difficulty: 'facile', points: 20, emoji: '🍎' },
  { id: 277, type: 'defi', question: "Epele 'anticonstitutionnellement' en 20 secondes", isOpenEnded: true, timeLimit: 20, difficulty: 'difficile', points: 30, emoji: '📝' },
  { id: 278, type: 'defi', question: "Nomme 4 capitales africaines en 15 secondes", isOpenEnded: true, timeLimit: 15, difficulty: 'moyen', points: 25, emoji: '🌍' },
  { id: 279, type: 'defi', question: "Nomme 3 joueurs de football en 8 secondes", isOpenEnded: true, timeLimit: 8, difficulty: 'facile', points: 20, emoji: '⚽' },
  { id: 280, type: 'defi', question: "Dis l'alphabet a l'envers de Z a T en 15 secondes", isOpenEnded: true, timeLimit: 15, difficulty: 'difficile', points: 30, emoji: '🔤' },
  { id: 281, type: 'defi', question: "Nomme 5 pays europeens en 12 secondes", isOpenEnded: true, timeLimit: 12, difficulty: 'moyen', points: 25, emoji: '🇪🇺' },
  { id: 282, type: 'defi', question: "Nomme 3 chanteurs francais en 8 secondes", isOpenEnded: true, timeLimit: 8, difficulty: 'facile', points: 20, emoji: '🎤' },
  { id: 283, type: 'defi', question: "Nomme 4 planetes en 10 secondes", isOpenEnded: true, timeLimit: 10, difficulty: 'facile', points: 20, emoji: '🪐' },
  { id: 284, type: 'defi', question: "Nomme 3 super-heros en 8 secondes", isOpenEnded: true, timeLimit: 8, difficulty: 'facile', points: 20, emoji: '🦸' },
  { id: 285, type: 'defi', question: "Nomme 5 legumes en 12 secondes", isOpenEnded: true, timeLimit: 12, difficulty: 'moyen', points: 25, emoji: '🥕' },
  { id: 286, type: 'defi', question: "Nomme 3 reseaux sociaux en 6 secondes", isOpenEnded: true, timeLimit: 6, difficulty: 'facile', points: 15, emoji: '📱' },
  { id: 287, type: 'defi', question: "Nomme 4 instruments de musique en 10 secondes", isOpenEnded: true, timeLimit: 10, difficulty: 'facile', points: 20, emoji: '🎸' },
  { id: 288, type: 'defi', question: "Nomme 3 desserts en 8 secondes", isOpenEnded: true, timeLimit: 8, difficulty: 'facile', points: 20, emoji: '🍰' },
  { id: 289, type: 'defi', question: "Nomme 5 sports en 12 secondes", isOpenEnded: true, timeLimit: 12, difficulty: 'moyen', points: 25, emoji: '⚽' },
  { id: 290, type: 'defi', question: "Nomme 3 acteurs americains en 10 secondes", isOpenEnded: true, timeLimit: 10, difficulty: 'facile', points: 20, emoji: '🎬' },
]

// ============================================================================
// COULEURS ET EMOJIS DES EQUIPES
// ============================================================================

const TEAM_COLORS = [
  { name: 'Rouge', color: '#EF4444', emoji: '🔴' },
  { name: 'Bleu', color: '#3B82F6', emoji: '🔵' },
  { name: 'Vert', color: '#22C55E', emoji: '🟢' },
  { name: 'Jaune', color: '#EAB308', emoji: '🟡' },
  { name: 'Violet', color: '#8B5CF6', emoji: '🟣' },
  { name: 'Orange', color: '#F97316', emoji: '🟠' },
  { name: 'Rose', color: '#EC4899', emoji: '🩷' },
  { name: 'Cyan', color: '#06B6D4', emoji: '🩵' },
]

const TEAM_NAMES = [
  'Les Genies', 'Les Champions', 'Les Intellos', 'Les Boss',
  'Les Warriors', 'Les Legends', 'Les Masters', 'Les Pros',
  'Fire Squad', 'Dream Team', 'Les Lions', 'Les Aigles',
  'Les Sharks', 'Les Panthers', 'Les Wolves', 'Les Tigers'
]

// ============================================================================
// SETTINGS PAR DEFAUT
// ============================================================================

const DEFAULT_SETTINGS: GameSettings = {
  maxTurns: 20,
  timerDuration: 30,
  enableGages: true,
  enablePowerUps: true,
  enableChat: true,
  difficultyProgression: true,
  allowSkip: false,
  livesPerTeam: 3,
  bonusRoundFrequency: 5,
  gageOnWrongAnswer: true,
  gageOnStreak: 3,
  autoAdvance: true,
  showHints: true,
  musicEnabled: true,
  soundEffectsEnabled: true,
  animationsEnabled: true
}

// ============================================================================
// COMPOSANT PRINCIPAL
// ============================================================================

interface ClashCerveauxGameProps {
  sessionId?: string
}

export function ClashCerveauxGame({ sessionId }: ClashCerveauxGameProps) {
  const { currentUser, setCurrentScreen, users, setCurrentGameCode } = useAppStore()
  const { showNotification } = useNotifications()
  
  // Etats du jeu
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [myTeam, setMyTeam] = useState<Team | null>(null)
  const [answer, setAnswer] = useState('')
  const [timer, setTimer] = useState(0)
  const [showResult, setShowResult] = useState<'correct' | 'wrong' | 'timeout' | 'gage' | null>(null)
  const [resultPoints, setResultPoints] = useState(0)
  const [teamMessage, setTeamMessage] = useState('')
  const [globalMessage, setGlobalMessage] = useState('')
  const [activeChat, setActiveChat] = useState<'team' | 'global'>('global')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [showHint, setShowHint] = useState(false)
  const [animateScore, setAnimateScore] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [countdownActive, setCountdownActive] = useState(false)
  const [showGageModal, setShowGageModal] = useState(false)
  const [selectedGageTarget, setSelectedGageTarget] = useState<string | null>(null)
  const [showPowerUpAnimation, setShowPowerUpAnimation] = useState<PowerUpType | null>(null)
  const [streakAnimation, setStreakAnimation] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [localSettings, setLocalSettings] = useState<GameSettings>(DEFAULT_SETTINGS)
  
  // Refs
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const autoAdvanceRef = useRef<NodeJS.Timeout | null>(null)

  // ============================================================================
  // EFFETS - Ecoute Firebase
  // ============================================================================

  useEffect(() => {
    if (!sessionId || !currentUser) return

    const gameRef = ref(database, `clashGames/${sessionId}`)
    const unsub = onValue(gameRef, (snapshot) => {
      if (snapshot.exists()) {
        const raw = snapshot.val()

        // Normaliser les arrays Firebase
        const normalizeArray = (val: unknown): unknown[] => {
          if (!val) return []
          if (Array.isArray(val)) return val
          if (typeof val === 'object') return Object.values(val as object)
          return []
        }

        const normalizeTeam = (team: Record<string, unknown>): Team => ({
          id: team.id as string,
          name: team.name as string,
          color: team.color as string,
          emoji: team.emoji as string || '🎮',
          players: normalizeArray(team.players) as string[],
          score: (team.score as number) || 0,
          streak: (team.streak as number) || 0,
          maxStreak: (team.maxStreak as number) || 0,
          correctAnswers: (team.correctAnswers as number) || 0,
          wrongAnswers: (team.wrongAnswers as number) || 0,
          gagesReceived: (team.gagesReceived as number) || 0,
          gagesGiven: (team.gagesGiven as number) || 0,
          powerUps: normalizeArray(team.powerUps) as PowerUpType[],
          activePowerUp: team.activePowerUp as PowerUpType | undefined,
          isEliminated: (team.isEliminated as boolean) || false,
          lives: (team.lives as number) ?? 3
        })

        const normalizedTeams = normalizeArray(raw.teams).map((t) => normalizeTeam(t as Record<string, unknown>))

        const gameData: GameState = {
          ...raw,
          teams: normalizedTeams,
          usedQuestions: normalizeArray(raw.usedQuestions) as number[],
          usedGages: normalizeArray(raw.usedGages) as number[],
          teamChatMessages: raw.teamChatMessages || {},
          globalChatMessages: raw.globalChatMessages || {},
          specialEvents: normalizeArray(raw.specialEvents) as string[],
          leaderboardHistory: normalizeArray(raw.leaderboardHistory) as Array<{ turn: number; scores: Record<string, number> }>,
          settings: { ...DEFAULT_SETTINGS, ...raw.settings }
        }

        setGameState(gameData)
        setLocalSettings(gameData.settings)

        // Trouver mon equipe
        const foundTeam = normalizedTeams.find(t => t.players.includes(currentUser.id))
        setMyTeam(foundTeam || null)
      }
    })

    return () => off(gameRef)
  }, [sessionId, currentUser])

  // ============================================================================
  // EFFETS - Timer de la question
  // ============================================================================

  useEffect(() => {
    if (gameState?.status === 'playing' && gameState.currentQuestion && gameState.questionStartTime) {
      const timerDuration = gameState.currentQuestion.timeLimit || gameState.settings.timerDuration

      const updateTimer = () => {
        const elapsed = Math.floor((Date.now() - gameState.questionStartTime!) / 1000)
        const remaining = Math.max(0, timerDuration - elapsed)
        setTimer(remaining)

        // Auto-avance si le temps est ecoulé et c'est mon tour
        if (remaining === 0 && myTeam && gameState.teams[gameState.currentTeamIndex]?.id === myTeam.id) {
          handleTimeOut()
        }
      }

      updateTimer()
      timerRef.current = setInterval(updateTimer, 1000)

      return () => {
        if (timerRef.current) clearInterval(timerRef.current)
      }
    }
  }, [gameState?.questionStartTime, gameState?.currentQuestion, gameState?.status])

  // Scroll automatique du chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [gameState?.globalChatMessages, gameState?.teamChatMessages])

  // ============================================================================
  // FONCTIONS DE JEU
  // ============================================================================

  // Rejoindre une equipe
  const handleJoinTeam = async (teamId: string) => {
    if (!gameState || !currentUser) return

    try {
      const teamIndex = gameState.teams.findIndex(t => t.id === teamId)
      if (teamIndex === -1) return

      // Remove from other teams first
      const updatedTeams = gameState.teams.map(team => ({
        ...team,
        players: (Array.isArray(team.players) ? team.players : Object.values(team.players || {})).filter((p: string) => p !== currentUser.id)
      }))

      // Add to selected team
      updatedTeams[teamIndex].players.push(currentUser.id)

      await update(ref(database, `clashGames/${gameState.id}`), {
        teams: updatedTeams
      })

      if (soundEnabled) notificationSound.playSuccess()
    } catch (err) {
      console.error('Error joining team:', err)
    }
  }

  // Utiliser un power-up
  const handleUsePowerUp = async (powerUp: PowerUpType) => {
    if (!gameState || !myTeam || !currentUser) return

    const teamIndex = gameState.teams.findIndex(t => t.id === myTeam.id)
    if (teamIndex === -1) return

    const updatedTeams = [...gameState.teams]
    
    // Retirer le power-up de l'inventaire
    updatedTeams[teamIndex].powerUps = updatedTeams[teamIndex].powerUps.filter(pu => pu !== powerUp)
    updatedTeams[teamIndex].activePowerUp = powerUp

    // Appliquer l'effet selon le type
    let newTimerDuration = gameState.settings.timerDuration
    
    if (powerUp === 'time') {
      newTimerDuration = (gameState.currentQuestion?.timeLimit || gameState.settings.timerDuration) + 15
    }
    
    if (powerUp === 'hint') {
      setShowHint(true)
    }
    
    if (powerUp === 'skip') {
      // Passer la question
      await skipQuestion()
      return
    }

    if (powerUp === 'revenge') {
      // Ouvrir le modal pour choisir la cible
      setShowGageModal(true)
      return
    }

    await update(ref(database, `clashGames/${gameState.id}`), {
      teams: updatedTeams,
      timerDuration: newTimerDuration
    })

    setShowPowerUpAnimation(powerUp)
    setTimeout(() => setShowPowerUpAnimation(null), 2000)

    if (soundEnabled) notificationSound.playSuccess()
  }

  // Passer une question
  const skipQuestion = async () => {
    if (!gameState || !myTeam) return

    const nextTeamIndex = (gameState.currentTeamIndex + 1) % gameState.teams.length
    const nextTurn = gameState.currentTurn + (nextTeamIndex === 0 ? 1 : 0)

    // Choisir la prochaine question
    const availableQuestions = QUESTIONS.filter(q => 
      !gameState.usedQuestions.includes(q.id) && q.type !== 'bonus'
    )
    const nextQuestion = availableQuestions.length > 0
      ? availableQuestions[Math.floor(Math.random() * availableQuestions.length)]
      : QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)]

    await update(ref(database, `clashGames/${gameState.id}`), {
      currentTurn: nextTurn,
      currentTeamIndex: nextTeamIndex,
      currentQuestion: nextQuestion,
      questionStartTime: Date.now(),
      usedQuestions: [...gameState.usedQuestions, nextQuestion.id],
      timerDuration: nextQuestion.timeLimit || gameState.settings.timerDuration
    })
  }

  // Gerer le timeout
  const handleTimeOut = async () => {
    if (!gameState || !myTeam || isSubmitting) return
    setIsSubmitting(true)

    const teamIndex = gameState.teams.findIndex(t => t.id === myTeam.id)
    if (teamIndex === -1) {
      setIsSubmitting(false)
      return
    }

    const updatedTeams = [...gameState.teams]
    const hasShield = updatedTeams[teamIndex].activePowerUp === 'shield'
    
    // Penalite de timeout (sauf si shield)
    const penalty = hasShield ? 0 : -5
    updatedTeams[teamIndex].score += penalty
    updatedTeams[teamIndex].wrongAnswers += 1
    updatedTeams[teamIndex].streak = 0
    updatedTeams[teamIndex].activePowerUp = undefined

    // Reduire les vies en mode survie
    if (gameState.gameMode === 'survival' && !hasShield) {
      updatedTeams[teamIndex].lives -= 1
      if (updatedTeams[teamIndex].lives <= 0) {
        updatedTeams[teamIndex].isEliminated = true
      }
    }

    setShowResult('timeout')
    setResultPoints(penalty)
    
    if (soundEnabled) notificationSound.playError()

    // Envoyer dans le chat global
    const globalMsg = {
      oderId: currentUser!.id,
      userName: currentUser!.name,
      userAvatar: currentUser!.avatar,
      message: `⏰ ${myTeam.name} - Temps ecoule! (${penalty} pts)`,
      timestamp: Date.now(),
      type: 'system'
    }
    
    await push(ref(database, `clashGames/${gameState.id}/globalChatMessages`), globalMsg)

    // Attendre puis passer a la suite
    setTimeout(async () => {
      await advanceToNextTurn(updatedTeams, false)
      setIsSubmitting(false)
    }, 2500)
  }

  // Soumettre une reponse
  const handleSubmitAnswer = async () => {
    if (!gameState || !myTeam || !currentUser || !answer.trim() || isSubmitting) return
    if (gameState.teams[gameState.currentTeamIndex]?.id !== myTeam.id) return

    setIsSubmitting(true)
    const question = gameState.currentQuestion
    if (!question) {
      setIsSubmitting(false)
      return
    }

    const teamIndex = gameState.teams.findIndex(t => t.id === myTeam.id)
    if (teamIndex === -1) {
      setIsSubmitting(false)
      return
    }

    // Verifier la reponse
    let isCorrect = false
    if (question.isOpenEnded) {
      // Pour les questions ouvertes, c'est toujours correct (vote du groupe)
      isCorrect = true
    } else if (question.answers) {
      isCorrect = question.answers.some(a => 
        a.toLowerCase().trim() === answer.toLowerCase().trim()
      )
    }

    // Calculer les points
    const updatedTeams = [...gameState.teams]
    const hasDouble = updatedTeams[teamIndex].activePowerUp === 'double'
    const hasShield = updatedTeams[teamIndex].activePowerUp === 'shield'
    const hasSteal = updatedTeams[teamIndex].activePowerUp === 'steal'

    let points = 0
    if (isCorrect) {
      points = question.points || 10
      if (hasDouble) points *= 2
      // Bonus de streak
      if (updatedTeams[teamIndex].streak >= 2) {
        points += updatedTeams[teamIndex].streak * 2
      }
    } else {
      points = hasShield ? 0 : -Math.floor((question.points || 10) / 2)
    }

    // Mettre a jour l'equipe
    updatedTeams[teamIndex].score += points
    updatedTeams[teamIndex].streak = isCorrect ? updatedTeams[teamIndex].streak + 1 : 0
    updatedTeams[teamIndex].maxStreak = Math.max(updatedTeams[teamIndex].maxStreak, updatedTeams[teamIndex].streak)
    updatedTeams[teamIndex].correctAnswers += isCorrect ? 1 : 0
    updatedTeams[teamIndex].wrongAnswers += isCorrect ? 0 : 1
    updatedTeams[teamIndex].activePowerUp = undefined

    // Gagner un power-up sur streak
    if (isCorrect && updatedTeams[teamIndex].streak === gameState.settings.gageOnStreak) {
      const randomPowerUp = (['double', 'shield', 'time', 'hint', 'skip'] as PowerUpType[])[Math.floor(Math.random() * 5)]
      if (!updatedTeams[teamIndex].powerUps.includes(randomPowerUp)) {
        updatedTeams[teamIndex].powerUps.push(randomPowerUp)
        setStreakAnimation(true)
        setTimeout(() => setStreakAnimation(false), 2000)
      }
    }

    // Mode survie: reduire les vies
    if (!isCorrect && gameState.gameMode === 'survival' && !hasShield) {
      updatedTeams[teamIndex].lives -= 1
      if (updatedTeams[teamIndex].lives <= 0) {
        updatedTeams[teamIndex].isEliminated = true
      }
    }

    // Envoyer dans le chat
    const globalMsg = {
      oderId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
      message: `${myTeam.emoji} ${myTeam.name}: "${answer}" ${isCorrect ? '✅' : '❌'} (${points > 0 ? '+' : ''}${points} pts)`,
      timestamp: Date.now(),
      type: 'answer'
    }
    
    await push(ref(database, `clashGames/${gameState.id}/globalChatMessages`), globalMsg)

    setShowResult(isCorrect ? 'correct' : 'wrong')
    setResultPoints(points)
    setAnimateScore(myTeam.id)

    if (soundEnabled) {
      isCorrect ? notificationSound.playSuccess() : notificationSound.playError()
    }

    // Attendre puis avancer
    setTimeout(async () => {
      setShowResult(null)
      setResultPoints(0)
      setAnswer('')
      setShowHint(false)
      setAnimateScore(null)

      // Verifier si un gage doit etre donne
      if (!isCorrect && gameState.settings.enableGages && gameState.settings.gageOnWrongAnswer) {
        // 30% de chance d'avoir un gage
        if (Math.random() < 0.3) {
          await assignGage(teamIndex, updatedTeams)
          setIsSubmitting(false)
          return
        }
      }

      await advanceToNextTurn(updatedTeams, isCorrect)
      setIsSubmitting(false)
    }, 2500)
  }

  // Assigner un gage
  const assignGage = async (teamIndex: number, teams: Team[]) => {
    if (!gameState) return

    // Choisir un gage aleatoire
    const availableGages = GAGES.filter(g => !gameState.usedGages.includes(g.id))
    const gage = availableGages.length > 0
      ? availableGages[Math.floor(Math.random() * availableGages.length)]
      : GAGES[Math.floor(Math.random() * GAGES.length)]

    teams[teamIndex].gagesReceived += 1

    await update(ref(database, `clashGames/${gameState.id}`), {
      status: 'gage',
      currentGage: gage,
      gageTargetTeamId: teams[teamIndex].id,
      teams,
      usedGages: [...gameState.usedGages, gage.id]
    })

    // Message dans le chat
    const gageMsg = {
      oderId: 'system',
      userName: 'Systeme',
      userAvatar: '🎭',
      message: `🎯 GAGE pour ${teams[teamIndex].name}: ${gage.description}`,
      timestamp: Date.now(),
      type: 'gage'
    }
    
    await push(ref(database, `clashGames/${gameState.id}/globalChatMessages`), gageMsg)
  }

  // Terminer le gage et continuer
  const handleGageComplete = async () => {
    if (!gameState) return

    await update(ref(database, `clashGames/${gameState.id}`), {
      status: 'playing',
      currentGage: null,
      gageTargetTeamId: null
    })

    // Continuer le jeu
    await advanceToNextTurn(gameState.teams, false)
  }

  // Avancer au tour suivant
  const advanceToNextTurn = async (teams: Team[], wasCorrect: boolean) => {
    if (!gameState) return

    // Filtrer les equipes eliminees
    const activeTeams = teams.filter(t => !t.isEliminated)
    
    // Verifier fin de partie
    if (activeTeams.length <= 1 && gameState.gameMode === 'survival') {
      await endGame(teams)
      return
    }

    let nextTeamIndex = (gameState.currentTeamIndex + 1) % teams.length
    
    // Sauter les equipes eliminees
    while (teams[nextTeamIndex]?.isEliminated) {
      nextTeamIndex = (nextTeamIndex + 1) % teams.length
    }

    const nextTurn = gameState.currentTurn + (nextTeamIndex <= gameState.currentTeamIndex ? 1 : 0)

    // Verifier fin de partie par tours
    if (nextTurn > gameState.settings.maxTurns) {
      await endGame(teams)
      return
    }

    // Determiner le type de round
    let roundType: RoundType = 'normal'
    if (nextTurn % gameState.settings.bonusRoundFrequency === 0) {
      roundType = 'bonus'
    }
    if (nextTurn === gameState.settings.maxTurns) {
      roundType = 'finale'
    }

    // Choisir la prochaine question
    const questionType = roundType === 'bonus' ? 'bonus' : null
    const availableQuestions = QUESTIONS.filter(q => {
      if (gameState.usedQuestions.includes(q.id)) return false
      if (questionType && q.type !== questionType) return false
      if (!questionType && q.type === 'bonus') return false
      return true
    })

    const nextQuestion = availableQuestions.length > 0
      ? availableQuestions[Math.floor(Math.random() * availableQuestions.length)]
      : QUESTIONS.filter(q => q.type !== 'bonus')[Math.floor(Math.random() * QUESTIONS.filter(q => q.type !== 'bonus').length)]

    // Sauvegarder l'historique des scores
    const scoreHistory = {
      turn: nextTurn,
      scores: teams.reduce((acc, t) => ({ ...acc, [t.id]: t.score }), {})
    }

    await update(ref(database, `clashGames/${gameState.id}`), {
      teams,
      currentTurn: nextTurn,
      currentTeamIndex: nextTeamIndex,
      currentQuestion: nextQuestion,
      questionStartTime: Date.now(),
      usedQuestions: [...gameState.usedQuestions, nextQuestion.id],
      timerDuration: nextQuestion.timeLimit || gameState.settings.timerDuration,
      roundType,
      leaderboardHistory: [...gameState.leaderboardHistory, scoreHistory]
    })

    if (soundEnabled) notificationSound.playNotification()
  }

  // Terminer la partie
  const endGame = async (teams: Team[]) => {
    if (!gameState) return

    await update(ref(database, `clashGames/${gameState.id}`), {
      status: 'finished',
      teams,
      currentQuestion: null
    })

    if (soundEnabled) notificationSound.playGameStart()
  }

  // Demarrer la partie
  const handleStartGame = async () => {
    if (!gameState || gameState.hostId !== currentUser?.id) return

    const validTeams = gameState.teams.filter(t => t.players.length > 0)
    if (validTeams.length < 2) {
      alert('Il faut au moins 2 equipes avec des joueurs!')
      return
    }

    // Choisir la premiere question
    const normalQuestions = QUESTIONS.filter(q => q.type !== 'bonus')
    const firstQuestion = normalQuestions[Math.floor(Math.random() * normalQuestions.length)]

    await update(ref(database, `clashGames/${gameState.id}`), {
      status: 'playing',
      currentQuestion: firstQuestion,
      questionStartTime: Date.now(),
      usedQuestions: [firstQuestion.id],
      currentTurn: 1,
      timerDuration: firstQuestion.timeLimit || localSettings.timerDuration,
      settings: localSettings
    })

    await showNotification({
      type: 'game',
      title: 'Clash des Cerveaux',
      message: 'La partie commence!'
    })

    if (soundEnabled) notificationSound.playGameStart()
  }

  // Envoyer un message
  const handleSendMessage = async (isTeam: boolean) => {
    if (!gameState || !currentUser) return
    const message = isTeam ? teamMessage : globalMessage
    if (!message.trim()) return

    const msg = {
      oderId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
      message: message.trim(),
      timestamp: Date.now(),
      type: 'message',
      ...(isTeam && myTeam ? { teamId: myTeam.id } : {})
    }

    if (isTeam && myTeam) {
      await push(ref(database, `clashGames/${gameState.id}/teamChatMessages/${myTeam.id}`), msg)
      setTeamMessage('')
    } else {
      await push(ref(database, `clashGames/${gameState.id}/globalChatMessages`), msg)
      setGlobalMessage('')
    }
  }

  // ============================================================================
  // FONCTIONS UTILITAIRES D'AFFICHAGE
  // ============================================================================

  const getTypeIcon = (type: QuestionCategory) => {
    switch (type) {
      case 'culture': return <Globe className="w-4 h-4" />
      case 'logique': return <Calculator className="w-4 h-4" />
      case 'rapidite': return <Zap className="w-4 h-4" />
      case 'fun': return <PartyPopper className="w-4 h-4" />
      case 'defi': return <Target className="w-4 h-4" />
      case 'verite': return <Heart className="w-4 h-4" />
      case 'dilemme': return <Dice1 className="w-4 h-4" />
      case 'musique': return <Music className="w-4 h-4" />
      case 'sport': return <Dumbbell className="w-4 h-4" />
      case 'cinema': return <Film className="w-4 h-4" />
      case 'devinette': return <Lightbulb className="w-4 h-4" />
      case 'bonus': return <Star className="w-4 h-4" />
      case 'connaissance': return <Users className="w-4 h-4" />
      default: return <Brain className="w-4 h-4" />
    }
  }

  const getDifficultyBadge = (difficulty: QuestionDifficulty) => {
    const styles = {
      facile: 'bg-emerald-500 text-white',
      moyen: 'bg-amber-500 text-white',
      difficile: 'bg-red-500 text-white',
      expert: 'bg-purple-600 text-white',
      extreme: 'bg-gradient-to-r from-red-600 to-purple-600 text-white'
    }
    return styles[difficulty] || 'bg-gray-500 text-white'
  }

  const getGageSeverityBadge = (severity: Gage['severity']) => {
    const styles = {
      leger: 'bg-green-500 text-white',
      moyen: 'bg-amber-500 text-white',
      intense: 'bg-orange-500 text-white',
      extreme: 'bg-red-600 text-white animate-pulse'
    }
    return styles[severity] || 'bg-gray-500 text-white'
  }

  // ============================================================================
  // RENDU - Ecran de chargement
  // ============================================================================

  if (!gameState) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-6 animate-pulse shadow-2xl shadow-purple-500/50">
            <Brain className="w-10 h-10 text-white" />
          </div>
          <p className="text-white font-bold text-xl">Clash des Cerveaux</p>
          <p className="text-purple-300 mt-2">Chargement en cours...</p>
          <div className="mt-4 flex justify-center gap-1">
            {[0, 1, 2].map(i => (
              <div 
                key={i}
                className="w-3 h-3 rounded-full bg-purple-400 animate-bounce"
                style={{ animationDelay: `${i * 0.1}s` }}
              />
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ============================================================================
  // RENDU - Salle d'attente
  // ============================================================================

  if (gameState.status === 'waiting') {
    const isHost = gameState.hostId === currentUser?.id

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-xl border-b border-purple-500/30">
          <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setGameState(null)
                  setCurrentGameCode(null)
                }}
                className="text-purple-400 hover:text-white hover:bg-purple-500/20"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-400" />
                  Clash des Cerveaux
                </h1>
                <p className="text-sm text-purple-400 font-mono">Code: {gameState.code}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="text-purple-400 hover:text-white"
              >
                {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </Button>
              {isHost && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowSettings(!showSettings)}
                  className="text-purple-400 hover:text-white"
                >
                  <Gamepad2 className="w-5 h-5" />
                </Button>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          {/* Settings panel (host only) */}
          {isHost && showSettings && (
            <Card className="bg-slate-800/80 border-purple-500/30">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Gamepad2 className="w-5 h-5 text-purple-400" />
                  Parametres de la partie
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-purple-300 mb-1 block">Nombre de tours</label>
                    <Input
                      type="number"
                      value={localSettings.maxTurns}
                      onChange={(e) => setLocalSettings({...localSettings, maxTurns: parseInt(e.target.value) || 20})}
                      className="bg-slate-700 border-purple-500/30 text-white"
                      min={5}
                      max={50}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-purple-300 mb-1 block">Temps par question</label>
                    <Input
                      type="number"
                      value={localSettings.timerDuration}
                      onChange={(e) => setLocalSettings({...localSettings, timerDuration: parseInt(e.target.value) || 30})}
                      className="bg-slate-700 border-purple-500/30 text-white"
                      min={10}
                      max={120}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localSettings.enableGages}
                      onChange={(e) => setLocalSettings({...localSettings, enableGages: e.target.checked})}
                      className="w-4 h-4 rounded bg-slate-700 border-purple-500"
                    />
                    Activer les gages
                  </label>
                  <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localSettings.enablePowerUps}
                      onChange={(e) => setLocalSettings({...localSettings, enablePowerUps: e.target.checked})}
                      className="w-4 h-4 rounded bg-slate-700 border-purple-500"
                    />
                    Activer les power-ups
                  </label>
                  <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localSettings.showHints}
                      onChange={(e) => setLocalSettings({...localSettings, showHints: e.target.checked})}
                      className="w-4 h-4 rounded bg-slate-700 border-purple-500"
                    />
                    Afficher les indices
                  </label>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Teams grid */}
          <div className="grid grid-cols-2 gap-4">
            {gameState.teams.map((team) => {
              const isMyTeam = myTeam?.id === team.id
              const teamPlayers = Array.isArray(team.players) ? team.players : Object.values(team.players || {})
              const teamUsers = users.filter(u => teamPlayers.includes(u.id))
              
              return (
                <Card 
                  key={team.id}
                  className={cn(
                    "border-2 transition-all cursor-pointer hover:scale-[1.02] bg-slate-800/80",
                    isMyTeam 
                      ? "shadow-lg shadow-purple-500/20" 
                      : "border-slate-600 hover:border-purple-500/50"
                  )}
                  style={{ borderColor: isMyTeam ? team.color : undefined }}
                  onClick={() => handleJoinTeam(team.id)}
                >
                  <CardContent className="p-4">
                    <div 
                      className="w-full h-2 rounded-full mb-3"
                      style={{ backgroundColor: team.color }}
                    />
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <span className="text-2xl">{team.emoji}</span>
                      <h3 className="font-bold text-white">{team.name}</h3>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 min-h-[48px]">
                      {teamUsers.length > 0 ? teamUsers.map(u => (
                        <div 
                          key={u.id}
                          className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-lg border-2 shadow-lg"
                          style={{ borderColor: team.color }}
                          title={u.name}
                        >
                          {u.avatar}
                        </div>
                      )) : (
                        <p className="text-sm text-slate-400">Cliquez pour rejoindre</p>
                      )}
                    </div>
                    {isMyTeam && (
                      <Badge className="w-full justify-center mt-3" style={{ backgroundColor: team.color }}>
                        <Check className="w-3 h-3 mr-1" />
                        Votre equipe
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Game info */}
          <Card className="bg-slate-800/80 border-purple-500/30">
            <CardContent className="py-5">
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-3xl font-bold text-purple-400">{localSettings.maxTurns}</p>
                  <p className="text-xs text-slate-400">Tours</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-purple-400">{localSettings.timerDuration}s</p>
                  <p className="text-xs text-slate-400">Par question</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-purple-400">{QUESTIONS.length}+</p>
                  <p className="text-xs text-slate-400">Questions</p>
                </div>
                <div>
                  <p className="text-3xl font-bold text-purple-400">{GAGES.length}+</p>
                  <p className="text-xs text-slate-400">Gages</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Start button */}
          {isHost ? (
            <Button 
              className="w-full h-16 text-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-xl shadow-purple-500/30"
              onClick={handleStartGame}
              disabled={gameState.teams.filter(t => t.players.length > 0).length < 2}
            >
              <Play className="w-6 h-6 mr-2" />
              Lancer la partie!
            </Button>
          ) : (
            <Card className="bg-amber-500/20 border-amber-500/30">
              <CardContent className="py-4 text-center">
                <div className="flex items-center justify-center gap-2 text-amber-300">
                  <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  En attente du lancement par l&apos;hote...
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    )
  }

  // ============================================================================
  // RENDU - Ecran de gage
  // ============================================================================

  if (gameState.status === 'gage' && gameState.currentGage) {
    const targetTeam = gameState.teams.find(t => t.id === gameState.gageTargetTeamId)
    const isMyGage = myTeam?.id === gameState.gageTargetTeamId
    const gage = gameState.currentGage

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-900 to-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-slate-800/90 border-red-500/50 shadow-2xl shadow-red-500/30">
          <CardHeader className="text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center mx-auto mb-4 animate-bounce">
              <span className="text-4xl">{gage.emoji}</span>
            </div>
            <CardTitle className="text-2xl text-white">GAGE!</CardTitle>
            {targetTeam && (
              <p className="text-lg" style={{ color: targetTeam.color }}>
                {targetTeam.emoji} {targetTeam.name}
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <Badge className={cn("mb-4", getGageSeverityBadge(gage.severity))}>
                {gage.severity.toUpperCase()}
              </Badge>
              <p className="text-xl text-white font-medium">
                {gage.description}
              </p>
            </div>

            {isMyGage && (
              <Button
                className="w-full h-14 text-lg bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                onClick={handleGageComplete}
              >
                <Check className="w-5 h-5 mr-2" />
                J&apos;ai fait le gage!
              </Button>
            )}

            {!isMyGage && (
              <div className="text-center text-slate-400">
                En attente que l&apos;equipe complete le gage...
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ============================================================================
  // RENDU - Partie terminee
  // ============================================================================

  if (gameState.status === 'finished') {
    const sortedTeams = [...gameState.teams].sort((a, b) => b.score - a.score)
    const winner = sortedTeams[0]
    const isWinner = myTeam?.id === winner.id

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-amber-900 to-slate-900">
        <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-xl border-b border-amber-500/30">
          <div className="max-w-lg mx-auto px-4 py-4 text-center">
            <h1 className="text-2xl font-bold text-white flex items-center justify-center gap-2">
              <Trophy className="w-6 h-6 text-amber-400" />
              Partie terminee!
            </h1>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
          {/* Winner card */}
          <Card className={cn(
            "border-2 overflow-hidden shadow-2xl",
            isWinner ? "border-amber-400 shadow-amber-500/50" : "border-slate-600"
          )}>
            <div className={cn(
              "pt-8 pb-10 text-center relative",
              isWinner 
                ? "bg-gradient-to-br from-amber-500 via-yellow-400 to-amber-600" 
                : "bg-gradient-to-br from-slate-600 to-slate-700"
            )}>
              <Crown className="w-20 h-20 mx-auto mb-4 text-white animate-bounce drop-shadow-lg" />
              <div className="text-6xl mb-2">{winner.emoji}</div>
              <h2 className="text-3xl font-bold text-white mb-2">{winner.name}</h2>
              <p className="text-white/90 text-2xl font-bold">{winner.score} points</p>
              {isWinner && (
                <Badge className="mt-4 bg-white/20 text-white text-lg px-4 py-1">
                  <Sparkles className="w-4 h-4 mr-2" />
                  VICTOIRE!
                </Badge>
              )}
            </div>
          </Card>

          {/* Leaderboard */}
          <Card className="bg-slate-800/80 border-slate-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center gap-2">
                <Medal className="w-5 h-5 text-amber-400" />
                Classement final
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {sortedTeams.map((team, index) => (
                <div 
                  key={team.id}
                  className={cn(
                    "flex items-center gap-3 p-4 rounded-xl transition-all",
                    index === 0 ? "bg-amber-500/20 ring-2 ring-amber-500/50" : "bg-slate-700/50",
                    team.id === myTeam?.id && "ring-2 ring-purple-500/50"
                  )}
                >
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg",
                    index === 0 ? "bg-amber-500 text-white" : 
                    index === 1 ? "bg-slate-400 text-white" :
                    index === 2 ? "bg-amber-700 text-white" :
                    "bg-slate-600 text-slate-300"
                  )}>
                    {index + 1}
                  </div>
                  <span className="text-2xl">{team.emoji}</span>
                  <span className="flex-1 font-medium text-white">{team.name}</span>
                  <div className="text-right">
                    <span className="font-bold text-2xl text-white">{team.score}</span>
                    <span className="text-sm text-slate-400 ml-1">pts</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Stats */}
          <Card className="bg-slate-800/80 border-slate-600">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-purple-400" />
                Statistiques
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {sortedTeams.map(team => (
                  <div key={team.id} className="bg-slate-700/50 p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <span>{team.emoji}</span>
                      <span className="text-sm text-white font-medium truncate">{team.name}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="text-green-400">
                        <Check className="w-3 h-3 inline mr-1" />
                        {team.correctAnswers}
                      </div>
                      <div className="text-red-400">
                        <X className="w-3 h-3 inline mr-1" />
                        {team.wrongAnswers}
                      </div>
                      <div className="text-amber-400">
                        <Flame className="w-3 h-3 inline mr-1" />
                        {team.maxStreak}
                      </div>
                      <div className="text-purple-400">
                        <Gift className="w-3 h-3 inline mr-1" />
                        {team.gagesReceived}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Button 
            className="w-full h-14 text-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            onClick={() => {
              setGameState(null)
              setCurrentGameCode(null)
              setCurrentScreen('games')
            }}
          >
            Retour aux jeux
          </Button>
        </main>
      </div>
    )
  }

  // ============================================================================
  // RENDU - Partie en cours
  // ============================================================================

  const currentTeam = gameState.teams[gameState.currentTeamIndex] || gameState.teams[0]
  if (!currentTeam) return null
  
  const isMyTurn = myTeam?.id === currentTeam.id
  const question = gameState.currentQuestion
  const globalMessages = Object.values(gameState.globalChatMessages || {}).sort((a: any, b: any) => a.timestamp - b.timestamp) as ChatMessage[]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-xl border-b border-purple-500/30">
        <div className="max-w-lg mx-auto px-4 py-3">
          {/* Turn info */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-400" />
              <span className="font-bold text-white">Tour {gameState.currentTurn}/{gameState.settings.maxTurns}</span>
              {gameState.roundType === 'bonus' && (
                <Badge className="bg-amber-500 text-white animate-pulse">
                  <Star className="w-3 h-3 mr-1" />
                  BONUS
                </Badge>
              )}
              {gameState.roundType === 'finale' && (
                <Badge className="bg-red-500 text-white animate-pulse">
                  <Flame className="w-3 h-3 mr-1" />
                  FINALE
                </Badge>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-purple-400"
              onClick={() => setSoundEnabled(!soundEnabled)}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </Button>
          </div>
          
          {/* Scores */}
          <div className="flex gap-2">
            {gameState.teams.map(team => (
              <div 
                key={team.id}
                className={cn(
                  "flex-1 p-2 rounded-lg text-center transition-all border-2",
                  team.id === currentTeam.id 
                    ? "scale-105 shadow-lg" 
                    : "opacity-70",
                  team.isEliminated && "opacity-30 line-through",
                  animateScore === team.id && "animate-pulse"
                )}
                style={{ 
                  backgroundColor: `${team.color}20`,
                  borderColor: team.id === currentTeam.id ? team.color : 'transparent'
                }}
              >
                <p className="font-medium text-white text-sm flex items-center justify-center gap-1">
                  <span>{team.emoji}</span>
                  {team.streak >= 2 && (
                    <span className="text-orange-400 flex items-center text-xs">
                      <Flame className="w-3 h-3" />
                      {team.streak}
                    </span>
                  )}
                </p>
                <p className="text-2xl font-bold text-white">{team.score}</p>
                {gameState.gameMode === 'survival' && (
                  <div className="flex justify-center gap-1 mt-1">
                    {Array.from({ length: team.lives }).map((_, i) => (
                      <Heart key={i} className="w-3 h-3 text-red-500 fill-red-500" />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Question area */}
      <div className="flex-1 overflow-hidden flex flex-col max-w-lg mx-auto w-full">
        <div className="p-4 space-y-4">
          {/* Timer */}
          <div className="flex items-center gap-3">
            <Timer className={cn(
              "w-5 h-5 transition-colors",
              timer <= 10 ? "text-red-500 animate-pulse" : 
              timer <= 20 ? "text-amber-400" : 
              "text-purple-400"
            )} />
            <Progress 
              value={(timer / (question?.timeLimit || gameState.settings.timerDuration)) * 100} 
              className={cn(
                "flex-1 h-4 bg-slate-700",
                timer <= 10 ? "[&>div]:bg-gradient-to-r [&>div]:from-red-600 [&>div]:to-red-400" : 
                timer <= 20 ? "[&>div]:bg-gradient-to-r [&>div]:from-amber-600 [&>div]:to-amber-400" :
                "[&>div]:bg-gradient-to-r [&>div]:from-purple-600 [&>div]:to-pink-500"
              )}
            />
            <span className={cn(
              "font-mono font-bold text-xl min-w-[60px] text-right",
              timer <= 10 ? "text-red-500" : 
              timer <= 20 ? "text-amber-400" : 
              "text-white"
            )}>
              {timer}s
            </span>
          </div>

          {/* Question card */}
          {question && (
            <Card className={cn(
              "border-2 transition-all bg-slate-800/90",
              isMyTurn 
                ? "border-purple-500 shadow-xl shadow-purple-500/30" 
                : "border-slate-600",
              gameState.roundType === 'bonus' && "border-amber-500 shadow-xl shadow-amber-500/30"
            )}>
              <CardContent className="p-5">
                {/* Question header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Badge className={cn(
                      "gap-1",
                      gameState.roundType === 'bonus' 
                        ? "bg-amber-500" 
                        : "bg-purple-600"
                    )}>
                      {getTypeIcon(question.type)}
                      {question.type.charAt(0).toUpperCase() + question.type.slice(1)}
                    </Badge>
                    {question.subcategory && (
                      <Badge variant="outline" className="text-xs border-slate-500 text-slate-300">
                        {question.subcategory}
                      </Badge>
                    )}
                  </div>
                  <Badge className={getDifficultyBadge(question.difficulty)}>
                    {question.difficulty} (+{question.points})
                  </Badge>
                </div>
                
                {/* Question text */}
                <div className="text-center py-4">
                  {question.emoji && (
                    <span className="text-4xl block mb-3">{question.emoji}</span>
                  )}
                  <p className="text-xl font-medium text-white">
                    {question.question}
                  </p>
                </div>

                {/* Hint */}
                {showHint && question.answers && question.answers[0] && (
                  <div className="text-center mb-4 p-3 bg-amber-500/20 rounded-lg border border-amber-500/30">
                    <p className="text-sm text-amber-300">
                      <Lightbulb className="w-4 h-4 inline mr-2" />
                      Indice: Commence par &quot;<span className="font-bold">{question.answers[0].charAt(0).toUpperCase()}</span>&quot;
                      {question.answers[0].length > 3 && ` (${question.answers[0].length} lettres)`}
                    </p>
                  </div>
                )}

                {/* Answer input (if my turn) */}
                {isMyTurn ? (
                  <>
                    {/* Power-ups */}
                    {myTeam && gameState.settings.enablePowerUps && myTeam.powerUps.length > 0 && !myTeam.activePowerUp && (
                      <div className="flex flex-wrap justify-center gap-2 mb-4">
                        {myTeam.powerUps.map((pu) => (
                          <Button
                            key={pu}
                            variant="outline"
                            size="sm"
                            className={cn(
                              "gap-1 border-2 hover:scale-105 transition-transform",
                              POWER_UPS[pu].color,
                              "border-transparent text-white hover:bg-opacity-80"
                            )}
                            onClick={() => handleUsePowerUp(pu)}
                          >
                            {POWER_UPS[pu].icon}
                            {POWER_UPS[pu].name}
                          </Button>
                        ))}
                      </div>
                    )}

                    {/* Active power-up */}
                    {myTeam?.activePowerUp && (
                      <div className="flex justify-center mb-4">
                        <Badge className={cn("animate-pulse text-white", POWER_UPS[myTeam.activePowerUp].color)}>
                          {POWER_UPS[myTeam.activePowerUp].icon}
                          <span className="ml-1">{POWER_UPS[myTeam.activePowerUp].name} actif!</span>
                        </Badge>
                      </div>
                    )}

                    {/* Answer form */}
                    <div className="flex gap-2">
                      <Input
                        placeholder={question.isOpenEnded ? "Votre reponse (validee par le groupe)..." : "Votre reponse..."}
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !isSubmitting && handleSubmitAnswer()}
                        disabled={!!showResult || isSubmitting}
                        className="flex-1 bg-slate-700 border-purple-500/30 text-white placeholder:text-slate-400 h-12 text-lg"
                        autoFocus
                      />
                      <Button
                        onClick={handleSubmitAnswer}
                        disabled={!answer.trim() || !!showResult || isSubmitting}
                        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 h-12 px-6"
                      >
                        <Send className="w-5 h-5" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-slate-300">
                      C&apos;est au tour de{' '}
                      <strong style={{ color: currentTeam.color }}>
                        {currentTeam.emoji} {currentTeam.name}
                      </strong>
                    </p>
                  </div>
                )}

                {/* Result feedback */}
                {showResult && (
                  <div className={cn(
                    "mt-4 p-5 rounded-xl text-center animate-in zoom-in duration-300",
                    showResult === 'correct' ? "bg-green-500/20 border border-green-500/50" : 
                    showResult === 'timeout' ? "bg-amber-500/20 border border-amber-500/50" :
                    "bg-red-500/20 border border-red-500/50"
                  )}>
                    {showResult === 'correct' && (
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-green-500 flex items-center justify-center animate-bounce">
                          <Check className="w-8 h-8 text-white" />
                        </div>
                        <span className="font-bold text-xl text-green-400">Bonne reponse!</span>
                        <span className="text-3xl font-bold text-white">+{resultPoints} points</span>
                      </div>
                    )}
                    {showResult === 'wrong' && (
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center">
                          <X className="w-8 h-8 text-white" />
                        </div>
                        <span className="font-bold text-xl text-red-400">Mauvaise reponse!</span>
                        <span className="text-3xl font-bold text-white">{resultPoints} points</span>
                        {question.answers && (
                          <span className="text-sm text-slate-300">Reponse: {question.answers[0]}</span>
                        )}
                      </div>
                    )}
                    {showResult === 'timeout' && (
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 rounded-full bg-amber-500 flex items-center justify-center">
                          <Clock className="w-8 h-8 text-white" />
                        </div>
                        <span className="font-bold text-xl text-amber-400">Temps ecoule!</span>
                        <span className="text-3xl font-bold text-white">{resultPoints} points</span>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Chat */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex border-b border-purple-500/30 px-4">
            <button
              className={cn(
                "flex-1 py-3 text-sm font-medium border-b-2 transition-colors",
                activeChat === 'global' 
                  ? "border-purple-500 text-purple-400" 
                  : "border-transparent text-slate-400 hover:text-white"
              )}
              onClick={() => setActiveChat('global')}
            >
              <MessageCircle className="w-4 h-4 inline mr-2" />
              Chat global
            </button>
            {myTeam && (
              <button
                className={cn(
                  "flex-1 py-3 text-sm font-medium border-b-2 transition-colors",
                  activeChat === 'team' 
                    ? "border-purple-500 text-purple-400" 
                    : "border-transparent text-slate-400 hover:text-white"
                )}
                onClick={() => setActiveChat('team')}
              >
                <Lock className="w-4 h-4 inline mr-2" />
                Equipe
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {globalMessages.length === 0 ? (
              <div className="text-center text-slate-500 py-8">
                <MessageCircle className="w-10 h-10 mx-auto mb-3 opacity-50" />
                <p>Pas encore de messages</p>
              </div>
            ) : (
              globalMessages.map((msg, i) => (
                <div 
                  key={i}
                  className={cn(
                    "flex gap-2",
                    msg.oderId === currentUser?.id ? "flex-row-reverse" : "",
                    msg.type === 'system' && "justify-center"
                  )}
                >
                  {msg.type === 'system' ? (
                    <div className="px-3 py-1 bg-slate-700/50 rounded-full text-sm text-slate-300">
                      {msg.message}
                    </div>
                  ) : (
                    <>
                      <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-sm flex-shrink-0">
                        {msg.userAvatar}
                      </div>
                      <div className={cn(
                        "max-w-[75%] px-4 py-2 rounded-2xl text-sm",
                        msg.oderId === currentUser?.id
                          ? "bg-purple-600 text-white rounded-br-md"
                          : "bg-slate-700 text-white rounded-bl-md"
                      )}>
                        <p className="text-xs opacity-70 mb-1">{msg.userName}</p>
                        <p>{msg.message}</p>
                      </div>
                    </>
                  )}
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input */}
          <div className="p-4 border-t border-purple-500/30 bg-slate-900/50">
            <div className="flex gap-2">
              <Input
                placeholder="Message..."
                value={globalMessage}
                onChange={(e) => setGlobalMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(false)}
                className="flex-1 bg-slate-700 border-purple-500/30 text-white placeholder:text-slate-400"
              />
              <Button
                onClick={() => handleSendMessage(false)}
                disabled={!globalMessage.trim()}
                className="bg-purple-600 hover:bg-purple-700"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Power-up animation */}
      {showPowerUpAnimation && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          <div className={cn(
            "p-6 rounded-2xl animate-in zoom-in-50 duration-500 shadow-2xl",
            POWER_UPS[showPowerUpAnimation].color
          )}>
            <div className="flex items-center gap-3 text-white">
              {POWER_UPS[showPowerUpAnimation].icon}
              <span className="text-2xl font-bold">{POWER_UPS[showPowerUpAnimation].name} active!</span>
            </div>
          </div>
        </div>
      )}

      {/* Streak animation */}
      {streakAnimation && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-50">
          <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 animate-in zoom-in-50 duration-500 shadow-2xl shadow-orange-500/50">
            <div className="flex items-center gap-3 text-white">
              <Flame className="w-8 h-8 animate-bounce" />
              <span className="text-2xl font-bold">Power-up gagne!</span>
              <Gift className="w-8 h-8 animate-pulse" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
