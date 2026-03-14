import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  User, Camera, Edit2, Check, X, Shield, 
  Sparkles, AlertTriangle, Crown, Eye,
  MessageSquare
} from 'lucide-react';
import { saveUser, createLog } from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User as UserType } from '@/types';
import { LEVEL_COLORS, getRankName, getUserPermissions, getPermissionLabel, canAccess } from '@/types';

interface UserProfileProps {
  user: UserType;
  onLogout: () => void;
}

export default function UserProfile({ user, onLogout }: UserProfileProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('info');
  const [isEditing, setIsEditing] = useState(false);
  const [editedUser, setEditedUser] = useState(user);
  const [avatarPreview, setAvatarPreview] = useState(user.avatar_url);
  const [bannerPreview, setBannerPreview] = useState(user.banner_url);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { broadcast } = useRealtimeSync();

  const levelColors = LEVEL_COLORS[user.lvl] || LEVEL_COLORS[0];
  const permissions = getUserPermissions(user);

  const handleSave = () => {
    const updatedUser = { 
      ...user, 
      display_name: editedUser.display_name,
      description: editedUser.description,
      avatar_url: avatarPreview,
      banner_url: bannerPreview
    };
    
    saveUser(updatedUser);
    broadcast('user_updated', { userId: user.id, updates: updatedUser });
    
    createLog({
      type: 'update',
      user_id: user.id,
      username: user.username,
      message: `${user.username} обновил профиль`
    });
    
    setIsEditing(false);
    setIsOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'banner') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (type === 'avatar') {
        setAvatarPreview(result);
      } else {
        setBannerPreview(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleGhostMode = () => {
    const updated = { ...user, is_ghost_mode: !user.is_ghost_mode };
    saveUser(updated);
    broadcast('user_updated', { userId: user.id, updates: updated });
  };

  const togglePmClosed = () => {
    const updated = { ...user, is_pm_closed: !user.is_pm_closed };
    saveUser(updated);
    broadcast('user_updated', { userId: user.id, updates: updated });
  };

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(true)}
        className="relative"
      >
        <img 
          src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
          alt={user.display_name}
          className="w-8 h-8 rounded-full"
          style={{ boxShadow: `0 0 0 2px ${levelColors.color}` }}
        />
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl bg-slate-900/95 backdrop-blur-xl border-white/10 p-0 overflow-hidden">
          {/* Banner */}
          <div className="relative h-32 overflow-hidden">
            {bannerPreview ? (
              <img src={bannerPreview} alt="Banner" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-violet-500/30 to-fuchsia-500/30" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
            
            {isEditing && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute top-4 right-4 p-2 bg-black/50 rounded-lg hover:bg-black/70 transition-colors"
              >
                <Camera className="w-4 h-4 text-white" />
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e, 'banner')}
            />
          </div>

          {/* Avatar */}
          <div className="relative px-6 -mt-12 mb-4">
            <div className="relative inline-block">
              <img 
                src={avatarPreview || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                alt={user.display_name}
                className="w-24 h-24 rounded-full border-4 border-slate-900"
                style={{ boxShadow: levelColors.glow }}
              />
              {isEditing && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-2 bg-violet-500 rounded-full hover:bg-violet-600 transition-colors"
                >
                  <Camera className="w-4 h-4 text-white" />
                </button>
              )}
            </div>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e, 'avatar')}
            />
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="px-6">
            <TabsList className="bg-white/5">
              <TabsTrigger value="info">Информация</TabsTrigger>
              <TabsTrigger value="permissions">Разрешения</TabsTrigger>
              {user.lvl === 6 && <TabsTrigger value="settings">Настройки</TabsTrigger>}
            </TabsList>

            <TabsContent value="info" className="space-y-4 pb-6">
              {isEditing ? (
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-white/60">Отображаемое имя</label>
                    <input
                      type="text"
                      value={editedUser.display_name}
                      onChange={(e) => setEditedUser({ ...editedUser, display_name: e.target.value })}
                      className="w-full mt-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-white/60">Описание</label>
                    <textarea
                      value={editedUser.description}
                      onChange={(e) => setEditedUser({ ...editedUser, description: e.target.value })}
                      className="w-full mt-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white resize-none"
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleSave} className="flex-1">
                      <Check className="w-4 h-4 mr-2" />
                      Сохранить
                    </Button>
                    <Button variant="outline" onClick={() => setIsEditing(false)}>
                      <X className="w-4 h-4 mr-2" />
                      Отмена
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold" style={{ color: levelColors.textColor }}>
                        {user.display_name}
                      </h2>
                      <p className="text-white/50">@{user.username}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                      <Edit2 className="w-4 h-4 mr-2" />
                      Редактировать
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge 
                      variant="outline" 
                      style={{ borderColor: levelColors.color, color: levelColors.textColor }}
                    >
                      <Crown className="w-3 h-3 mr-1" />
                      {getRankName(user.lvl)}
                    </Badge>
                    <Badge variant="outline" className="text-white/60">
                      {user.position}
                    </Badge>
                  </div>

                  {user.description && (
                    <p className="text-white/70">{user.description}</p>
                  )}

                  <div className="grid grid-cols-3 gap-4">
                    <Card className="bg-white/5 border-white/10">
                      <CardContent className="p-4 text-center">
                        <Sparkles className="w-6 h-6 mx-auto mb-2 text-amber-400" />
                        <p className="text-2xl font-bold text-white">{user.balls}</p>
                        <p className="text-xs text-white/50">Баллы</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-white/5 border-white/10">
                      <CardContent className="p-4 text-center">
                        <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-red-400" />
                        <p className="text-2xl font-bold text-white">{user.warns}</p>
                        <p className="text-xs text-white/50">Выговоры</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-white/5 border-white/10">
                      <CardContent className="p-4 text-center">
                        <Shield className="w-6 h-6 mx-auto mb-2 text-orange-400" />
                        <p className="text-2xl font-bold text-white">{user.vigs}</p>
                        <p className="text-xs text-white/50">Предупр.</p>
                      </CardContent>
                    </Card>
                  </div>

                  <Button variant="destructive" onClick={onLogout} className="w-full">
                    <User className="w-4 h-4 mr-2" />
                    Выйти
                  </Button>
                </>
              )}
            </TabsContent>

            <TabsContent value="permissions" className="pb-6">
              <h3 className="text-lg font-semibold text-white mb-4">Ваши разрешения</h3>
              <ScrollArea className="h-64">
                <div className="space-y-2">
                  {permissions.map((permission) => (
                    <div 
                      key={permission}
                      className="flex items-center gap-3 p-3 rounded-lg bg-white/5"
                    >
                      <Check className="w-5 h-5 text-emerald-400" />
                      <span className="text-white">{getPermissionLabel(permission)}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <div className="mt-4 p-4 rounded-lg bg-violet-500/10 border border-violet-500/30">
                <h4 className="font-medium text-violet-400 mb-2">Доступ к разделам</h4>
                <div className="flex flex-wrap gap-2">
                  {['dashboard', 'profile', 'tickets', 'users', 'groups', 'shop', 'messages', 'rating', 'logs', 'control', 'owner'].map(section => {
                    const hasAccess = canAccess(user, section);
                    return (
                      <Badge 
                        key={section}
                        variant={hasAccess ? 'default' : 'outline'}
                        className={hasAccess ? 'bg-violet-500' : 'opacity-50'}
                      >
                        {section}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            </TabsContent>

            {user.lvl === 6 && (
              <TabsContent value="settings" className="pb-6 space-y-4">
                <h3 className="text-lg font-semibold text-white mb-4">Настройки владельца</h3>
                
                <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
                  <div className="flex items-center gap-3">
                    <Eye className="w-5 h-5 text-white/60" />
                    <div>
                      <p className="text-white font-medium">Режим призрака</p>
                      <p className="text-sm text-white/50">Скрыть статус онлайн и прочтения</p>
                    </div>
                  </div>
                  <Button
                    variant={user.is_ghost_mode ? 'default' : 'outline'}
                    size="sm"
                    onClick={toggleGhostMode}
                  >
                    {user.is_ghost_mode ? 'Включен' : 'Выключен'}
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-5 h-5 text-white/60" />
                    <div>
                      <p className="text-white font-medium">Личные сообщения</p>
                      <p className="text-sm text-white/50">Закрыть ЛС для всех</p>
                    </div>
                  </div>
                  <Button
                    variant={user.is_pm_closed ? 'destructive' : 'outline'}
                    size="sm"
                    onClick={togglePmClosed}
                  >
                    {user.is_pm_closed ? 'Закрыты' : 'Открыты'}
                  </Button>
                </div>
              </TabsContent>
            )}
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
