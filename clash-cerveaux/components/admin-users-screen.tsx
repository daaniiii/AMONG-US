"use client"

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { ArrowLeft, Users, Eye, EyeOff, Trash2, Copy, Check, Search, Shield, UserX, RefreshCw } from 'lucide-react'
import { useAppStore, type User as UserType } from '@/lib/store'
import { database, ref, onValue, off, remove, update } from '@/lib/firebase'
import { cn } from '@/lib/utils'

export function AdminUsersScreen() {
  const { currentUser, setCurrentScreen, users, setUsers } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [deleteUser, setDeleteUser] = useState<UserType | null>(null)
  const [resetPassword, setResetPassword] = useState<UserType | null>(null)
  const [newPassword, setNewPassword] = useState('')

  useEffect(() => {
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

  if (!currentUser?.isAdmin) {
    return null
  }

  const filteredUsers = users.filter(user => 
    user && !user.isAdmin && (
      user.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.username?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  )

  const togglePasswordVisibility = (userId: string) => {
    setShowPasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }))
  }

  const copyPassword = (userId: string, password: string) => {
    navigator.clipboard.writeText(password)
    setCopiedId(userId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleDeleteUser = async () => {
    if (!deleteUser) return
    
    try {
      await remove(ref(database, `users/${deleteUser.id}`))
      setDeleteUser(null)
    } catch (err) {
      console.error('Error deleting user:', err)
    }
  }

  const handleResetPassword = async () => {
    if (!resetPassword || !newPassword.trim()) return
    
    try {
      await update(ref(database, `users/${resetPassword.id}`), {
        password: newPassword.trim()
      })
      setResetPassword(null)
      setNewPassword('')
    } catch (err) {
      console.error('Error resetting password:', err)
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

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
              <Shield className="w-5 h-5 text-gaming-gold" />
              Gestion des Joueurs
            </h1>
            <p className="text-xs text-muted-foreground">{filteredUsers.length} joueur(s) inscrit(s)</p>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un joueur..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="border-border/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">{users.filter(u => !u.isAdmin).length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-accent">{users.filter(u => u.isOnline && !u.isAdmin).length}</p>
              <p className="text-xs text-muted-foreground">En ligne</p>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-muted-foreground">{users.filter(u => !u.isOnline && !u.isAdmin).length}</p>
              <p className="text-xs text-muted-foreground">Hors ligne</p>
            </CardContent>
          </Card>
        </div>

        {/* Users List */}
        <Card className="border-gaming-gold/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-gaming-gold" />
              Liste des Joueurs
            </CardTitle>
            <CardDescription>Gerez les comptes des joueurs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <UserX className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Aucun joueur trouve</p>
              </div>
            ) : (
              filteredUsers.map(user => (
                <div
                  key={user.id}
                  className={cn(
                    "p-4 rounded-lg border bg-card/50",
                    user.isOnline ? "border-accent/30" : "border-border/50"
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Avatar */}
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-2xl">
                        {user.avatar}
                      </div>
                      <div className={cn(
                        "absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-background",
                        user.isOnline ? "bg-accent" : "bg-muted"
                      )} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold truncate">{user.name}</h3>
                        <Badge variant="outline" className="text-xs">
                          {user.gender === 'male' ? 'H' : 'F'}
                        </Badge>
                      </div>
                      
                      <p className="text-sm text-muted-foreground">@{user.username}</p>
                      
                      {/* Password */}
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">MDP:</span>
                        <code className="text-xs bg-secondary px-2 py-0.5 rounded font-mono">
                          {showPasswords[user.id] ? user.password : '********'}
                        </code>
                        <button
                          onClick={() => togglePasswordVisibility(user.id)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          {showPasswords[user.id] ? (
                            <EyeOff className="w-3 h-3" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          onClick={() => copyPassword(user.id, user.password)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          {copiedId === user.id ? (
                            <Check className="w-3 h-3 text-accent" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-muted-foreground mt-1">
                        Inscrit le {formatDate(user.createdAt || user.lastSeen)}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs gap-1"
                        onClick={() => setResetPassword(user)}
                      >
                        <RefreshCw className="w-3 h-3" />
                        MDP
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs gap-1 border-destructive/50 text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleteUser(user)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </main>

      {/* Delete Dialog */}
      <Dialog open={!!deleteUser} onOpenChange={() => setDeleteUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer le joueur</DialogTitle>
            <DialogDescription>
              Voulez-vous vraiment supprimer le compte de <strong>{deleteUser?.name}</strong> (@{deleteUser?.username}) ? Cette action est irreversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Annuler</Button>
            </DialogClose>
            <Button variant="destructive" onClick={handleDeleteUser}>
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetPassword} onOpenChange={() => { setResetPassword(null); setNewPassword('') }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reinitialiser le mot de passe</DialogTitle>
            <DialogDescription>
              Definir un nouveau mot de passe pour <strong>{resetPassword?.name}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="Nouveau mot de passe"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Annuler</Button>
            </DialogClose>
            <Button onClick={handleResetPassword} disabled={!newPassword.trim()}>
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
