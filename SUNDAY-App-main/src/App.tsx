import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, Users, MessageCircle, Ticket, 
  ScrollText, Gamepad2, Trophy, Shield, LogOut, 
  Menu, Sparkles, RefreshCw, Search, ShoppingBag, 
  Mail, Bell
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import AuthPanel from '@/components/AuthPanel';
import UserProfile from '@/components/UserProfile';
import NotificationBell from '@/components/NotificationBell';
import OwnerPanel from '@/components/OwnerPanel';
import TicketsPanel from '@/components/TicketsPanel';
import GroupsPanel from '@/components/GroupsPanel';
import RatingPanel from '@/components/RatingPanel';
import LogsPanel from '@/components/LogsPanel';
import ControlPanel from '@/components/ControlPanel';
import ShopPanel from '@/components/ShopPanel';
import MessagesPanel from '@/components/MessagesPanel';
import type { User } from '@/types';
import { LEVEL_COLORS, getRankName, canAccess, getUsernameColor } from '@/types';
import { useCurrentUser, getUsers, initDatabase } from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import './App.css';

type TabType = 'dashboard' | 'users' | 'groups' | 'tickets' | 'logs' | 'control' | 'rating' | 'owner' | 'shop' | 'messages';

interface NavItem {
  id: TabType;
  label: string;
  icon: React.ElementType;
  minLevel: number;
  badge?: (userId: number) => number;
}

// Dashboard View
function DashboardView({ 
  users, 
  currentUser, 
  onNavigate 
}: { 
  users: User[]; 
  currentUser: User | null; 
  onNavigate: (tab: TabType) => void;
}) {
  const onlineUsers = users.filter(u => u.is_online);
  const recentUsers = users.slice(-5).reverse();
  
  const stats = [
    { label: 'Всего', value: users.length, icon: Users, color: 'from-violet-500 to-fuchsia-500', onClick: () => onNavigate('users') },
    { label: 'Онлайн', value: onlineUsers.length, icon: Users, color: 'from-emerald-500 to-green-500', onClick: () => {} },
    { label: 'Уровень', value: currentUser?.lvl || 0, icon: Trophy, color: 'from-amber-500 to-orange-500', onClick: () => onNavigate('rating') },
    { label: 'Баллы', value: currentUser?.balls || 0, icon: Sparkles, color: 'from-cyan-500 to-blue-500', onClick: () => onNavigate('shop') }
  ];

  const quickActions = [
    { label: 'Тикет', icon: Ticket, onClick: () => onNavigate('tickets'), color: 'from-pink-500 to-rose-500' },
    { label: 'Группы', icon: MessageCircle, onClick: () => onNavigate('groups'), color: 'from-violet-500 to-purple-500' },
    { label: 'Магазин', icon: ShoppingBag, onClick: () => onNavigate('shop'), color: 'from-amber-500 to-yellow-500' },
    { label: 'Сообщения', icon: Mail, onClick: () => onNavigate('messages'), color: 'from-cyan-500 to-teal-500' }
  ].filter(action => {
    if (action.label === 'Тикет') return true;
    if (action.label === 'Сообщения') return true;
    return currentUser && canAccess(currentUser, action.label.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl p-8"
        style={{ 
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3), rgba(236, 72, 153, 0.3))',
          boxShadow: '0 8px 32px rgba(139, 92, 246, 0.3)'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-violet-500/20 to-fuchsia-500/20" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-fuchsia-500/20 rounded-full blur-3xl" />
        <div className="relative z-10">
          <motion.h1 
            className="text-4xl font-bold mb-2"
            style={{ color: getUsernameColor(currentUser?.lvl || 0), textShadow: LEVEL_COLORS[currentUser?.lvl || 0].glow }}
          >
            {currentUser?.display_name}
          </motion.h1>
          <p className="text-white/60 text-lg">
            {getRankName(currentUser?.lvl || 0)}
          </p>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={stat.onClick}
            className="cursor-pointer group"
          >
            <div className="relative overflow-hidden rounded-2xl p-5 bg-white/5 border border-white/10 hover:bg-white/10 transition-all hover:scale-105">
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-0 group-hover:opacity-20 transition-opacity`} />
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <p className="text-3xl font-bold text-white">{stat.value}</p>
              <p className="text-sm text-white/50">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <h2 className="text-xl font-semibold text-white mb-4">Быстрые действия</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action) => (
              <Button
                key={action.label}
                variant="outline"
                className="h-auto py-5 justify-start gap-4 border-white/10 hover:bg-white/10 hover:border-white/20 transition-all rounded-xl"
                onClick={action.onClick}
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${action.color} flex items-center justify-center`}>
                  <action.icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-white font-medium">{action.label}</span>
              </Button>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
          <h2 className="text-xl font-semibold text-white mb-4">Новые пользователи</h2>
          <div className="space-y-2">
            {recentUsers.length === 0 ? (
              <p className="text-white/40 text-center py-4">Нет новых пользователей</p>
            ) : (
              recentUsers.map((user, idx) => (
                <motion.div
                  key={user.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + idx * 0.1 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <div className="relative">
                    <img 
                      src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                      alt={user.display_name}
                      className="w-10 h-10 rounded-full"
                    />
                    {user.is_online && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-medium" style={{ color: getUsernameColor(user.lvl) }}>{user.display_name}</p>
                    <p className="text-xs text-white/50">{getRankName(user.lvl)}</p>
                  </div>
                  <Badge variant="outline" className="text-xs border-white/20">
                    {new Date(user.joined_at).toLocaleDateString('ru-RU')}
                  </Badge>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// Users View
function UsersView({ users, currentUser }: { users: User[]; currentUser: User | null }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('all');

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.vk_id.toString().includes(searchQuery);
    const matchesLevel = filterLevel === 'all' || user.lvl === parseInt(filterLevel);
    return matchesSearch && matchesLevel;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
          <Input
            placeholder="Поиск пользователей..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 bg-white/5 border-white/10 rounded-xl text-white placeholder:text-white/40"
          />
        </div>
        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value)}
          className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white h-12"
        >
          <option value="all">Все уровни</option>
          {[0, 1, 2, 3, 4, 5, 6].map(lvl => (
            <option key={lvl} value={lvl}>Уровень {lvl}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-3">
        <AnimatePresence>
          {filteredUsers.map((user) => {
            const levelColors = LEVEL_COLORS[user.lvl] || LEVEL_COLORS[0];
            const isCurrentUser = currentUser?.id === user.id;

            return (
              <motion.div
                key={user.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`flex items-center gap-4 p-4 rounded-2xl ${
                  isCurrentUser ? 'bg-violet-500/20 border border-violet-500/50' : 'bg-white/5 hover:bg-white/10'
                } transition-all cursor-pointer`}
              >
                <div className="relative">
                  <img 
                    src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                    alt={user.display_name}
                    className="w-14 h-14 rounded-full"
                  />
                  {user.is_online && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-lg" style={{ color: getUsernameColor(user.lvl) }}>{user.display_name}</span>
                    <Badge 
                      variant="outline" 
                      className="text-xs"
                      style={{ borderColor: levelColors.color, color: levelColors.textColor }}
                    >
                      {getRankName(user.lvl)}
                    </Badge>
                    {isCurrentUser && (
                      <Badge className="text-xs bg-violet-500/50 text-white border-0">Вы</Badge>
                    )}
                  </div>
                  <p className="text-sm text-white/50">@{user.username}</p>
                </div>

                <div className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1 text-amber-400">
                    <Sparkles className="w-4 h-4" />
                    {user.balls}
                  </span>
                  <span className="flex items-center gap-1 text-red-400">
                    <Shield className="w-4 h-4" />
                    {user.warns}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filteredUsers.length === 0 && (
          <div className="text-center py-12 text-white/40">
            <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>Пользователи не найдены</p>
          </div>
        )}
      </div>
    </div>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const { user: currentUser, loading, refreshUser, logout } = useCurrentUser();
  const { subscribe } = useRealtimeSync();

  const forceRefresh = useCallback(() => {
    refreshUser();
    setUsers(getUsers());
    setRefreshKey(prev => prev + 1);
  }, [refreshUser]);

  useEffect(() => {
    initDatabase();
    
    const session = localStorage.getItem('sunday_app_current_session');
    if (session) {
      setIsAuthenticated(true);
      forceRefresh();
    }

    const unsubscribe = subscribe('*', forceRefresh);
    const interval = setInterval(() => setUsers(getUsers()), 500);

    return () => { unsubscribe(); clearInterval(interval); };
  }, [forceRefresh, subscribe]);

  const handleLogin = () => {
    setIsAuthenticated(true);
    forceRefresh();
  };

  const handleLogout = () => {
    logout();
    setIsAuthenticated(false);
    setActiveTab('dashboard');
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Главная', icon: LayoutDashboard, minLevel: 0 },
    { id: 'users', label: 'Пользователи', icon: Users, minLevel: 0 },
    { id: 'messages', label: 'Сообщения', icon: Mail, minLevel: 0 },
    { id: 'groups', label: 'Группы', icon: MessageCircle, minLevel: 0 },
    { id: 'tickets', label: 'Тикеты', icon: Ticket, minLevel: 0 },
    { id: 'shop', label: 'Магазин', icon: ShoppingBag, minLevel: 0 },
    { id: 'rating', label: 'Рейтинг', icon: Trophy, minLevel: 0 },
    { id: 'logs', label: 'Логи', icon: ScrollText, minLevel: 1 },
    { id: 'control', label: 'Управление', icon: Gamepad2, minLevel: 1 },
    { id: 'owner', label: 'Владелец', icon: Shield, minLevel: 6 },
  ];

  const visibleNavItems = navItems.filter(item => {
    if (!currentUser) return item.minLevel === 0;
    return currentUser.lvl >= item.minLevel;
  });

  const renderContent = () => {
    if (!currentUser) return null;

    switch (activeTab) {
      case 'dashboard':
        return <DashboardView users={users} currentUser={currentUser} onNavigate={setActiveTab} />;
      case 'users':
        return <UsersView users={users} currentUser={currentUser} />;
      case 'groups':
        return <GroupsPanel currentUser={currentUser} key={refreshKey} />;
      case 'tickets':
        return <TicketsPanel currentUser={currentUser} key={refreshKey} />;
      case 'logs':
        return <LogsPanel key={refreshKey} />;
      case 'control':
        return <ControlPanel currentUser={currentUser} key={refreshKey} />;
      case 'rating':
        return <RatingPanel currentUser={currentUser} key={refreshKey} />;
      case 'owner':
        return <OwnerPanel _currentUser={currentUser} key={refreshKey} />;
      case 'shop':
        return <ShopPanel currentUser={currentUser} key={refreshKey} />;
      case 'messages':
        return <MessagesPanel currentUser={currentUser} key={refreshKey} />;
      default:
        return <DashboardView users={users} currentUser={currentUser} onNavigate={setActiveTab} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-violet-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return (
      <div className="min-h-screen bg-slate-950">
        <AuthPanel onLogin={handleLogin} />
      </div>
    );
  }

  const userLevel = currentUser?.lvl || 0;
  const levelInfo = LEVEL_COLORS[userLevel] || LEVEL_COLORS[0];

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-slate-950 flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-72 flex-col bg-black/20 backdrop-blur-xl border-r border-white/5">
          {/* Logo */}
          <div className="p-6 border-b border-white/5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-violet-500/30">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl text-white">Sunday</h1>
                <p className="text-xs text-white/40">App</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <ScrollArea className="flex-1 p-4">
            <nav className="space-y-1">
              {visibleNavItems.map((item) => (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                        activeTab === item.id
                          ? 'bg-gradient-to-r from-violet-500/30 to-fuchsia-500/30 border border-violet-500/50 text-white shadow-lg shadow-violet-500/10'
                          : 'hover:bg-white/5 text-white/60 hover:text-white'
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                      {item.id === 'tickets' && currentUser.lvl >= 3 && (
                        <Badge variant="outline" className="ml-auto text-xs border-amber-500/50 text-amber-400">
                          <Bell className="w-3 h-3" />
                        </Badge>
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p>{item.label}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </nav>
          </ScrollArea>

          {/* User Info */}
          <div className="p-4 border-t border-white/5">
            <div className="flex items-center gap-3 mb-3">
              <div 
                className="w-12 h-12 rounded-full overflow-hidden"
                style={{ boxShadow: `0 0 0 2px ${levelInfo.color}` }}
              >
                <img 
                  src={currentUser?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.username}`}
                  alt={currentUser?.display_name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: getUsernameColor(userLevel) }}>
                  {currentUser?.display_name}
                </p>
                <p className="text-xs text-white/50">{getRankName(userLevel)}</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full gap-2 border-white/10 hover:bg-white/10 rounded-xl"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4" />
              Выйти
            </Button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="h-16 border-b border-white/5 flex items-center justify-between px-4 lg:px-6 bg-black/10 backdrop-blur-xl">
            <div className="flex items-center gap-4">
              <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
                <SheetTrigger asChild className="lg:hidden">
                  <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10">
                    <Menu className="w-5 h-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 bg-slate-900/95 backdrop-blur-xl border-white/5 p-0">
                  <div className="p-6 border-b border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h1 className="font-bold text-lg text-white">Sunday</h1>
                      </div>
                    </div>
                  </div>
                  <ScrollArea className="flex-1 p-4">
                    <nav className="space-y-1">
                      {visibleNavItems.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                            activeTab === item.id
                              ? 'bg-gradient-to-r from-violet-500/30 to-fuchsia-500/30 border border-violet-500/50 text-white'
                              : 'hover:bg-white/5 text-white/60 hover:text-white'
                          }`}
                        >
                          <item.icon className="w-5 h-5" />
                          <span className="font-medium">{item.label}</span>
                        </button>
                      ))}
                    </nav>
                  </ScrollArea>
                </SheetContent>
              </Sheet>

              <h2 className="text-lg font-semibold text-white">
                {visibleNavItems.find(item => item.id === activeTab)?.label}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={forceRefresh}
                className="text-white/60 hover:text-white hover:bg-white/10"
              >
                <RefreshCw className="w-5 h-5" />
              </Button>

              {currentUser && <NotificationBell userId={currentUser.id} />}

              <div className="hidden sm:block">
                {currentUser && <UserProfile user={currentUser} onLogout={handleLogout} />}
              </div>
            </div>
          </header>

          {/* Content */}
          <ScrollArea className="flex-1 p-4 lg:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </ScrollArea>
        </main>
      </div>
    </TooltipProvider>
  );
}

export default App;
