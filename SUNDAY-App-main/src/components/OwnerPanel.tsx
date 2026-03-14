import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Shield, Crown, Users, Database, 
  Trash2, AlertTriangle, RefreshCw, Download, Upload,
  Lock, Unlock, ShoppingBag, MessageSquare, Eye, Settings
} from 'lucide-react';
import { 
  getUsers, getTickets, getGroups, getLogs, getNotifications, getRating,
  getPurchases, getPendingPurchases, completePurchase, saveUser, createLog,
  resetWeeklyRating, initDatabase, getConversations, getConversationMessages
} from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User, Purchase, PrivateConversation } from '@/types';
import { LEVEL_CONFIG, LEVEL_COLORS, getUsernameColor, getRankName } from '@/types';

interface OwnerPanelProps {
  _currentUser?: User;
}

export default function OwnerPanel(_props: OwnerPanelProps) {
  const [stats, setStats] = useState({
    users: 0,
    tickets: 0,
    groups: 0,
    logs: 0,
    notifications: 0,
    rating: 0,
    purchases: 0
  });
  const [users, setUsers] = useState<User[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [conversations, setConversations] = useState<PrivateConversation[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedConversation, setSelectedConversation] = useState<PrivateConversation | null>(null);
  const [isLevelDialogOpen, setIsLevelDialogOpen] = useState(false);
  const [isMessagesDialogOpen, setIsMessagesDialogOpen] = useState(false);
  const [newLevel, setNewLevel] = useState<string>('0');
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);
  const { broadcast } = useRealtimeSync();

  const loadStats = useCallback(() => {
    setStats({
      users: getUsers().length,
      tickets: getTickets().length,
      groups: getGroups().length,
      logs: getLogs().length,
      notifications: getNotifications().length,
      rating: getRating().length,
      purchases: getPendingPurchases().length
    });
    setUsers(getUsers());
    setPurchases(getPendingPurchases());
    setConversations(getConversations());
  }, []);

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 1000);
    return () => clearInterval(interval);
  }, [loadStats]);

  const handleChangeLevel = () => {
    if (!selectedUser) return;

    const updatedUser = { ...selectedUser, lvl: parseInt(newLevel) as any };
    saveUser(updatedUser);
    
    createLog({
      type: 'update',
      user_id: 0,
      username: 'System',
      target_id: selectedUser.id,
      target_username: selectedUser.username,
      message: `Уровень ${selectedUser.username} изменен на ${newLevel}`
    });
    
    broadcast('user_updated', { 
      userId: selectedUser.id, 
      updates: { lvl: parseInt(newLevel) } 
    });
    
    setIsLevelDialogOpen(false);
    setSelectedUser(null);
    loadStats();
  };

  const handleCompletePurchase = (purchaseId: number) => {
    completePurchase(purchaseId);
    broadcast('purchase_completed', { purchaseId });
    loadStats();
  };

  const handleResetSystem = () => {
    if (!confirm('ВНИМАНИЕ! Это действие удалит ВСЕ данные. Продолжить?')) return;
    const confirmText = prompt('Введите "DELETE" для подтверждения:');
    if (confirmText !== 'DELETE') return;

    localStorage.clear();
    initDatabase();
    broadcast('force_refresh', { type: 'system_reset' });
    loadStats();
  };

  const handleExportData = () => {
    const data = {
      users: getUsers(),
      tickets: getTickets(),
      groups: getGroups(),
      logs: getLogs(),
      notifications: getNotifications(),
      rating: getRating(),
      purchases: getPurchases(),
      exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sunday-app-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        
        if (data.users) localStorage.setItem('sunday_app_users', JSON.stringify(data.users));
        if (data.tickets) localStorage.setItem('sunday_app_tickets', JSON.stringify(data.tickets));
        if (data.groups) localStorage.setItem('sunday_app_groups', JSON.stringify(data.groups));
        if (data.logs) localStorage.setItem('sunday_app_logs', JSON.stringify(data.logs));
        if (data.notifications) localStorage.setItem('sunday_app_notifications', JSON.stringify(data.notifications));
        if (data.rating) localStorage.setItem('sunday_app_rating', JSON.stringify(data.rating));
        if (data.purchases) localStorage.setItem('sunday_app_purchases', JSON.stringify(data.purchases));

        broadcast('force_refresh', { type: 'data_imported' });
        loadStats();
        alert('Данные успешно импортированы!');
      } catch (error) {
        alert('Ошибка при импорте данных');
      }
    };
    reader.readAsText(file);
  };

  const statCards = [
    { label: 'Пользователи', value: stats.users, icon: Users, color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
    { label: 'Тикеты', value: stats.tickets, icon: Shield, color: 'text-cyan-400', bgColor: 'bg-cyan-500/20' },
    { label: 'Группы', value: stats.groups, icon: Database, color: 'text-fuchsia-400', bgColor: 'bg-fuchsia-500/20' },
    { label: 'Покупки', value: stats.purchases, icon: ShoppingBag, color: 'text-amber-400', bgColor: 'bg-amber-500/20' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Crown className="w-6 h-6 text-amber-400" />
            Панель владельца
          </h1>
          <p className="text-white/60">Управление системой</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportData} className="gap-2">
            <Download className="w-4 h-4" />
            Экспорт
          </Button>
          <label className="cursor-pointer">
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImportData}
            />
            <Button variant="outline" className="gap-2" asChild>
              <span>
                <Upload className="w-4 h-4" />
                Импорт
              </span>
            </Button>
          </label>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-4">
                <div className={`w-10 h-10 rounded-lg ${stat.bgColor} flex items-center justify-center mb-3`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-sm text-white/50">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="users">
        <TabsList className="bg-white/5">
          <TabsTrigger value="users" className="gap-2">
            <Users className="w-4 h-4" />
            Пользователи
          </TabsTrigger>
          <TabsTrigger value="purchases" className="gap-2">
            <ShoppingBag className="w-4 h-4" />
            Покупки
          </TabsTrigger>
          <TabsTrigger value="messages" className="gap-2">
            <MessageSquare className="w-4 h-4" />
            Сообщения
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-2">
            <Settings className="w-4 h-4" />
            Система
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-6">
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Управление пользователями</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-2">
                  {users.map((user) => {
                    const levelColors = LEVEL_COLORS[user.lvl] || LEVEL_COLORS[0];

                    return (
                      <motion.div
                        key={user.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-4 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <img 
                          src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                          alt={user.display_name}
                          className="w-10 h-10 rounded-full"
                        />

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium" style={{ color: getUsernameColor(user.lvl) }}>{user.display_name}</span>
                            <Badge 
                              variant="outline" 
                              className="text-xs"
                              style={{ borderColor: levelColors.color, color: levelColors.textColor }}
                            >
                              {getRankName(user.lvl)}
                            </Badge>
                            {user.is_banned && (
                              <Badge variant="destructive" className="text-xs">Заблокирован</Badge>
                            )}
                          </div>
                          <p className="text-xs text-white/50">@{user.username} • {user.position}</p>
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedUser(user);
                            setNewLevel(user.lvl.toString());
                            setIsLevelDialogOpen(true);
                          }}
                        >
                          Изменить уровень
                        </Button>
                      </motion.div>
                    );
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="purchases" className="mt-6">
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Ожидающие покупки</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-2">
                  <AnimatePresence>
                    {purchases.map((purchase) => (
                      <motion.div
                        key={purchase.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex items-center gap-4 p-3 rounded-lg bg-white/5"
                      >
                        <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                          <ShoppingBag className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium">{purchase.item_name}</p>
                          <p className="text-sm text-white/50">
                            {purchase.username} • {purchase.price} баллов
                          </p>
                          <p className="text-xs text-white/40">
                            {new Date(purchase.purchased_at).toLocaleString('ru-RU')}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleCompletePurchase(purchase.id)}
                        >
                          Подтвердить
                        </Button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  
                  {purchases.length === 0 && (
                    <div className="text-center py-8 text-white/40">
                      <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>Нет ожидающих покупок</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="messages" className="mt-6">
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Все переписки</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-2">
                  {conversations.map((conversation) => {
                    const messages = getConversationMessages(conversation.id);
                    const lastMessage = messages[messages.length - 1];
                    
                    return (
                      <motion.div
                        key={conversation.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-4 p-3 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"
                        onClick={() => {
                          setSelectedConversation(conversation);
                          setIsMessagesDialogOpen(true);
                        }}
                      >
                        <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
                          <MessageSquare className="w-5 h-5 text-violet-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium">Переписка #{conversation.id}</p>
                          <p className="text-sm text-white/50">
                            {messages.length} сообщений
                          </p>
                          {lastMessage && (
                            <p className="text-xs text-white/40 truncate">
                              {lastMessage.sender_name}: {lastMessage.text}
                            </p>
                          )}
                        </div>
                        <Eye className="w-4 h-4 text-white/40" />
                      </motion.div>
                    );
                  })}
                  
                  {conversations.length === 0 && (
                    <div className="text-center py-8 text-white/40">
                      <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>Нет переписок</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="mt-6">
          <div className="grid gap-4">
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-amber-400" />
                  Системные действия
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div>
                    <p className="font-medium text-white">Сброс рейтинга</p>
                    <p className="text-sm text-white/50">Обнулить еженедельный рейтинг</p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      resetWeeklyRating();
                      broadcast('rating_updated', { type: 'reset' });
                      loadStats();
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Сбросить
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
                  <div>
                    <p className="font-medium text-white">Техническое обслуживание</p>
                    <p className="text-sm text-white/50">Включить режим обслуживания</p>
                  </div>
                  <Button
                    variant={isMaintenanceMode ? 'default' : 'outline'}
                    onClick={() => setIsMaintenanceMode(!isMaintenanceMode)}
                  >
                    {isMaintenanceMode ? (
                      <><Unlock className="w-4 h-4 mr-2" /> Выключить</>
                    ) : (
                      <><Lock className="w-4 h-4 mr-2" /> Включить</>
                    )}
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <div>
                    <p className="font-medium text-red-400 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Полный сброс системы
                    </p>
                    <p className="text-sm text-white/50">Удалит ВСЕ данные безвозвратно</p>
                  </div>
                  <Button
                    variant="destructive"
                    onClick={handleResetSystem}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Сбросить
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Change Level Dialog */}
      <Dialog open={isLevelDialogOpen} onOpenChange={setIsLevelDialogOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Изменить уровень</DialogTitle>
            <DialogDescription className="text-white/60">
              Пользователь: {selectedUser?.display_name}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={newLevel} onValueChange={setNewLevel}>
              <SelectTrigger className="bg-white/5 border-white/10">
                <SelectValue placeholder="Выберите уровень" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-white/10">
                {LEVEL_CONFIG.map(config => (
                  <SelectItem key={config.level} value={config.level.toString()}>
                    Уровень {config.level} - {config.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLevelDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleChangeLevel}>
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Messages Dialog */}
      <Dialog open={isMessagesDialogOpen} onOpenChange={setIsMessagesDialogOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">Переписка #{selectedConversation?.id}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-96">
            <div className="space-y-3">
              {selectedConversation && getConversationMessages(selectedConversation.id).map((msg) => (
                <div 
                  key={msg.id} 
                  className={`p-3 rounded-lg ${
                    msg.sender_id === 0 ? 'bg-violet-500/20' : 'bg-white/5'
                  }`}
                >
                  <p className="text-sm text-white/60 mb-1">{msg.sender_name}</p>
                  <p className="text-white">{msg.text}</p>
                  <p className="text-xs text-white/40 mt-1">
                    {new Date(msg.created_at).toLocaleString('ru-RU')}
                  </p>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
