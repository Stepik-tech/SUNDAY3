import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { 
  Bell, Ticket, AlertTriangle, Shield, Star, 
  MessageSquare, Ban, Check, Info
} from 'lucide-react';
import { useNotifications, markNotificationAsRead, markAllNotificationsAsRead } from '@/hooks/useStorage';

interface NotificationBellProps {
  userId: number;
}

const notificationIcons: Record<string, typeof Bell> = {
  ticket: Ticket,
  warn: AlertTriangle,
  vig: Shield,
  ball: Star,
  ban: Ban,
  unban: Check,
  message: MessageSquare,
  system: Info,
  rating: Star
};

const notificationColors: Record<string, string> = {
  ticket: 'text-blue-400',
  warn: 'text-red-400',
  vig: 'text-orange-400',
  ball: 'text-amber-400',
  ban: 'text-red-500',
  unban: 'text-green-400',
  message: 'text-violet-400',
  system: 'text-cyan-400',
  rating: 'text-fuchsia-400'
};

export default function NotificationBell({ userId }: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, refresh } = useNotifications(userId);

  const handleMarkAsRead = (notificationId: number) => {
    markNotificationAsRead(notificationId);
    refresh();
  };

  const handleMarkAllAsRead = () => {
    markAllNotificationsAsRead(userId);
    refresh();
  };

  const formatTime = (date: string) => {
    const now = new Date();
    const notificationDate = new Date(date);
    const diff = now.getTime() - notificationDate.getTime();
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'только что';
    if (minutes < 60) return `${minutes} мин. назад`;
    if (hours < 24) return `${hours} ч. назад`;
    if (days < 7) return `${days} д. назад`;
    return notificationDate.toLocaleDateString('ru-RU');
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative hover:bg-white/10"
        >
          <Bell className="w-5 h-5 text-white/70" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-1 -right-1"
              >
                <Badge 
                  variant="destructive" 
                  className="h-5 min-w-5 flex items-center justify-center text-xs px-1"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
              </motion.div>
            )}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      
      <PopoverContent 
        className="w-80 p-0 bg-slate-900/95 backdrop-blur-xl border-white/10" 
        align="end"
      >
        <div className="flex items-center justify-between p-3 border-b border-white/10">
          <h3 className="font-medium text-white">Уведомления</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-white/60 hover:text-white hover:bg-white/10"
              onClick={handleMarkAllAsRead}
            >
              <Check className="w-3 h-3 mr-1" />
              Прочитать все
            </Button>
          )}
        </div>
        
        <ScrollArea className="h-80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-white/40">
              <Bell className="w-10 h-10 mb-2 opacity-50" />
              <p className="text-sm">Нет уведомлений</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              <AnimatePresence>
                {notifications.map((notification) => {
                  const Icon = notificationIcons[notification.type] || Bell;
                  const colorClass = notificationColors[notification.type] || 'text-white';
                  
                  return (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className={`p-3 hover:bg-white/5 transition-colors cursor-pointer ${
                        !notification.is_read ? 'bg-white/5' : ''
                      }`}
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      <div className="flex gap-3">
                        <div className={`mt-0.5 ${colorClass}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white">
                            {notification.title}
                          </p>
                          <p className="text-xs text-white/60 mt-0.5 line-clamp-2">
                            {notification.message}
                          </p>
                          <p className="text-xs text-white/40 mt-1">
                            {formatTime(notification.created_at)}
                          </p>
                        </div>
                        {!notification.is_read && (
                          <div className="w-2 h-2 rounded-full bg-violet-500 mt-1.5 flex-shrink-0" />
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>
        
        {notifications.length > 0 && (
          <div className="p-2 border-t border-white/10">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs text-white/60 hover:text-white hover:bg-white/10"
              onClick={() => setIsOpen(false)}
            >
              Показать все
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
