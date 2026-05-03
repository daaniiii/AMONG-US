"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { User, Edit2, Crown, Calendar, Check, Shield, Key, Users, LogOut, ChevronRight, Megaphone } from 'lucide-react'
import { useAppStore, ADMIN_CREDENTIALS, EMOJI_AVATARS } from '@/lib/store'
import { database, ref, update, set } from '@/lib/firebase'
import { cn } from '@/lib/utils'

export function ProfileScreen() {
  const { currentUser, setCurrentUser, setCurrentScreen } = useAppStore()
  const [editMode, setEditMode] = useState(false)
  const [newName, setNewName] = useState(currentUser?.name || '')
  const [newAvatar, setNewAvatar] = useState(currentUser?.avatar || '')
  const [loading, setLoading] = useState(false)
  
  // Admin password change
  const [showPasswordChange, setShowPasswordChange] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')

  // Male avatars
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

  // Female avatars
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

  const allAvatars = [...maleAvatars, ...femaleAvatars]

  if (!currentUser) return null

  const handleSaveProfile = async () => {
    if (!newName.trim()) return
    
    setLoading(true)
    
    try {
      const updatedUser = {
        ...currentUser,
        name: newName.trim(),
        avatar: newAvatar
      }
      
      await update(ref(database, `users/${currentUser.id}`), {
        name: newName.trim(),
        avatar: newAvatar
      })
      
      setCurrentUser(updatedUser)
      setEditMode(false)
    } catch (err) {
      console.error('Update profile error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordChange = () => {
    setPasswordError('')
    
    if (currentPassword !== ADMIN_CREDENTIALS.password) {
      setPasswordError('Mot de passe actuel incorrect')
      return
    }
    
    if (newPassword.length < 6) {
      setPasswordError('Le nouveau mot de passe doit faire au moins 6 caracteres')
      return
    }
    
    if (newPassword !== confirmPassword) {
      setPasswordError('Les mots de passe ne correspondent pas')
      return
    }
    
    setShowPasswordChange(false)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
  }

  const handleLogout = async () => {
    if (currentUser) {
      try {
        await update(ref(database, `users/${currentUser.id}`), {
          isOnline: false,
          lastSeen: Date.now()
        })
      } catch (err) {
        console.error('Logout error:', err)
      }
    }
    setCurrentUser(null)
    setCurrentScreen('login')
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Mon Profil
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Profile Card */}
        <Card className={cn(
          "border-border/50 overflow-hidden",
          currentUser.isAdmin && "border-gaming-gold/30"
        )}>
          {currentUser.isAdmin && (
            <div className="h-1 bg-gradient-to-r from-gaming-gold via-primary to-gaming-gold" />
          )}
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              {/* Avatar */}
              <div className="relative mb-4">
                <div className={cn(
                  "w-24 h-24 rounded-full bg-secondary flex items-center justify-center text-5xl",
                  currentUser.isAdmin && "ring-2 ring-gaming-gold ring-offset-2 ring-offset-background"
                )}>
                  {currentUser.avatar}
                </div>
                {currentUser.isAdmin && (
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-gaming-gold flex items-center justify-center">
                    <Crown className="w-4 h-4 text-background" />
                  </div>
                )}
              </div>
              
              {/* Name */}
              <h2 className="text-2xl font-bold mb-1">{currentUser.name}</h2>
              {currentUser.username && (
                <p className="text-sm text-muted-foreground mb-2">@{currentUser.username}</p>
              )}
              
              {/* Badges */}
              <div className="flex items-center gap-2 mb-4">
                {currentUser.isAdmin ? (
                  <Badge className="bg-gaming-gold text-background gap-1">
                    <Shield className="w-3 h-3" />
                    Administrateur
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <User className="w-3 h-3" />
                    Joueur
                  </Badge>
                )}
                <Badge variant="outline" className="gap-1 border-accent/50 text-accent">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                  En ligne
                </Badge>
              </div>
              
              {/* Last seen */}
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Derniere connexion: {formatDate(currentUser.lastSeen)}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Edit Profile */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Edit2 className="w-4 h-4 text-primary" />
              Modifier le profil
            </CardTitle>
            <CardDescription>Personnalisez votre apparence</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {editMode ? (
              <>
                {/* Edit Name */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Nom</label>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Votre nom"
                    maxLength={20}
                  />
                </div>
                
                {/* Edit Avatar */}
                <div>
                  <label className="text-sm font-medium mb-2 block">Avatar</label>
                  <div className="grid grid-cols-6 gap-2 max-h-40 overflow-y-auto p-1">
                    {allAvatars.map((avatar) => (
                      <button
                        key={avatar.id}
                        onClick={() => setNewAvatar(avatar.emoji)}
                        className={cn(
                          "w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all hover:scale-110",
                          newAvatar === avatar.emoji
                            ? `${avatar.color} ring-2 ring-white/50`
                            : "bg-secondary/50 hover:bg-secondary"
                        )}
                      >
                        {avatar.emoji}
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setEditMode(false)
                      setNewName(currentUser.name)
                      setNewAvatar(currentUser.avatar)
                    }}
                  >
                    Annuler
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleSaveProfile}
                    disabled={loading || !newName.trim()}
                  >
                    {loading ? 'Sauvegarde...' : 'Sauvegarder'}
                  </Button>
                </div>
              </>
            ) : (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setEditMode(true)}
              >
                <Edit2 className="w-4 h-4 mr-2" />
                Modifier
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Admin Settings */}
        {currentUser.isAdmin && (
          <Card className="border-gaming-gold/30">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="w-4 h-4 text-gaming-gold" />
                Parametres Admin
              </CardTitle>
              <CardDescription>Options reservees a l&apos;administrateur</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Admin Panel Button */}
              <Button 
                variant="outline" 
                className="w-full justify-between gap-2 border-amber-500/50 hover:bg-amber-500/10"
                onClick={() => setCurrentScreen('admin-panel')}
              >
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-amber-500" />
                  <span>Annonces, Sondages & Salons</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </Button>

              {/* Manage Users Button */}
              <Button 
                variant="outline" 
                className="w-full justify-between gap-2 border-gaming-gold/50 hover:bg-gaming-gold/10"
                onClick={() => setCurrentScreen('admin-users')}
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-gaming-gold" />
                  <span>Gerer les joueurs</span>
                </div>
                <ChevronRight className="w-4 h-4" />
              </Button>

              <Dialog open={showPasswordChange} onOpenChange={setShowPasswordChange}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <Key className="w-4 h-4" />
                    Changer le mot de passe
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Changer le mot de passe</DialogTitle>
                    <DialogDescription>
                      Entrez votre mot de passe actuel et le nouveau
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-4 py-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Mot de passe actuel</label>
                      <Input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Nouveau mot de passe</label>
                      <Input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Confirmer le mot de passe</label>
                      <Input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                    
                    {passwordError && (
                      <p className="text-sm text-destructive">{passwordError}</p>
                    )}
                  </div>
                  
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">Annuler</Button>
                    </DialogClose>
                    <Button onClick={handlePasswordChange}>
                      Changer
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <div className="p-4 rounded-lg bg-gaming-gold/10 border border-gaming-gold/30">
                <p className="text-sm text-muted-foreground">
                  En tant qu&apos;administrateur, vous pouvez :
                </p>
                <ul className="text-sm mt-2 space-y-1">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-gaming-gold" />
                    Voir les mots de passe des joueurs
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-gaming-gold" />
                    Reinitialiser les mots de passe
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-gaming-gold" />
                    Supprimer des comptes
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-gaming-gold" />
                    Creer et supprimer des jeux
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-gaming-gold" />
                    Cloturer les votes
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Logout */}
        <Card className="border-destructive/30">
          <CardContent className="pt-6">
            <Button
              variant="outline"
              className="w-full border-destructive/50 text-destructive hover:bg-destructive/10"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Se deconnecter
            </Button>
          </CardContent>
        </Card>

        {/* User ID */}
        <Card className="border-border/50">
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground text-center font-mono">
              ID: {currentUser.id}
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
