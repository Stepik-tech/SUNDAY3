import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, Send, Check, CheckCheck, ArrowLeft,
  UserPlus
} from 'lucide-react';
import { 
  usePM, getConversationMessages, 
  getUserById, getUsers, markMessagesAsRead
} from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User, PrivateConversation, PrivateMessage } from '@/types';
import { getUsernameColor } from '@/types';

interface MessagesPanelProps {
  currentUser: User;
}

export default function MessagesPanel({ currentUser }: MessagesPanelProps) {
  const { conversations, refresh, sendMessage, startConversation } = usePM(currentUser.id);
  const { subscribe } = useRealtimeSync();
  const [selectedConversation, setSelectedConversation] = useState<PrivateConversation | null>(null);
  const [messages, setMessages] = useState<PrivateMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Загрузка сообщений при выборе беседы
  useEffect(() => {
    if (selectedConversation) {
      const msgs = getConversationMessages(selectedConversation.id);
      setMessages(msgs);
      markMessagesAsRead(selectedConversation.id, currentUser.id);
    }
  }, [selectedConversation, currentUser.id]);

  // Подписка на обновления
  useEffect(() => {
    const unsubscribe = subscribe('*', () => {
      refresh();
      if (selectedConversation) {
        setMessages(getConversationMessages(selectedConversation.id));
      }
    });
    
    const interval = setInterval(() => {
      if (selectedConversation) {
        setMessages(getConversationMessages(selectedConversation.id));
      }
    }, 500);
    
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe, selectedConversation]);

  // Автоскролл
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = () => {
    if (!selectedConversation || !newMessage.trim()) return;

    sendMessage(
      selectedConversation.id,
      newMessage,
      currentUser.id,
      currentUser.display_name,
      currentUser.avatar_url
    );
    
    setNewMessage('');
    setMessages(getConversationMessages(selectedConversation.id));
  };

  const getOtherParticipant = (conversation: PrivateConversation): User | undefined => {
    const otherId = conversation.participant_ids.find(id => id !== currentUser.id);
    return otherId ? getUserById(otherId) : undefined;
  };

  const handleStartConversation = (userId: number) => {
    const conversation = startConversation([currentUser.id, userId]);
    setSelectedConversation(conversation);
    setShowNewChat(false);
    refresh();
  };

  const filteredUsers = getUsers().filter(u => 
    u.id !== currentUser.id && 
    (u.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
     u.username.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Список бесед
  if (!selectedConversation) {
    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Сообщения</h1>
          <Button onClick={() => setShowNewChat(true)} className="gap-2">
            <UserPlus className="w-4 h-4" />
            Новый чат
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
          <Input
            placeholder="Поиск..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 bg-white/5 border-white/10 rounded-xl"
          />
        </div>

        {/* Conversations List */}
        <div className="space-y-2">
          <AnimatePresence>
            {conversations.map((conversation) => {
              const otherUser = getOtherParticipant(conversation);
              if (!otherUser) return null;

              const lastMessage = conversation.last_message;
              const hasUnread = conversation.unread_count > 0;

              return (
                <motion.div
                  key={conversation.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => setSelectedConversation(conversation)}
                  className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 hover:bg-white/10 cursor-pointer transition-all"
                >
                  <div className="relative">
                    <img 
                      src={otherUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUser.username}`}
                      alt={otherUser.display_name}
                      className="w-14 h-14 rounded-full"
                    />
                    {otherUser.is_online && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span 
                        className="font-medium truncate"
                        style={{ color: getUsernameColor(otherUser.lvl) }}
                      >
                        {otherUser.display_name}
                      </span>
                      {lastMessage && (
                        <span className="text-xs text-white/40">
                          {new Date(lastMessage.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                    <p className={`text-sm truncate ${hasUnread ? 'text-white font-medium' : 'text-white/50'}`}>
                      {lastMessage ? (
                        lastMessage.sender_id === currentUser.id ? (
                          <span className="text-white/40">Вы: </span>
                        ) : null
                      ) : null}
                      {lastMessage?.text || 'Нет сообщений'}
                    </p>
                  </div>

                  {hasUnread && (
                    <div className="w-5 h-5 bg-violet-500 rounded-full flex items-center justify-center text-xs font-medium">
                      {conversation.unread_count}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>

          {conversations.length === 0 && (
            <div className="text-center py-12 text-white/40">
              <Send className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Нет сообщений</p>
              <p className="text-sm">Начните новый чат</p>
            </div>
          )}
        </div>

        {/* New Chat Dialog */}
        <Dialog open={showNewChat} onOpenChange={setShowNewChat}>
          <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-white">Новый чат</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <Input
                  placeholder="Поиск пользователя..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10"
                />
              </div>
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {filteredUsers.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => handleStartConversation(user.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors text-left"
                    >
                      <img 
                        src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                        alt={user.display_name}
                        className="w-10 h-10 rounded-full"
                      />
                      <div>
                        <p className="text-white font-medium" style={{ color: getUsernameColor(user.lvl) }}>
                          {user.display_name}
                        </p>
                        <p className="text-xs text-white/50">@{user.username}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Chat View
  const otherUser = getOtherParticipant(selectedConversation);
  if (!otherUser) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 bg-white/5 rounded-t-2xl border border-white/10 border-b-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSelectedConversation(null)}
            className="text-white/60 hover:text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="relative">
            <img 
              src={otherUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUser.username}`}
              alt={otherUser.display_name}
              className="w-10 h-10 rounded-full"
            />
            {otherUser.is_online && (
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900" />
            )}
          </div>
          <div>
            <h2 
              className="font-medium"
              style={{ color: getUsernameColor(otherUser.lvl) }}
            >
              {otherUser.display_name}
            </h2>
            <p className="text-xs text-white/50">
              {otherUser.is_online ? 'в сети' : 'не в сети'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 bg-white/5 border-x border-white/10 p-4">
        <div className="space-y-3">
          <AnimatePresence>
            {messages.map((message) => {
              const isOwn = message.sender_id === currentUser.id;

              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-2 max-w-[80%] ${isOwn ? 'flex-row-reverse' : ''}`}>
                    {!isOwn && (
                      <img 
                        src={otherUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherUser.username}`}
                        alt={otherUser.display_name}
                        className="w-8 h-8 rounded-full flex-shrink-0"
                      />
                    )}
                    
                    <div className="group relative">
                      <div 
                        className={`px-4 py-2 rounded-2xl ${
                          isOwn 
                            ? 'bg-violet-500 text-white rounded-br-md' 
                            : 'bg-white/10 text-white rounded-bl-md'
                        }`}
                      >
                        {message.is_edited && (
                          <span className="text-xs opacity-50">(ред.) </span>
                        )}
                        <p className="whitespace-pre-wrap">{message.text}</p>
                      </div>
                      
                      <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : ''}`}>
                        <span className="text-xs text-white/30">
                          {new Date(message.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isOwn && (
                          message.is_read ? (
                            <CheckCheck className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Check className="w-3 h-3 text-white/30" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 bg-white/5 rounded-b-2xl border border-white/10 border-t-0">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
            placeholder="Сообщение..."
            className="bg-white/5 border-white/10"
          />
          <Button 
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className="flex-shrink-0"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
