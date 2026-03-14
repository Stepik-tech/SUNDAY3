import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { 
  Search, Shield, AlertTriangle, Star, Ban, 
  RotateCcw, Check, Plus, Minus, Award, RefreshCw,
  UserCog
} from 'lucide-react';
import { useUsers, createLog, createNotification, getUserById } from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User } from '@/types';
import { LEVEL_COLORS, getRankName, hasPermission, POSITIONS, getUsernameColor, MAX_WARNS, MAX_VIGS, processVigConversion } from '@/types';

interface ControlPanelProps {
  currentUser: User;
}

interface ActionModalState {
  isOpen: boolean;
  type: 'warn' | 'vig' | 'ball' | 'ban' | 'unban' | 'reset' | 'position' | 'level' | null;
  user: User | null;
}

export default function ControlPanel({ currentUser }: ControlPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [actionModal, setActionModal] = useState<ActionModalState>({
    isOpen: false,
    type: null,
    user: null
  });
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState(1);
  const [selectedPosition, setSelectedPosition] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<string>('0');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [banDays, setBanDays] = useState(1);
  const { users, refresh, updateUser } = useUsers();
  const { broadcast } = useRealtimeSync();

  // ВСЕ пользователи с фильтрацией
  const filteredUsers = useMemo(() => {
    let result = [...users].filter(u => u.id !== currentUser.id);
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(u => 
        u.username.toLowerCase().includes(query) ||
        u.display_name.toLowerCase().includes(query) ||
        u.vk_id.toString().includes(query)
      );
    }
    
    if (filterLevel !== 'all') {
      result = result.filter(u => u.lvl === parseInt(filterLevel));
    }
    
    return result.sort((a, b) => b.lvl - a.lvl);
  }, [users, searchQuery, filterLevel, currentUser.id]);

  // Автодополнение
  const searchSuggestions = useMemo(() => {
    if (!searchQuery || searchQuery.length < 1) return [];
    const query = searchQuery.toLowerCase();
    return users
      .filter(u => 
        u.username.toLowerCase().includes(query) ||
        u.display_name.toLowerCase().includes(query) ||
        u.vk_id.toString().includes(query)
      )
      .slice(0, 8);
  }, [users, searchQuery]);

  const handleAction = () => {
    if (!actionModal.user || !actionModal.type) return;

    const targetUser = actionModal.user;
    let updates: Partial<User> = {};
    let logMessage = '';
    let notificationTitle = '';
    let notificationMessage = '';

    switch (actionModal.type) {
      case 'warn':
        const newWarns = Math.min(targetUser.warns + amount, MAX_WARNS);
        updates = { warns: newWarns };
        logMessage = `Выдано ${amount} выговор(а) пользователю ${targetUser.username}`;
        notificationTitle = 'Получен выговор';
        notificationMessage = `Вам выдано ${amount} выговор(а). Причина: ${reason}`;
        break;

      case 'vig':
        const newVigs = Math.min(targetUser.vigs + amount, MAX_VIGS);
        updates = { vigs: newVigs };
        logMessage = `Выдано ${amount} предупреждений(я) пользователю ${targetUser.username}`;
        notificationTitle = 'Получено предупреждение';
        notificationMessage = `Вам выдано ${amount} предупреждений(я). Причина: ${reason}`;
        break;

      case 'ball':
        updates = { balls: targetUser.balls + amount };
        logMessage = `Выдано ${amount} баллов пользователю ${targetUser.username}`;
        notificationTitle = 'Получены баллы';
        notificationMessage = `Вам начислено ${amount} баллов. Причина: ${reason}`;
        break;

      case 'ban':
        const banUntil = new Date();
        banUntil.setDate(banUntil.getDate() + banDays);
        updates = { 
          is_banned: true, 
          ban_reason: reason,
          ban_until: banUntil.toISOString()
        };
        logMessage = `Пользователь ${targetUser.username} заблокирован на ${banDays} дней`;
        notificationTitle = 'Аккаунт заблокирован';
        notificationMessage = `Ваш аккаунт заблокирован на ${banDays} дней. Причина: ${reason}`;
        break;

      case 'unban':
        updates = { is_banned: false, ban_reason: undefined, ban_until: undefined };
        logMessage = `Пользователь ${targetUser.username} разблокирован`;
        notificationTitle = 'Аккаунт разблокирован';
        notificationMessage = 'Ваш аккаунт разблокирован';
        break;

      case 'reset':
        updates = { warns: 0, vigs: 0, balls: 0, position: 'Пользователь' };
        logMessage = `Статистика пользователя ${targetUser.username} обнулена`;
        notificationTitle = 'Статистика обнулена';
        notificationMessage = `Ваша статистика обнулена. Причина: ${reason}`;
        break;

      case 'position':
        updates = { position: selectedPosition };
        logMessage = `Пользователю ${targetUser.username} назначена должность: ${selectedPosition}`;
        notificationTitle = 'Изменена должность';
        notificationMessage = `Вам назначена должность: ${selectedPosition}`;
        break;

      case 'level':
        const newLevel = parseInt(selectedLevel);
        updates = { lvl: newLevel as any };
        logMessage = `Пользователю ${targetUser.username} изменен уровень доступа на: ${newLevel}`;
        notificationTitle = 'Изменен уровень доступа';
        notificationMessage = `Вам назначен уровень доступа: ${newLevel}`;
        break;
    }

    // Применяем обновления
    updateUser(targetUser.id, updates);

    // Проверяем конвертацию предупреждений в выговоры
    if (actionModal.type === 'vig') {
      const userAfterUpdate = getUserById(targetUser.id);
      if (userAfterUpdate) {
        processVigConversion(userAfterUpdate);
      }
    }

    // Создаем лог
    createLog({
      type: actionModal.type === 'ban' || actionModal.type === 'unban' ? 'ban' : 'update',
      user_id: currentUser.id,
      username: currentUser.username,
      target_id: targetUser.id,
      target_username: targetUser.username,
      message: logMessage,
      details: { reason, amount, banDays }
    });

    // Создаем уведомление
    createNotification({
      user_id: targetUser.id,
      type: actionModal.type === 'ban' ? 'ban' : actionModal.type === 'warn' ? 'warn' : actionModal.type === 'vig' ? 'vig' : 'system',
      title: notificationTitle,
      message: notificationMessage,
      data: { reason, amount, admin: currentUser.username }
    });

    broadcast('user_updated', { userId: targetUser.id, updates });

    setActionModal({ isOpen: false, type: null, user: null });
    setReason('');
    setAmount(1);
    setSelectedPosition('');
    setBanDays(1);
    refresh();
  };

  const openActionModal = (type: ActionModalState['type'], user: User) => {
    setActionModal({ isOpen: true, type, user });
    setReason('');
    setAmount(1);
    setSelectedPosition(user.position);
    setSelectedLevel(user.lvl.toString());
    setBanDays(1);
  };

  const canManageUser = (targetUser: User): boolean => {
    return currentUser.lvl > targetUser.lvl;
  };

  const renderActionModal = () => {
    if (!actionModal.isOpen || !actionModal.user) return null;

    const titles: Record<string, string> = {
      warn: 'Выдать выговор',
      vig: 'Выдать предупреждение',
      ball: 'Выдать баллы',
      ban: 'Заблокировать пользователя',
      unban: 'Разблокировать пользователя',
      reset: 'Обнулить статистику',
      position: 'Изменить должность',
      level: 'Изменить уровень доступа'
    };

    return (
      <Dialog open={actionModal.isOpen} onOpenChange={(open) => !open && setActionModal({ isOpen: false, type: null, user: null })}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">{titles[actionModal.type || '']}</DialogTitle>
            <DialogDescription className="text-white/60">
              {actionModal.user.display_name} (@{actionModal.user.username})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {(actionModal.type === 'warn' || actionModal.type === 'vig' || actionModal.type === 'ball') && (
              <div className="space-y-2">
                <span className="text-sm text-white/80">Количество</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setAmount(Math.max(1, amount - 1))}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-20 text-center bg-white/5 border-white/10"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setAmount(amount + 1)}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {actionModal.type === 'ban' && (
              <div className="space-y-2">
                <span className="text-sm text-white/80">Длительность (дней)</span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setBanDays(Math.max(1, banDays - 1))}
                  >
                    <Minus className="w-4 h-4" />
                  </Button>
                  <Input
                    type="number"
                    value={banDays}
                    onChange={(e) => setBanDays(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-20 text-center bg-white/5 border-white/10"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setBanDays(banDays + 1)}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {actionModal.type === 'position' && (
              <div className="space-y-2">
                <span className="text-sm text-white/80">Должность</span>
                <Select value={selectedPosition} onValueChange={setSelectedPosition}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue placeholder="Выберите должность" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/10">
                    {POSITIONS.filter(p => p.minLevel <= currentUser.lvl).map(pos => (
                      <SelectItem key={pos.id} value={pos.name}>
                        {pos.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {actionModal.type === 'level' && (
              <div className="space-y-2">
                <span className="text-sm text-white/80">Уровень доступа</span>
                <Select value={selectedLevel} onValueChange={setSelectedLevel}>
                  <SelectTrigger className="bg-white/5 border-white/10">
                    <SelectValue placeholder="Выберите уровень" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-white/10">
                    {[0, 1, 2, 3, 4, 5].map(lvl => (
                      <SelectItem key={lvl} value={lvl.toString()}>
                        Уровень {lvl} - {getRankName(lvl)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-sm text-white/80">
                Причина {actionModal.type !== 'unban' && actionModal.type !== 'level' && <span className="text-red-400">*</span>}
              </span>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Укажите причину..."
                className="bg-white/5 border-white/10 resize-none"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setActionModal({ isOpen: false, type: null, user: null })}
            >
              Отмена
            </Button>
            <Button
              onClick={handleAction}
              disabled={!reason && actionModal.type !== 'unban' && actionModal.type !== 'level'}
              variant={actionModal.type === 'ban' || actionModal.type === 'reset' ? 'destructive' : 'default'}
            >
              Подтвердить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Управление</h1>
        </div>
        <Button variant="outline" onClick={refresh} className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Обновить
        </Button>
      </div>

      {/* Search and Filters */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <Input
                placeholder="Поиск..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                className="pl-10 bg-white/5 border-white/10"
              />
              
              {/* Autocomplete suggestions */}
              <AnimatePresence>
                {showSuggestions && searchSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-white/10 rounded-lg overflow-hidden z-50"
                  >
                    {searchSuggestions.map(user => (
                      <button
                        key={user.id}
                        className="w-full px-4 py-2 text-left hover:bg-white/10 flex items-center gap-3"
                        onClick={() => {
                          setSearchQuery(user.username);
                          setShowSuggestions(false);
                        }}
                      >
                        <img 
                          src={user.avatar_url} 
                          alt={user.display_name}
                          className="w-8 h-8 rounded-full"
                        />
                        <div>
                          <span className="text-white" style={{ color: getUsernameColor(user.lvl) }}>{user.display_name}</span>
                          <span className="text-white/40 text-sm ml-2">@{user.username}</span>
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <Select value={filterLevel} onValueChange={setFilterLevel}>
              <SelectTrigger className="w-40 bg-white/5 border-white/10">
                <span className="mr-2">Уровень</span>
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-white/10">
                <SelectItem value="all">Все</SelectItem>
                {[0, 1, 2, 3, 4, 5, 6].map(lvl => (
                  <SelectItem key={lvl} value={lvl.toString()}>
                    {lvl} - {getRankName(lvl)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users List */}
      <div className="grid gap-3">
        <AnimatePresence>
          {filteredUsers.map((user) => {
            const levelColors = LEVEL_COLORS[user.lvl] || LEVEL_COLORS[0];
            const canManage = canManageUser(user);
            
            return (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card className={`bg-white/5 border-white/10 ${user.is_banned ? 'opacity-60' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div 
                        className="relative w-12 h-12 rounded-xl overflow-hidden"
                        style={{ boxShadow: levelColors.glow }}
                      >
                        <img 
                          src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} 
                          alt={user.display_name}
                          className="w-full h-full object-cover"
                        />
                        {user.is_banned && (
                          <div className="absolute inset-0 bg-red-500/50 flex items-center justify-center">
                            <Ban className="w-6 h-6 text-white" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium" style={{ color: getUsernameColor(user.lvl) }}>{user.display_name}</span>
                          <span className="text-white/40 text-sm">@{user.username}</span>
                          <Badge 
                            variant="outline" 
                            className="text-xs"
                            style={{ borderColor: levelColors.color, color: levelColors.textColor }}
                          >
                            {getRankName(user.lvl)}
                          </Badge>
                          {user.is_banned && (
                            <Badge variant="destructive" className="text-xs">
                              Заблокирован
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm">
                          <span className="text-amber-400 flex items-center gap-1">
                            <Star className="w-3 h-3" />
                            {user.balls}
                          </span>
                          <span className="text-red-400 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            {user.warns}/{MAX_WARNS}
                          </span>
                          <span className="text-orange-400 flex items-center gap-1">
                            <Shield className="w-3 h-3" />
                            {user.vigs}/{MAX_VIGS}
                          </span>
                          <span className="text-white/40">{user.position}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      {canManage && (
                        <div className="flex items-center gap-1">
                          {hasPermission(currentUser, 'give_warns') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-400 hover:text-red-300 hover:bg-red-500/20"
                              onClick={() => openActionModal('warn', user)}
                              title="Выговор"
                            >
                              <AlertTriangle className="w-4 h-4" />
                            </Button>
                          )}
                          
                          {hasPermission(currentUser, 'give_vigs') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-orange-400 hover:text-orange-300 hover:bg-orange-500/20"
                              onClick={() => openActionModal('vig', user)}
                              title="Предупреждение"
                            >
                              <Shield className="w-4 h-4" />
                            </Button>
                          )}
                          
                          {hasPermission(currentUser, 'give_balls') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-amber-400 hover:text-amber-300 hover:bg-amber-500/20"
                              onClick={() => openActionModal('ball', user)}
                              title="Баллы"
                            >
                              <Star className="w-4 h-4" />
                            </Button>
                          )}
                          
                          {hasPermission(currentUser, 'ban_users') && (
                            user.is_banned ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-green-400 hover:text-green-300 hover:bg-green-500/20"
                                onClick={() => openActionModal('unban', user)}
                                title="Разблокировать"
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-400 hover:text-red-300 hover:bg-red-500/20"
                                onClick={() => openActionModal('ban', user)}
                                title="Заблокировать"
                              >
                                <Ban className="w-4 h-4" />
                              </Button>
                            )
                          )}
                          
                          {hasPermission(currentUser, 'change_positions') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-violet-400 hover:text-violet-300 hover:bg-violet-500/20"
                              onClick={() => openActionModal('position', user)}
                              title="Должность"
                            >
                              <Award className="w-4 h-4" />
                            </Button>
                          )}

                          {hasPermission(currentUser, 'manage_admins') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/20"
                              onClick={() => openActionModal('level', user)}
                              title="Уровень доступа"
                            >
                              <UserCog className="w-4 h-4" />
                            </Button>
                          )}
                          
                          {hasPermission(currentUser, 'delete_users') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-500 hover:text-red-400 hover:bg-red-500/20"
                              onClick={() => openActionModal('reset', user)}
                              title="Обнулить"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
        
        {filteredUsers.length === 0 && (
          <div className="text-center py-12 text-white/40">
            <span className="text-4xl mb-4 block">👤</span>
            <p>Не найдено</p>
          </div>
        )}
      </div>

      {renderActionModal()}
    </div>
  );
}
