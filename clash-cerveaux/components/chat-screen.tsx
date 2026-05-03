"use client"

import { useEffect, useState, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Send, MessageCircle, Users, Trash2 } from 'lucide-react'
import { useAppStore, type ChatMessage } from '@/lib/store'
import { database, ref, onValue, off, push, set, remove } from '@/lib/firebase'
import { cn } from '@/lib/utils'
import { notificationSound } from '@/lib/notification-sound'

export function ChatScreen() {
  const { currentUser, chatMessages, setChatMessages, users } = useAppStore()
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastMessageCountRef = useRef(0)

  useEffect(() => {
    const chatRef = ref(database, 'chat')
    const unsub = onValue(chatRef, (snapshot) => {
      if (snapshot.exists()) {
        const chatData = snapshot.val()
        const messagesList: ChatMessage[] = Object.entries(chatData).map(([id, data]) => ({
          id,
          ...(data as Omit<ChatMessage, 'id'>)
        }))
        const sortedMessages = messagesList.sort((a, b) => a.timestamp - b.timestamp)
        
        // Play notification sound for new messages from others
        if (sortedMessages.length > lastMessageCountRef.current && lastMessageCountRef.current > 0) {
          const latestMessage = sortedMessages[sortedMessages.length - 1]
          if (latestMessage.oderId !== currentUser?.id) {
            notificationSound.playNotification()
          }
        }
        lastMessageCountRef.current = sortedMessages.length
        
        setChatMessages(sortedMessages)
      } else {
        setChatMessages([])
        lastMessageCountRef.current = 0
      }
    })

    return () => off(chatRef)
  }, [setChatMessages, currentUser])

  useEffect(() => {
    // Scroll to bottom on new messages
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleSend = async () => {
    if (!currentUser || !message.trim() || loading) return
    
    setLoading(true)
    
    try {
      const chatRef = ref(database, 'chat')
      const newMsgRef = push(chatRef)
      
      const msgData: Omit<ChatMessage, 'id'> = {
        oderId: currentUser.id,
        userName: currentUser.name,
        userAvatar: currentUser.avatar,
        message: message.trim(),
        timestamp: Date.now()
      }
      
      await set(newMsgRef, msgData)
      setMessage('')
      inputRef.current?.focus()
    } catch (err) {
      console.error('Send message error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteMessage = async (messageId: string) => {
    if (!currentUser?.isAdmin) return
    
    try {
      await remove(ref(database, `chat/${messageId}`))
    } catch (err) {
      console.error('Delete message error:', err)
    }
  }

  const handleClearChat = async () => {
    if (!currentUser?.isAdmin) return
    
    try {
      await remove(ref(database, 'chat'))
    } catch (err) {
      console.error('Clear chat error:', err)
    }
  }

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  }

  const onlineUsers = users.filter(u => u.isOnline)

  // Group messages by date
  const groupMessagesByDate = () => {
    const groups: { date: string; messages: ChatMessage[] }[] = []
    let currentDate = ''
    
    chatMessages.forEach(msg => {
      const msgDate = new Date(msg.timestamp).toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      })
      
      if (msgDate !== currentDate) {
        currentDate = msgDate
        groups.push({ date: msgDate, messages: [] })
      }
      
      groups[groups.length - 1].messages.push(msg)
    })
    
    return groups
  }

  const messageGroups = groupMessagesByDate()

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-accent" />
              Discussion
            </h1>
            <p className="text-xs text-muted-foreground">{chatMessages.length} messages</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <Users className="w-3 h-3" />
              {onlineUsers.length}
            </Badge>
            {currentUser?.isAdmin && chatMessages.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={handleClearChat}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-32">
        <div className="max-w-lg mx-auto">
          {chatMessages.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold mb-2">Aucun message</h3>
                <p className="text-sm text-muted-foreground">
                  Soyez le premier à écrire un message !
                </p>
              </CardContent>
            </Card>
          ) : (
            messageGroups.map((group, groupIndex) => (
              <div key={groupIndex} className="space-y-3">
                {/* Date separator */}
                <div className="flex items-center gap-3 my-4">
                  <div className="flex-1 h-px bg-border/50" />
                  <span className="text-xs text-muted-foreground capitalize">{group.date}</span>
                  <div className="flex-1 h-px bg-border/50" />
                </div>
                
                {group.messages.map((msg, index) => {
                  const isMe = msg.oderId === currentUser?.id
                  const showAvatar = index === 0 || group.messages[index - 1]?.oderId !== msg.oderId
                  
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex gap-2 group",
                        isMe ? "flex-row-reverse" : "flex-row"
                      )}
                    >
                      {/* Avatar */}
                      {showAvatar ? (
                        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-lg flex-shrink-0">
                          {msg.userAvatar}
                        </div>
                      ) : (
                        <div className="w-8 flex-shrink-0" />
                      )}
                      
                      {/* Message bubble */}
                      <div className={cn(
                        "max-w-[75%] space-y-1",
                        isMe ? "items-end" : "items-start"
                      )}>
                        {showAvatar && (
                          <div className={cn(
                            "flex items-center gap-2 text-xs",
                            isMe ? "flex-row-reverse" : "flex-row"
                          )}>
                            <span className="font-medium">{msg.userName}</span>
                            <span className="text-muted-foreground">{formatTime(msg.timestamp)}</span>
                          </div>
                        )}
                        
                        <div className={cn(
                          "relative px-4 py-2 rounded-2xl",
                          isMe 
                            ? "bg-primary text-primary-foreground rounded-br-sm" 
                            : "bg-card border border-border/50 rounded-bl-sm"
                        )}>
                          <p className="text-sm break-words">{msg.message}</p>
                          
                          {/* Admin delete button */}
                          {currentUser?.isAdmin && (
                            <button
                              onClick={() => handleDeleteMessage(msg.id)}
                              className={cn(
                                "absolute -top-1 opacity-0 group-hover:opacity-100 transition-opacity",
                                "w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center",
                                isMe ? "-left-2" : "-right-2"
                              )}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input */}
      <div className="fixed bottom-16 left-0 right-0 bg-background/95 backdrop-blur-xl border-t border-border/50 p-4">
        <div className="max-w-lg mx-auto flex gap-2">
          <Input
            ref={inputRef}
            placeholder="Écrivez un message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            className="flex-1 bg-card"
            disabled={loading}
          />
          <Button
            onClick={handleSend}
            disabled={loading || !message.trim()}
            className="px-4"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
