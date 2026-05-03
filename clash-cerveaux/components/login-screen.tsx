"use client"

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Shield, User, ArrowRight, UserPlus, LogIn, Eye, EyeOff } from 'lucide-react'
import { useAppStore, ADMIN_CREDENTIALS, EMOJI_AVATARS, type User as UserType } from '@/lib/store'
import { database, ref, set, get, onValue, off } from '@/lib/firebase'
import { cn } from '@/lib/utils'

export function LoginScreen() {
  const { setCurrentUser, setCurrentScreen, users, setUsers } = useAppStore()
  const [mode, setMode] = useState<'select' | 'login' | 'register' | 'admin'>('select')
  
  // Login state
  const [loginUsername, setLoginUsername] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  
  // Register state
  const [registerUsername, setRegisterUsername] = useState('')
  const [registerPassword, setRegisterPassword] = useState('')
  const [registerName, setRegisterName] = useState('')
  const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('male')
  const [selectedAvatar, setSelectedAvatar] = useState('')
  
  // Admin state
  const [adminUsername, setAdminUsername] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  
  // UI state
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Male avatars - more human-like representations
  const maleAvatars = [
    { id: 'm1', emoji: '👨', color: 'bg-blue-500' },
    { id: 'm2', emoji: '👨‍🦱', color: 'bg-indigo-500' },
    { id: 'm3', emoji: '👨‍🦰', color: 'bg-orange-500' },
    { id: 'm4', emoji: '👱‍♂️', color: 'bg-amber-500' },
    { id: 'm5', emoji: '👨‍🦳', color: 'bg-gray-500' },
    { id: 'm6', emoji: '🧔', color: 'bg-stone-600' },
    { id: 'm7', emoji: '👲', color: 'bg-red-500' },
    { id: 'm8', emoji: '👳‍♂️', color: 'bg-purple-500' },
    { id: 'm9', emoji: '🤴', color: 'bg-yellow-500' },
    { id: 'm10', emoji: '🦸‍♂️', color: 'bg-sky-500' },
    { id: 'm11', emoji: '🧙‍♂️', color: 'bg-violet-500' },
    { id: 'm12', emoji: '🧛‍♂️', color: 'bg-slate-700' },
  ]

  // Female avatars - more human-like representations
  const femaleAvatars = [
    { id: 'f1', emoji: '👩', color: 'bg-pink-500' },
    { id: 'f2', emoji: '👩‍🦱', color: 'bg-rose-500' },
    { id: 'f3', emoji: '👩‍🦰', color: 'bg-orange-500' },
    { id: 'f4', emoji: '👱‍♀️', color: 'bg-amber-400' },
    { id: 'f5', emoji: '👩‍🦳', color: 'bg-gray-400' },
    { id: 'f6', emoji: '🧕', color: 'bg-teal-500' },
    { id: 'f7', emoji: '👸', color: 'bg-fuchsia-500' },
    { id: 'f8', emoji: '🦸‍♀️', color: 'bg-sky-500' },
    { id: 'f9', emoji: '🧙‍♀️', color: 'bg-violet-500' },
    { id: 'f10', emoji: '🧛‍♀️', color: 'bg-slate-700' },
    { id: 'f11', emoji: '🧜‍♀️', color: 'bg-cyan-500' },
    { id: 'f12', emoji: '🧝‍♀️', color: 'bg-emerald-500' },
  ]

  const currentAvatars = selectedGender === 'male' ? maleAvatars : femaleAvatars

  useEffect(() => {
    // Set default avatar when gender changes
    if (selectedGender === 'male') {
      setSelectedAvatar(maleAvatars[0].emoji)
    } else {
      setSelectedAvatar(femaleAvatars[0].emoji)
    }
  }, [selectedGender])

  useEffect(() => {
    // Listen to users for validation
    const usersRef = ref(database, 'users')
    const unsub = onValue(usersRef, (snapshot) => {
      if (snapshot.exists()) {
        const usersData = snapshot.val()
        const usersList: UserType[] = Object.values(usersData)
        setUsers(usersList)
      }
    })

    return () => off(usersRef)
  }, [setUsers])

  const handleLogin = async () => {
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setError('Remplissez tous les champs')
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      // Find user in database
      const usersRef = ref(database, 'users')
      const snapshot = await get(usersRef)
      
      if (snapshot.exists()) {
        const usersData = snapshot.val()
        const usersList: UserType[] = Object.values(usersData)
        const foundUser = usersList.find(
          u => u.username?.toLowerCase() === loginUsername.toLowerCase().trim() && 
               u.password === loginPassword
        )
        
        if (foundUser) {
          // Update online status
          const updatedUser = {
            ...foundUser,
            isOnline: true,
            lastSeen: Date.now()
          }
          await set(ref(database, `users/${foundUser.id}`), updatedUser)
          setCurrentUser(updatedUser)
          setCurrentScreen('home')
        } else {
          setError('Nom d\'utilisateur ou mot de passe incorrect')
        }
      } else {
        setError('Aucun compte trouvé')
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('Erreur de connexion. Réessayez.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    if (!registerUsername.trim() || !registerPassword.trim() || !registerName.trim()) {
      setError('Remplissez tous les champs')
      return
    }

    if (registerUsername.trim().length < 3) {
      setError('Le nom d\'utilisateur doit faire au moins 3 caractères')
      return
    }

    if (registerPassword.length < 4) {
      setError('Le mot de passe doit faire au moins 4 caractères')
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      // Check if username already exists
      const usersRef = ref(database, 'users')
      const snapshot = await get(usersRef)
      
      if (snapshot.exists()) {
        const usersData = snapshot.val()
        const usersList: UserType[] = Object.values(usersData)
        const existingUser = usersList.find(
          u => u.username?.toLowerCase() === registerUsername.toLowerCase().trim()
        )
        
        if (existingUser) {
          setError('Ce nom d\'utilisateur existe déjà')
          setLoading(false)
          return
        }
      }

      const oderId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const newUser: UserType = {
        id: oderId,
        username: registerUsername.trim().toLowerCase(),
        password: registerPassword,
        name: registerName.trim(),
        avatar: selectedAvatar,
        gender: selectedGender,
        isAdmin: false,
        isOnline: true,
        lastSeen: Date.now(),
        createdAt: Date.now()
      }
      
      // Save to Firebase
      await set(ref(database, `users/${oderId}`), newUser)
      
      setCurrentUser(newUser)
      setCurrentScreen('home')
    } catch (err) {
      console.error('Register error:', err)
      setError('Erreur lors de l\'inscription. Réessayez.')
    } finally {
      setLoading(false)
    }
  }

  const handleAdminLogin = async () => {
    setLoading(true)
    setError('')
    
    if (adminUsername === ADMIN_CREDENTIALS.username && adminPassword === ADMIN_CREDENTIALS.password) {
      try {
        const adminRef = ref(database, 'users/admin')
        const snapshot = await get(adminRef)
        
        let adminUser: UserType
        
        if (snapshot.exists()) {
          adminUser = snapshot.val()
          adminUser.isOnline = true
          adminUser.lastSeen = Date.now()
        } else {
          adminUser = {
            id: 'admin',
            username: 'admin',
            password: ADMIN_CREDENTIALS.password,
            name: 'Administrateur',
            avatar: '👑',
            gender: 'other' as const,
            isAdmin: true,
            isOnline: true,
            lastSeen: Date.now(),
            createdAt: Date.now()
          }
        }
        
        await set(adminRef, adminUser)
        setCurrentUser(adminUser)
        setCurrentScreen('home')
      } catch (err) {
        console.error('Admin login error:', err)
        setError('Erreur de connexion.')
      }
    } else {
      setError('Identifiants incorrects')
    }
    
    setLoading(false)
  }

  // Selection Screen
  if (mode === 'select') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
        </div>
        
        <div className="relative z-10 w-full max-w-sm space-y-6">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">
              Among-Us <span className="text-primary">18+</span><span className="text-destructive">&#10084;</span>
            </h1>
            <p className="text-muted-foreground text-sm">Espace de detente et jeux</p>
          </div>
          
          <Card className="border-border/50 bg-card/80 backdrop-blur">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-lg">Bienvenue</CardTitle>
              <CardDescription>Comment souhaitez-vous continuer ?</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full h-14 justify-start gap-4 border-border/50 hover:bg-secondary/50 hover:border-accent/50 transition-all"
                onClick={() => setMode('login')}
              >
                <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                  <LogIn className="w-5 h-5 text-accent" />
                </div>
                <div className="text-left">
                  <div className="font-medium">Se connecter</div>
                  <div className="text-xs text-muted-foreground">J&apos;ai deja un compte</div>
                </div>
                <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground" />
              </Button>

              <Button
                variant="outline"
                className="w-full h-14 justify-start gap-4 border-border/50 hover:bg-secondary/50 hover:border-primary/50 transition-all"
                onClick={() => setMode('register')}
              >
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-primary" />
                </div>
                <div className="text-left">
                  <div className="font-medium">Creer un compte</div>
                  <div className="text-xs text-muted-foreground">Nouveau joueur</div>
                </div>
                <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground" />
              </Button>
              
              <Button
                variant="outline"
                className="w-full h-14 justify-start gap-4 border-border/50 hover:bg-secondary/50 hover:border-gaming-gold/50 transition-all"
                onClick={() => setMode('admin')}
              >
                <div className="w-10 h-10 rounded-full bg-gaming-gold/20 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-gaming-gold" />
                </div>
                <div className="text-left">
                  <div className="font-medium">Administrateur</div>
                  <div className="text-xs text-muted-foreground">Gerer la plateforme</div>
                </div>
                <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Login Screen
  if (mode === 'login') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-accent/5 rounded-full blur-3xl" />
        </div>
        
        <div className="relative z-10 w-full max-w-sm space-y-6">
          <Button
            variant="ghost"
            className="mb-4"
            onClick={() => { setMode('select'); setError('') }}
          >
            &#8592; Retour
          </Button>
          
          <Card className="border-accent/30 bg-card/80 backdrop-blur">
            <CardHeader className="text-center">
              <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-4">
                <LogIn className="w-8 h-8 text-accent" />
              </div>
              <CardTitle>Connexion</CardTitle>
              <CardDescription>Connectez-vous a votre compte</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Input
                  placeholder="Nom d'utilisateur"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="bg-input/50"
                />
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Mot de passe"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="bg-input/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              
              {error && (
                <p className="text-destructive text-sm text-center">{error}</p>
              )}
              
              <Button
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                onClick={handleLogin}
                disabled={loading}
              >
                {loading ? 'Connexion...' : 'Se connecter'}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Pas de compte ?{' '}
                <button 
                  className="text-primary hover:underline"
                  onClick={() => { setMode('register'); setError('') }}
                >
                  Creer un compte
                </button>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Admin Login Screen
  if (mode === 'admin') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-gaming-gold/5 rounded-full blur-3xl" />
        </div>
        
        <div className="relative z-10 w-full max-w-sm space-y-6">
          <Button
            variant="ghost"
            className="mb-4"
            onClick={() => { setMode('select'); setError('') }}
          >
            &#8592; Retour
          </Button>
          
          <Card className="border-gaming-gold/30 bg-card/80 backdrop-blur">
            <CardHeader className="text-center">
              <div className="w-16 h-16 rounded-full bg-gaming-gold/20 flex items-center justify-center mx-auto mb-4">
                <Shield className="w-8 h-8 text-gaming-gold" />
              </div>
              <CardTitle>Connexion Admin</CardTitle>
              <CardDescription>Acces reserve a l&apos;administrateur</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Input
                  placeholder="Nom d'utilisateur"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  className="bg-input/50"
                />
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Mot de passe"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="bg-input/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              
              {error && (
                <p className="text-destructive text-sm text-center">{error}</p>
              )}
              
              <Button
                className="w-full bg-gaming-gold hover:bg-gaming-gold/90 text-background"
                onClick={handleAdminLogin}
                disabled={loading}
              >
                {loading ? 'Connexion...' : 'Se connecter'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Register Screen
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 pb-8">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>
      
      <div className="relative z-10 w-full max-w-sm space-y-6">
        <Button
          variant="ghost"
          className="mb-4"
          onClick={() => { setMode('select'); setError('') }}
        >
          &#8592; Retour
        </Button>
        
        <Card className="border-border/50 bg-card/80 backdrop-blur">
          <CardHeader className="text-center">
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4 text-4xl">
              {selectedAvatar || '👤'}
            </div>
            <CardTitle>Creer votre compte</CardTitle>
            <CardDescription>Rejoignez la communaute</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Username */}
            <div>
              <label className="text-sm font-medium mb-2 block">Nom d&apos;utilisateur</label>
              <Input
                placeholder="Ex: superplayer123"
                value={registerUsername}
                onChange={(e) => setRegisterUsername(e.target.value.replace(/\s/g, ''))}
                className="bg-input/50"
                maxLength={20}
              />
              <p className="text-xs text-muted-foreground mt-1">Unique, sans espaces</p>
            </div>

            {/* Password */}
            <div>
              <label className="text-sm font-medium mb-2 block">Mot de passe</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 4 caracteres"
                  value={registerPassword}
                  onChange={(e) => setRegisterPassword(e.target.value)}
                  className="bg-input/50 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Display Name */}
            <div>
              <label className="text-sm font-medium mb-2 block">Nom affiche</label>
              <Input
                placeholder="Comment voulez-vous etre appele ?"
                value={registerName}
                onChange={(e) => setRegisterName(e.target.value)}
                className="bg-input/50"
                maxLength={20}
              />
            </div>

            {/* Gender Selection */}
            <div>
              <label className="text-sm font-medium mb-2 block">Genre</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSelectedGender('male')}
                  className={cn(
                    "p-3 rounded-lg border transition-all flex flex-col items-center gap-2",
                    selectedGender === 'male'
                      ? "bg-blue-500/20 border-blue-500 ring-2 ring-blue-500/50"
                      : "bg-secondary/50 border-border hover:bg-secondary"
                  )}
                >
                  <span className="text-2xl">&#128104;</span>
                  <span className="text-sm font-medium">Homme</span>
                </button>
                <button
                  onClick={() => setSelectedGender('female')}
                  className={cn(
                    "p-3 rounded-lg border transition-all flex flex-col items-center gap-2",
                    selectedGender === 'female'
                      ? "bg-pink-500/20 border-pink-500 ring-2 ring-pink-500/50"
                      : "bg-secondary/50 border-border hover:bg-secondary"
                  )}
                >
                  <span className="text-2xl">&#128105;</span>
                  <span className="text-sm font-medium">Femme</span>
                </button>
              </div>
            </div>
            
            {/* Avatar Selection */}
            <div>
              <label className="text-sm font-medium mb-2 block">Choisissez votre avatar</label>
              <div className="grid grid-cols-6 gap-2 max-h-32 overflow-y-auto p-1">
                {currentAvatars.map((avatar) => (
                  <button
                    key={avatar.id}
                    onClick={() => setSelectedAvatar(avatar.emoji)}
                    className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all hover:scale-110",
                      selectedAvatar === avatar.emoji
                        ? `${avatar.color} ring-2 ring-white/50`
                        : "bg-secondary/50 hover:bg-secondary"
                    )}
                  >
                    {avatar.emoji}
                  </button>
                ))}
              </div>
            </div>
            
            {error && (
              <p className="text-destructive text-sm text-center">{error}</p>
            )}
            
            <Button
              className="w-full"
              onClick={handleRegister}
              disabled={loading || !registerUsername.trim() || !registerPassword.trim() || !registerName.trim()}
            >
              {loading ? 'Creation...' : "Creer mon compte"}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Deja un compte ?{' '}
              <button 
                className="text-primary hover:underline"
                onClick={() => { setMode('login'); setError('') }}
              >
                Se connecter
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
