import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Trophy, Star, AlertTriangle, Shield, TrendingUp, 
  TrendingDown, Crown, Medal, Award, RefreshCw
} from 'lucide-react';
import { getUsers, getRating, updateRating, resetWeeklyRating } from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User, RatingEntry } from '@/types';
import { LEVEL_COLORS, getRankName, canAccess, getUsernameColor, RATING_REWARDS, calculateRatingPoints } from '@/types';

interface RatingPanelProps {
  currentUser?: User;
}

export default function RatingPanel({ currentUser }: RatingPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [rating, setRating] = useState<RatingEntry[]>([]);
  const [timeLeft, setTimeLeft] = useState('');
  const [activeTab, setActiveTab] = useState('users');
  const { subscribe, broadcast } = useRealtimeSync();

  // Загрузка данных с пересчетом рейтинга
  const loadData = useCallback(() => {
    const allUsers = getUsers();
    setUsers(allUsers);

    // Пересчитываем рейтинг для всех пользователей
    // +1 за балл, -30 за выговор, -15 за предупреждение
    allUsers.forEach(user => {
      const points = calculateRatingPoints(user);
      const existing = getRating().find(r => r.user_id === user.id);
      
      updateRating({
        user_id: user.id,
        username: user.username,
        avatar_url: user.avatar_url,
        lvl: user.lvl,
        rank: user.rank,
        points,
        balls: user.balls,
        warns: user.warns,
        vigs: user.vigs,
        messages_sent: existing?.messages_sent || 0,
        week_start: existing?.week_start || new Date().toISOString(),
        last_updated: new Date().toISOString()
      });
    });

    // Сортируем по очкам (убывание)
    setRating(getRating().sort((a, b) => b.points - a.points));
  }, []);

  useEffect(() => {
    loadData();
    
    const unsubscribe = subscribe('*', () => {
      loadData();
    });

    const interval = setInterval(loadData, 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [loadData, subscribe]);

  // Таймер до сброса (воскресенье 00:00)
  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const nextSunday = new Date(now);
      nextSunday.setDate(now.getDate() + (7 - now.getDay()) % 7);
      nextSunday.setHours(0, 0, 0, 0);
      
      if (nextSunday <= now) {
        nextSunday.setDate(nextSunday.getDate() + 7);
      }

      const diff = nextSunday.getTime() - now.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      setTimeLeft(`${days}д ${hours}ч ${minutes}м`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, []);

  // Проверка и сброс рейтинга
  useEffect(() => {
    const checkReset = () => {
      const weekStart = localStorage.getItem('sunday_app_week_start');
      if (weekStart) {
        const start = new Date(weekStart);
        const now = new Date();
        const diffDays = (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
        
        if (diffDays >= 7) {
          resetWeeklyRating();
          broadcast('rating_updated', { type: 'reset' });
          loadData();
        }
      }
    };

    checkReset();
    const interval = setInterval(checkReset, 60000);
    return () => clearInterval(interval);
  }, [broadcast, loadData]);

  // Фильтрация рейтинга
  const userRating = useMemo(() => {
    return rating.filter(r => {
      const user = users.find(u => u.id === r.user_id);
      return user && user.lvl < 4;
    });
  }, [rating, users]);

  const adminRating = useMemo(() => {
    return rating.filter(r => {
      const user = users.find(u => u.id === r.user_id);
      return user && user.lvl >= 4;
    });
  }, [rating, users]);

  // Топ 3
  const topThree = userRating.slice(0, 3);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-amber-400" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 3:
        return <Award className="w-6 h-6 text-amber-600" />;
      default:
        return <span className="w-6 h-6 flex items-center justify-center text-white/60 font-medium">{rank}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Рейтинг</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm text-white/50">Сброс через</p>
            <p className="text-lg font-mono text-violet-400">{timeLeft}</p>
          </div>
          <Button variant="outline" onClick={loadData} className="gap-2">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length >= 3 && (
        <div className="relative h-48 flex items-end justify-center gap-4 mb-8">
          {/* 2nd Place */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 p-0.5 mb-2">
              <img 
                src={topThree[1]?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${topThree[1]?.username}`}
                alt={topThree[1]?.username}
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <div className="w-24 h-24 bg-gradient-to-t from-gray-500/30 to-gray-400/30 rounded-t-lg flex items-center justify-center">
              <Medal className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-white font-medium text-sm mt-1">{topThree[1]?.username}</p>
            <p className="text-amber-400 text-sm">{topThree[1]?.points}</p>
            <p className="text-xs text-emerald-400">+{RATING_REWARDS.second} баллов</p>
          </motion.div>

          {/* 1st Place */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0 }}
            className="flex flex-col items-center -mt-8"
          >
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 p-1 mb-2 shadow-lg shadow-amber-500/30">
              <img 
                src={topThree[0]?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${topThree[0]?.username}`}
                alt={topThree[0]?.username}
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <div className="w-28 h-32 bg-gradient-to-t from-amber-500/30 to-amber-400/30 rounded-t-lg flex items-center justify-center">
              <Crown className="w-10 h-10 text-amber-400" />
            </div>
            <p className="text-white font-medium">{topThree[0]?.username}</p>
            <p className="text-amber-400">{topThree[0]?.points}</p>
            <p className="text-xs text-emerald-400">+{RATING_REWARDS.first} баллов</p>
          </motion.div>

          {/* 3rd Place */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-600 to-amber-700 p-0.5 mb-2">
              <img 
                src={topThree[2]?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${topThree[2]?.username}`}
                alt={topThree[2]?.username}
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <div className="w-24 h-16 bg-gradient-to-t from-amber-700/30 to-amber-600/30 rounded-t-lg flex items-center justify-center">
              <Award className="w-8 h-8 text-amber-600" />
            </div>
            <p className="text-white font-medium text-sm mt-1">{topThree[2]?.username}</p>
            <p className="text-amber-400 text-sm">{topThree[2]?.points}</p>
            <p className="text-xs text-emerald-400">+{RATING_REWARDS.third} баллов</p>
          </motion.div>
        </div>
      )}

      {/* Rating Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white/5">
          <TabsTrigger value="users" className="gap-2">
            <Trophy className="w-4 h-4" />
            Пользователи
          </TabsTrigger>
          {currentUser && canAccess(currentUser, 'owner') && (
            <TabsTrigger value="admins" className="gap-2">
              <Shield className="w-4 h-4" />
              Администрация
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="users" className="mt-6">
          <Card className="bg-white/5 border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                Топ пользователей
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                <div className="space-y-2">
                  <AnimatePresence>
                    {userRating.map((entry, index) => {
                      const user = users.find(u => u.id === entry.user_id);
                      if (!user) return null;

                      const levelColors = LEVEL_COLORS[user.lvl] || LEVEL_COLORS[0];
                      const isCurrentUser = currentUser?.id === user.id;

                      return (
                        <motion.div
                          key={entry.user_id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          transition={{ delay: index * 0.03 }}
                          className={`flex items-center gap-4 p-3 rounded-lg ${
                            isCurrentUser ? 'bg-violet-500/20 border border-violet-500/50' : 'bg-white/5 hover:bg-white/10'
                          } transition-colors`}
                        >
                          <div className="w-8 flex justify-center">
                            {getRankIcon(index + 1)}
                          </div>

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
                            </div>
                            <div className="flex items-center gap-3 text-xs text-white/50">
                              <span className="flex items-center gap-1">
                                <Star className="w-3 h-3 text-amber-400" />
                                {entry.balls}
                              </span>
                              <span className="flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 text-red-400" />
                                {entry.warns}
                              </span>
                              <span className="flex items-center gap-1">
                                <Shield className="w-3 h-3 text-orange-400" />
                                {entry.vigs}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="text-lg font-bold text-amber-400">{entry.points}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {currentUser && canAccess(currentUser, 'owner') && (
          <TabsContent value="admins" className="mt-6">
            <Card className="bg-white/5 border-white/10">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-violet-400" />
                  Администрация
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {adminRating.map((entry, index) => {
                      const user = users.find(u => u.id === entry.user_id);
                      if (!user) return null;

                      const levelColors = LEVEL_COLORS[user.lvl] || LEVEL_COLORS[0];

                      return (
                        <motion.div
                          key={entry.user_id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          transition={{ delay: index * 0.03 }}
                          className="flex items-center gap-4 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                        >
                          <div className="w-8 flex justify-center">
                            {getRankIcon(index + 1)}
                          </div>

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
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="text-lg font-bold text-violet-400">{entry.points}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Rating Info */}
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2 text-emerald-400">
              <TrendingUp className="w-4 h-4" />
              <span>+1 за каждый балл</span>
            </div>
            <div className="flex items-center gap-2 text-red-400">
              <TrendingDown className="w-4 h-4" />
              <span>-30 за каждый выговор</span>
            </div>
            <div className="flex items-center gap-2 text-orange-400">
              <TrendingDown className="w-4 h-4" />
              <span>-15 за каждое предупреждение</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
