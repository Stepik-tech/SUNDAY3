import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  MessageCircle, Plus, Search, Users, Settings, 
  Send, MoreVertical, Pin, Edit3, Trash2, X, 
  ChevronLeft, Lock, Globe, Paperclip, Crown, 
  Link as LinkIcon
} from 'lucide-react';
import { 
  createGroup, updateGroup,
  getGroupMessagesList, createGroupMessage, editGroupMessage, 
  deleteGroupMessage, pinGroupMessage, getGroupMembersList,
  joinGroupByInvite,
  getUserGroups, createNotification
} from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User, Group, GroupMessage, GroupMember } from '@/types';
import { hasPermission } from '@/types';

interface GroupsPanelProps {
  currentUser: User;
}

// Звук уведомления о сообщении в группе
const playMessageSound = () => {
  const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZURE');
  audio.volume = 0.2;
  audio.play().catch(() => {});
};

export default function GroupsPanel({ currentUser }: GroupsPanelProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState<GroupMessage | null>(null);
  const [newGroupData, setNewGroupData] = useState({ name: '', description: '', isPublic: true });
  const [editGroupData, setEditGroupData] = useState({ name: '', description: '' });
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { subscribe, broadcast } = useRealtimeSync();

  // Загрузка групп пользователя
  const loadGroups = useCallback(() => {
    setGroups(getUserGroups(currentUser.id));
  }, [currentUser.id]);

  const loadMessages = useCallback((groupId: number) => {
    setMessages(getGroupMessagesList(groupId));
  }, []);

  const loadMembers = useCallback((groupId: number) => {
    setMembers(getGroupMembersList(groupId));
  }, []);

  // Подписка на обновления
  useEffect(() => {
    loadGroups();
    
    const unsubscribe = subscribe('*', () => {
      loadGroups();
      if (selectedGroup) {
        const prevMessages = messages.length;
        loadMessages(selectedGroup.id);
        loadMembers(selectedGroup.id);
        
        // Звук при новом сообщении
        const newMessages = getGroupMessagesList(selectedGroup.id);
        if (newMessages.length > prevMessages) {
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.user_id !== currentUser.id) {
            playMessageSound();
          }
        }
      }
    });

    const interval = setInterval(() => {
      loadGroups();
      if (selectedGroup) {
        loadMessages(selectedGroup.id);
        loadMembers(selectedGroup.id);
      }
    }, 500);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [loadGroups, loadMessages, selectedGroup, subscribe, currentUser.id]);

  useEffect(() => {
    if (selectedGroup) {
      loadMessages(selectedGroup.id);
      loadMembers(selectedGroup.id);
    }
  }, [selectedGroup, loadMessages, loadMembers]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleCreateGroup = () => {
    if (!newGroupData.name.trim()) return;

    const group = createGroup({
      name: newGroupData.name,
      description: newGroupData.description,
      created_by: currentUser.id,
      created_by_name: currentUser.display_name,
      min_level: 0,
      is_public: newGroupData.isPublic,
      avatar_url: '',
      banner_url: '',
      pinned_messages: []
    });

    broadcast('group_created', { group });
    setIsCreateDialogOpen(false);
    setNewGroupData({ name: '', description: '', isPublic: true });
    loadGroups();
    setSelectedGroup(group);
  };

  const handleSendMessage = () => {
    if (!selectedGroup || (!newMessage.trim() && selectedImages.length === 0)) return;

    if (editingMessage) {
      editGroupMessage(editingMessage.id, newMessage);
      broadcast('message_edited', { groupId: selectedGroup.id, messageId: editingMessage.id, text: newMessage });
      setEditingMessage(null);
    } else {
      const message = createGroupMessage({
        group_id: selectedGroup.id,
        user_id: currentUser.id,
        username: currentUser.display_name,
        avatar_url: currentUser.avatar_url,
        text: newMessage,
        images: selectedImages
      });
      broadcast('group_message', { groupId: selectedGroup.id, type: 'new', message });
    }

    setNewMessage('');
    setSelectedImages([]);
    loadMessages(selectedGroup.id);
    loadGroups();
  };

  const handleDeleteMessage = (message: GroupMessage) => {
    if (!selectedGroup) return;
    
    deleteGroupMessage(message.id, currentUser.id);
    broadcast('message_deleted', { groupId: selectedGroup.id, messageId: message.id, deletedBy: currentUser.id });
    loadMessages(selectedGroup.id);
  };

  const handlePinMessage = (message: GroupMessage) => {
    if (!selectedGroup) return;
    
    pinGroupMessage(message.id, selectedGroup.id);
    broadcast('group_message', { groupId: selectedGroup.id, type: 'pin', messageId: message.id });
    loadMessages(selectedGroup.id);
    loadGroups();
  };

  const handleImageUpload = (file: File) => {
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setSelectedImages(prev => [...prev, result]);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    Array.from(e.dataTransfer.files).forEach(file => {
      if (file.type.startsWith('image/')) {
        handleImageUpload(file);
      }
    });
  };

  const handlePaste = useCallback((e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          handleImageUpload(file);
        }
      }
    }
  }, []);

  useEffect(() => {
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  const handleUpdateGroup = () => {
    if (!selectedGroup) return;

    updateGroup(selectedGroup.id, {
      name: editGroupData.name,
      description: editGroupData.description
    });

    broadcast('group_updated', { groupId: selectedGroup.id });
    setIsSettingsOpen(false);
    loadGroups();
    setSelectedGroup({ ...selectedGroup, ...editGroupData });
  };

  const handleJoinByInvite = () => {
    if (!inviteLink.trim()) return;
    
    const group = joinGroupByInvite(inviteLink.trim(), currentUser.id);
    if (group) {
      loadGroups();
      setSelectedGroup(group);
      setIsJoinDialogOpen(false);
      setInviteLink('');
      
      createNotification({
        user_id: group.created_by,
        type: 'group',
        title: 'Новый участник',
        message: `${currentUser.display_name} присоединился к группе "${group.name}"`
      });
    }
  };

  const isGroupAdmin = (group: Group) => {
    return group.created_by === currentUser.id || currentUser.lvl >= 4;
  };

  const filteredGroups = groups.filter(g => 
    g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Группы список
  if (!selectedGroup) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Группы</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setIsJoinDialogOpen(true)} className="gap-2">
              <LinkIcon className="w-4 h-4" />
              Присоединиться
            </Button>
            {hasPermission(currentUser, 'manage_groups') && (
              <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
                <Plus className="w-4 h-4" />
                Создать
              </Button>
            )}
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <Input
            placeholder="Поиск..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/5 border-white/10"
          />
        </div>

        <div className="grid gap-3">
          <AnimatePresence>
            {filteredGroups.map((group) => (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card 
                  className="bg-white/5 border-white/10 cursor-pointer hover:bg-white/10 transition-colors"
                  onClick={() => setSelectedGroup(group)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                        <MessageCircle className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-white">{group.name}</h3>
                          {group.is_public ? (
                            <Globe className="w-3 h-3 text-white/40" />
                          ) : (
                            <Lock className="w-3 h-3 text-white/40" />
                          )}
                        </div>
                        <p className="text-sm text-white/60 line-clamp-1">{group.description}</p>
                        <div className="flex items-center gap-4 mt-1 text-xs text-white/40">
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {group.members_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-3 h-3" />
                            {group.messages_count}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {filteredGroups.length === 0 && (
            <div className="text-center py-12 text-white/40">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Нет групп</p>
              <p className="text-sm">Создайте новую группу или присоединитесь по ссылке</p>
            </div>
          )}
        </div>

        {/* Create Group Dialog */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
            <DialogHeader>
              <DialogTitle className="text-white">Создать группу</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <span className="text-sm text-white/80">Название</span>
                <Input
                  value={newGroupData.name}
                  onChange={(e) => setNewGroupData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Название группы"
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <span className="text-sm text-white/80">Описание</span>
                <Textarea
                  value={newGroupData.description}
                  onChange={(e) => setNewGroupData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Описание группы"
                  className="bg-white/5 border-white/10 resize-none"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                Отмена
              </Button>
              <Button onClick={handleCreateGroup} disabled={!newGroupData.name.trim()}>
                Создать
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Join by Invite Dialog */}
        <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
          <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
            <DialogHeader>
              <DialogTitle className="text-white">Присоединиться по ссылке</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <span className="text-sm text-white/80">Пригласительная ссылка</span>
                <Input
                  value={inviteLink}
                  onChange={(e) => setInviteLink(e.target.value)}
                  placeholder="Вставьте ссылку..."
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsJoinDialogOpen(false)}>
                Отмена
              </Button>
              <Button onClick={handleJoinByInvite} disabled={!inviteLink.trim()}>
                Присоединиться
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Chat View
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white/5 rounded-t-2xl border border-white/10 border-b-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSelectedGroup(null)}
            className="text-white/60 hover:text-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <div 
            className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center"
          >
            <MessageCircle className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-medium text-white">{selectedGroup.name}</h2>
            <p className="text-xs text-white/50">{members.length} участников</p>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMembersOpen(true)}
            className="text-white/60 hover:text-white"
          >
            <Users className="w-5 h-5" />
          </Button>
          
          {isGroupAdmin(selectedGroup) && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setEditGroupData({
                  name: selectedGroup.name,
                  description: selectedGroup.description
                });
                setIsSettingsOpen(true);
              }}
              className="text-white/60 hover:text-white"
            >
              <Settings className="w-5 h-5" />
            </Button>
          )}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 bg-white/5 border-x border-white/10 p-4">
        {/* Pinned Messages */}
        {selectedGroup.pinned_messages && selectedGroup.pinned_messages.length > 0 && (
          <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-amber-400 text-sm mb-2">
              <Pin className="w-4 h-4" />
              <span>Закреплено</span>
            </div>
            {selectedGroup.pinned_messages.map(msg => (
              <div key={msg.id} className="text-sm text-white/80">
                <span className="font-medium">{msg.username}:</span> {msg.text}
              </div>
            ))}
          </div>
        )}

        <div className="space-y-4">
          <AnimatePresence>
            {messages.map((message) => {
              const isOwn = message.user_id === currentUser.id;
              const isAdmin = isGroupAdmin(selectedGroup);
              
              return (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-2 max-w-[80%] ${isOwn ? 'flex-row-reverse' : ''}`}>
                    {!isOwn && (
                      <img 
                        src={message.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${message.username}`}
                        alt={message.username}
                        className="w-8 h-8 rounded-full flex-shrink-0"
                      />
                    )}
                    
                    <div className={`group relative ${isOwn ? 'items-end' : 'items-start'}`}>
                      {!isOwn && (
                        <span className="text-xs text-white/50 mb-1">{message.username}</span>
                      )}
                      
                      <div 
                        className={`p-3 rounded-2xl ${
                          isOwn 
                            ? 'bg-violet-500 text-white rounded-br-md' 
                            : 'bg-white/10 text-white rounded-bl-md'
                        }`}
                      >
                        {message.is_edited && (
                          <span className="text-xs opacity-50">(изм.)</span>
                        )}
                        <p className="whitespace-pre-wrap">{message.text}</p>
                        
                        {message.images.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 mt-2">
                            {message.images.map((img, i) => (
                              <img 
                                key={i}
                                src={img}
                                alt=""
                                className="rounded-lg max-h-40 object-cover"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                      
                      <span className="text-xs text-white/30 mt-1">
                        {new Date(message.created_at).toLocaleTimeString('ru-RU', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>

                      {/* Message Actions */}
                      {(isOwn || isAdmin) && (
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute -top-2 -right-8 opacity-0 group-hover:opacity-100 w-6 h-6"
                            >
                              <MoreVertical className="w-3 h-3" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-40 p-1 bg-slate-800 border-white/10">
                            {isOwn && (
                              <button
                                className="w-full px-3 py-2 text-left text-sm hover:bg-white/10 rounded flex items-center gap-2"
                                onClick={() => {
                                  setNewMessage(message.text);
                                  setEditingMessage(message);
                                }}
                              >
                                <Edit3 className="w-4 h-4" />
                                Редактировать
                              </button>
                            )}
                            {(isOwn || isAdmin) && (
                              <>
                                <button
                                  className="w-full px-3 py-2 text-left text-sm hover:bg-white/10 rounded flex items-center gap-2"
                                  onClick={() => handlePinMessage(message)}
                                >
                                  <Pin className="w-4 h-4" />
                                  Закрепить
                                </button>
                                <button
                                  className="w-full px-3 py-2 text-left text-sm hover:bg-white/10 rounded text-red-400 flex items-center gap-2"
                                  onClick={() => handleDeleteMessage(message)}
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Удалить
                                </button>
                              </>
                            )}
                          </PopoverContent>
                        </Popover>
                      )}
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
      <div 
        className={`p-4 bg-white/5 rounded-b-2xl border border-white/10 border-t-0 ${
          dragOver ? 'bg-violet-500/20 border-violet-500' : ''
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        {selectedImages.length > 0 && (
          <div className="flex gap-2 mb-2 flex-wrap">
            {selectedImages.map((img, i) => (
              <div key={i} className="relative">
                <img src={img} alt="" className="w-16 h-16 rounded-lg object-cover" />
                <button
                  className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"
                  onClick={() => setSelectedImages(prev => prev.filter((_, idx) => idx !== i))}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        
        {editingMessage && (
          <div className="flex items-center justify-between mb-2 p-2 bg-white/5 rounded">
            <span className="text-sm text-white/60">Редактирование</span>
            <button onClick={() => { setEditingMessage(null); setNewMessage(''); }}>
              <X className="w-4 h-4 text-white/60" />
            </button>
          </div>
        )}
        
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fileInputRef.current?.click()}
            className="text-white/60 hover:text-white flex-shrink-0"
          >
            <Paperclip className="w-5 h-5" />
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => Array.from(e.target.files || []).forEach(handleImageUpload)}
          />
          
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
            placeholder="Сообщение..."
            className="bg-white/5 border-white/10"
          />
          
          <Button 
            onClick={handleSendMessage}
            disabled={!newMessage.trim() && selectedImages.length === 0}
            className="flex-shrink-0"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Settings Dialog */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Настройки группы</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <span className="text-sm text-white/80">Название</span>
              <Input
                value={editGroupData.name}
                onChange={(e) => setEditGroupData(prev => ({ ...prev, name: e.target.value }))}
                className="bg-white/5 border-white/10"
              />
            </div>
            <div className="space-y-2">
              <span className="text-sm text-white/80">Описание</span>
              <Textarea
                value={editGroupData.description}
                onChange={(e) => setEditGroupData(prev => ({ ...prev, description: e.target.value }))}
                className="bg-white/5 border-white/10 resize-none"
                rows={3}
              />
            </div>
            {selectedGroup.invite_link && (
              <div className="space-y-2">
                <span className="text-sm text-white/80">Пригласительная ссылка</span>
                <div className="flex gap-2">
                  <Input
                    value={selectedGroup.invite_link}
                    readOnly
                    className="bg-white/5 border-white/10 flex-1"
                  />
                  <Button
                    variant="outline"
                    onClick={() => navigator.clipboard.writeText(selectedGroup.invite_link!)}
                  >
                    Копировать
                  </Button>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSettingsOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleUpdateGroup}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Members Dialog */}
      <Dialog open={isMembersOpen} onOpenChange={setIsMembersOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">Участники ({members.length})</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-80">
            <div className="space-y-2">
              {members.map(member => (
                <div key={member.user_id} className="flex items-center gap-3 p-2 hover:bg-white/5 rounded">
                  <img 
                    src={member.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${member.username}`}
                    alt={member.username}
                    className="w-10 h-10 rounded-full"
                  />
                  <div className="flex-1">
                    <p className="text-white font-medium">{member.username}</p>
                    <p className="text-xs text-white/50">{member.rank}</p>
                  </div>
                  {member.is_admin && (
                    <Crown className="w-4 h-4 text-amber-400" />
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
