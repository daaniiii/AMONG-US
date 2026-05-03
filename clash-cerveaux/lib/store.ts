import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: string
  username: string
  password: string
  name: string
  avatar: string
  gender: 'male' | 'female' | 'other'
  isAdmin: boolean
  isOnline: boolean
  lastSeen: number
  createdAt: number
}

export interface Vote {
  oderId: string
  odename: string
  vote: 'yes' | 'no' | null
  timestamp: number
}

export interface Game {
  id: string
  name: string
  description: string
  icon: string
  codeUrl: string
  createdAt: number
  isActive: boolean
}

export interface Salon {
  id: string
  name: string
  gameId: string
  hostId: string
  players: string[]
  status: 'waiting' | 'playing' | 'finished'
  createdAt: number
  maxPlayers: number
}

export interface ChatMessage {
  id: string
  oderId: string
  userName: string
  userAvatar: string
  message: string
  timestamp: number
}

interface AppState {
  // Current user
  currentUser: User | null
  setCurrentUser: (user: User | null) => void
  
  // Screen navigation
  currentScreen: 'splash' | 'login' | 'register' | 'admin-login' | 'home' | 'profile' | 'games' | 'salon' | 'chat' | 'tribunal' | 'admin-users' | 'admin-panel' | 'clash-cerveaux' | 'polls'
  setCurrentScreen: (screen: AppState['currentScreen']) => void
  
  // Game room code
  currentGameCode: string | null
  setCurrentGameCode: (code: string | null) => void
  
  // Users
  users: User[]
  setUsers: (users: User[]) => void
  
  // Votes for today
  todayVotes: Vote[]
  setTodayVotes: (votes: Vote[]) => void
  
  // Games library
  games: Game[]
  setGames: (games: Game[]) => void
  
  // Active salon
  activeSalon: Salon | null
  setActiveSalon: (salon: Salon | null) => void
  
  // Chat messages
  chatMessages: ChatMessage[]
  setChatMessages: (messages: ChatMessage[]) => void
  
  // Game voting (which game to play)
  gameVotes: Record<string, string[]>
  setGameVotes: (votes: Record<string, string[]>) => void
  
  // UI state
  isVotingOpen: boolean
  setIsVotingOpen: (open: boolean) => void
  
  selectedGameId: string | null
  setSelectedGameId: (id: string | null) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      currentUser: null,
      setCurrentUser: (user) => set({ currentUser: user }),
      
      currentScreen: 'splash',
      setCurrentScreen: (screen) => set({ currentScreen: screen }),
      
      users: [],
      setUsers: (users) => set({ users }),
      
      todayVotes: [],
      setTodayVotes: (votes) => set({ todayVotes: votes }),
      
      games: [],
      setGames: (games) => set({ games }),
      
      activeSalon: null,
      setActiveSalon: (salon) => set({ activeSalon: salon }),
      
      chatMessages: [],
      setChatMessages: (messages) => set({ chatMessages: messages }),
      
      gameVotes: {},
      setGameVotes: (votes) => set({ gameVotes: votes }),
      
      isVotingOpen: true,
      setIsVotingOpen: (open) => set({ isVotingOpen: open }),
      
      selectedGameId: null,
      setSelectedGameId: (id) => set({ selectedGameId: id }),
      
      currentGameCode: null,
      setCurrentGameCode: (code) => set({ currentGameCode: code }),
    }),
    {
      name: 'among-us-storage',
      partialize: (state) => ({
        currentUser: state.currentUser,
      }),
    }
  )
)

// Admin credentials (in real app, this would be server-side)
export const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'among2024'
}

// Avatar options - More human-like with gender categories
export const MALE_AVATARS = [
  '/avatars/male-1.svg',
  '/avatars/male-2.svg',
  '/avatars/male-3.svg',
  '/avatars/male-4.svg',
  '/avatars/male-5.svg',
  '/avatars/male-6.svg',
  '/avatars/male-7.svg',
  '/avatars/male-8.svg',
]

export const FEMALE_AVATARS = [
  '/avatars/female-1.svg',
  '/avatars/female-2.svg',
  '/avatars/female-3.svg',
  '/avatars/female-4.svg',
  '/avatars/female-5.svg',
  '/avatars/female-6.svg',
  '/avatars/female-7.svg',
  '/avatars/female-8.svg',
]

export const ALL_AVATARS = [...MALE_AVATARS, ...FEMALE_AVATARS]

// Legacy emoji avatars as fallback
export const EMOJI_AVATARS = [
  '👨', '👩', '👨‍🦱', '👩‍🦱', '👨‍🦰', '👩‍🦰', '👱‍♂️', '👱‍♀️',
  '👨‍🦳', '👩‍🦳', '🧔', '🧔‍♀️', '👲', '🧕', '👳‍♂️', '👳‍♀️',
  '🤴', '👸', '🦸‍♂️', '🦸‍♀️', '🦹‍♂️', '🦹‍♀️', '🧙‍♂️', '🧙‍♀️',
  '🧛‍♂️', '🧛‍♀️', '🧟‍♂️', '🧟‍♀️', '🧞‍♂️', '🧞‍♀️', '🧜‍♂️', '🧜‍♀️',
]

export const GAME_ICONS = [
  '⚖️', '🎮', '🎲', '🃏', '🎯', '🎪', '🎭', '🎨',
  '🔮', '🎰', '🎱', '🎳', '🎴', '🀄', '🎩', '🏆',
]

// Tribunal Game Questions
export const TRIBUNAL_QUESTIONS = {
  attractions: [
    "Qui t'a intrigué dès le début dans ce groupe ?",
    "Qui t'a fait la meilleure première impression ?",
    "Qui t'a attiré sans raison ?",
    "Qui aimerais-tu mieux connaître ?",
    "Qui a une voix qui t'attire ?",
    "Qui semble le plus mystérieux ?",
    "Qui te donne envie de lui parler en privé ?",
    "Qui est le plus charismatique selon toi ?",
    "Qui t'intimide un peu ?",
    "Qui semble cacher quelque chose ?",
    "Qui te ressemble le plus ?",
    "Qui te met à l'aise ?",
    "Qui t'a surpris positivement ?",
    "Qui t'a déjà fait rire sincèrement ?",
    "Qui te semble le plus sincère ?",
    "Qui te paraît le plus séduisant mentalement ?",
    "Qui t'écoute vraiment ?",
    "Qui a une énergie qui t'attire ?",
    "Qui te rend curieux(se) ?",
    "Qui pourrais-tu défendre sans raison ?",
  ],
  flirt: [
    "Avec qui pourrais-tu flirter ici ?",
    "Qui pourrait te faire craquer avec le temps ?",
    "Qui te plaît le plus actuellement ?",
    "Qui te donne envie de faire plus connaissance ?",
    "Qui a le plus de charme selon toi ?",
    "Qui pourrait te séduire facilement ?",
    "Qui te trouble un peu ?",
    "Qui pourrais-tu complimenter sincèrement ?",
    "Qui attire le plus ton attention ?",
    "Qui te donne envie de rester plus longtemps dans l'appel ?",
    "Qui te fait sourire sans effort ?",
    "Qui pourrait être ton \"type\" ici ?",
    "Qui te plaît mais tu ne veux pas l'avouer ?",
    "Qui est dangereux pour ton cœur ?",
    "Qui te donne envie d'être plus proche ?",
    "Qui pourrait t'influencer émotionnellement ?",
    "Qui te fait réfléchir différemment ?",
    "Qui pourrait te faire changer d'avis sur quelqu'un ?",
    "Qui a un charme discret ?",
    "Qui pourrait créer un vrai lien avec toi ?",
  ],
  difficult: [
    "Choisis une personne avec qui discuter toute la nuit",
    "Élimine une personne avec qui tu ne tenterais rien",
    "Choisis quelqu'un à qui envoyer un message après l'appel",
    "Qui laisserais-tu tomber si tu devais choisir ?",
    "Qui garderais-tu proche ?",
    "Qui mérite ton attention ?",
    "Qui ignorerais-tu volontairement ?",
    "Qui choisirais-tu pour un duo ?",
    "Qui serait ton allié ?",
    "Qui pourrais-tu décevoir ?",
    "Qui pourrais-tu protéger ?",
    "Qui pourrais-tu perdre sans regret ?",
    "Qui mérite une seconde chance ?",
    "Qui te mettrait en difficulté émotionnelle ?",
    "Qui te ferait hésiter ?",
    "Qui choisirais-tu pour une discussion intime ?",
    "Qui pourrait te rendre jaloux(se) ?",
    "Qui pourrait te blesser ?",
    "Qui pourrait te marquer ?",
  ],
  truths: [
    "Qui t'a déjà déçu dans ce groupe ?",
    "Qui t'agace un peu ?",
    "Qui joue un rôle selon toi ?",
    "Qui n'est pas sincère ?",
    "Qui cherche trop l'attention ?",
    "Qui t'a ignoré ?",
    "Qui te met mal à l'aise ?",
    "Qui te paraît faux ?",
    "Qui pourrait mentir ?",
    "Qui exagère ?",
    "Qui te juge ?",
    "Qui ne te comprend pas ?",
    "Qui te fatigue parfois ?",
    "Qui est ambigu ?",
    "Qui pourrait te trahir ?",
    "Qui cache ses intentions ?",
    "Qui est difficile à cerner ?",
    "Qui n'assume pas ?",
    "Qui te donne des doutes ?",
    "Qui te perturbe émotionnellement ?",
  ],
  temptation: [
    "Qui pourrait te faire tomber amoureux(se) ?",
    "Qui pourrait te faire changer tes plans ?",
    "Qui pourrait te séduire sérieusement ?",
    "Qui serait un danger sentimental pour toi ?",
    "Qui pourrait te faire souffrir ?",
    "Qui pourrait te rendre heureux(se) ?",
    "Qui pourrait créer quelque chose de réel avec toi ?",
    "Qui pourrait t'obséder ?",
    "Qui pourrais-tu aimer secrètement ?",
    "Qui pourrais-tu regretter de ne pas choisir ?",
    "Qui pourrait te faire douter de quelqu'un d'autre ?",
    "Qui pourrait devenir important pour toi ?",
    "Qui te touche émotionnellement ?",
    "Qui pourrait te faire ouvrir ton cœur ?",
    "Qui te fait réfléchir autrement ?",
    "Qui pourrait changer ta vision du groupe ?",
    "Qui te ferait prendre un risque ?",
    "Qui te donne envie d'essayer quelque chose ?",
    "Qui pourrait devenir spécial ?",
    "Qui pourrais-tu voir différemment après ce jeu ?",
  ],
}

export const TRIBUNAL_SENTENCES = [
  "Faire une déclaration à quelqu'un du groupe",
  "Envoyer un message privé après l'appel à une personne désignée",
  "Avouer un secret léger",
  "Défendre pourquoi quelqu'un est attirant",
  "Faire un compliment sincère à quelqu'un",
  "Révéler une pensée que tu as eu sur quelqu'un",
  "Dire ce que tu penses vraiment de quelqu'un",
]
