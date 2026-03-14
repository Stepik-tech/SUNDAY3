import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { 
  ScrollText, Search, User, AlertTriangle, Star, 
  Shield, Ban, Plus, Minus, RefreshCw, ShoppingBag,
  MessageSquare, Ticket
} from 'lucide-react';
import { getLogs } from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

const logTypeIcons: Record<string, React.ElementType> = {
  login: User,
  logout: User,
  warn: AlertTriangle,
  vig: Shield,
  ball: Star,
  ban: Ban,
  unban: User,
  delete: Minus,
  create: Plus,
  update: RefreshCw,
  message: MessageSquare,
  ticket: Ticket,
  group: MessageSquare,
  rating: Star,
  purchase: ShoppingBag,
  pm: MessageSquare
};

const logTypeColors: Record<string, string> = {
  login: 'text-emerald-400',
  logout: 'text-gray-400',
  warn: 'text-red-400',
  vig: 'text-orange-400',
  ball: 'text-amber-400',
  ban: 'text-red-500',
  unban: 'text-emerald-400',
  delete: 'text-red-400',
  create: 'text-emerald-400',
  update: 'text-blue-400',
  message: 'text-violet-400',
  ticket: 'text-cyan-400',
  group: 'text-fuchsia-400',
  rating: 'text-amber-400',
  purchase: 'text-pink-400',
  pm: 'text-teal-400'
};

const logTypeLabels: Record<string, string> = {
  login: 'Вход',
  logout: 'Выход',
  warn: 'Выговор',
  vig: 'Предупреждение',
  ball: 'Баллы',
  ban: 'Блокировка',
  unban: 'Разблокировка',
  delete: 'Удаление',
  create: 'Создание',
  update: 'Обновление',
  message: 'Сообщение',
  ticket: 'Тикет',
  group: 'Группа',
  rating: 'Рейтинг',
  purchase: 'Покупка',
  pm: 'ЛС'
};

export default function LogsPanel() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterUser, setFilterUser] = useState('');
  const logs = getLogs();
  const { subscribe } = useRealtimeSync();

  // Обновление при изменении
  subscribe('*', () => {});

  const filteredLogs = useMemo(() => {
    let result = [...logs];

    // Фильтр по типу
    if (filterType !== 'all') {
      result = result.filter(log => log.type === filterType);
    }

    // Фильтр по пользователю
    if (filterUser.trim()) {
      const query = filterUser.toLowerCase();
      result = result.filter(log => 
        log.username.toLowerCase().includes(query) ||
        log.target_username?.toLowerCase().includes(query)
      );
    }

    // Фильтр по поиску
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(log => 
        log.message.toLowerCase().includes(query) ||
        log.username.toLowerCase().includes(query)
      );
    }

    return result.slice(0, 100); // Ограничиваем до 100 записей
  }, [logs, filterType, filterUser, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Логи</h1>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <Input
                placeholder="Поиск по тексту..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/5 border-white/10"
              />
            </div>
            
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-48 bg-white/5 border-white/10">
                <span>Тип</span>
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-white/10">
                <SelectItem value="all">Все типы</SelectItem>
                {Object.entries(logTypeLabels).map(([type, label]) => (
                  <SelectItem key={type} value={type}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <Input
              placeholder="Фильтр по пользователю..."
              value={filterUser}
              onChange={(e) => setFilterUser(e.target.value)}
              className="pl-10 bg-white/5 border-white/10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Logs List */}
      <ScrollArea className="h-[calc(100vh-20rem)]">
        <div className="space-y-2">
          <AnimatePresence>
            {filteredLogs.map((log, index) => {
              const Icon = logTypeIcons[log.type] || ScrollText;
              const colorClass = logTypeColors[log.type] || 'text-white';

              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.02 }}
                >
                  <Card className="bg-white/5 border-white/10 hover:bg-white/10 transition-colors">
                    <CardContent className="p-3">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg bg-white/5 ${colorClass}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <Badge variant="outline" className={`text-xs ${colorClass}`}>
                              {logTypeLabels[log.type] || log.type}
                            </Badge>
                            <span className="text-xs text-white/40">
                              {new Date(log.created_at).toLocaleString('ru-RU')}
                            </span>
                          </div>
                          <p className="text-white/80 text-sm">{log.message}</p>
                          {log.target_username && (
                            <p className="text-xs text-white/50 mt-1">
                              Цель: {log.target_username}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filteredLogs.length === 0 && (
            <div className="text-center py-12 text-white/40">
              <ScrollText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Логи не найдены</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
