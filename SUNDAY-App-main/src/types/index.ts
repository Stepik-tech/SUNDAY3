// Sunday App - Types

export type UserLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type TicketStatus = 'open' | 'answered' | 'closed';
export type LogType = 'login' | 'logout' | 'warn' | 'vig' | 'ball' | 'ban' | 'unban' | 'delete' | 'create' | 'update' | 'message' | 'ticket' | 'group' | 'rating' | 'purchase' | 'pm';

export interface User {
  id: number;
  vk_id: number;
  username: string;
  password_hash: string;
  lvl: UserLevel;
  rank: string;
  position: string;
  warns: number;
  vigs: number;
  balls: number;
  joined_at: string;
  display_name: string;
  avatar_url: string;
  banner_url: string;
  description: string;
  last_login: string;
  login_attempts: number;
  locked_until: string | null;
  ip_address?: string;
  user_agent?: string;
  device_info?: string;
  is_online: boolean;
  is_banned: boolean;
  ban_reason?: string;
  ban_until?: string;
  quick_actions?: QuickAction[];
  // Owner settings
  is_ghost_mode?: boolean;
  is_pm_closed?: boolean;
}

export interface QuickAction {
  id: string;
  label: string;
  icon: string;
  action: string;
  params?: Record<string, any>;
}

export interface Ticket {
  id: number;
  user_id: number;
  username: string;
  text: string;
  created_at: string;
  status: TicketStatus;
  answered_by?: number;
  answer_text?: string;
  answered_at?: string;
  closed_at?: string;
  closed_by?: number;
  close_reason?: string;
  delete_reason?: string;
  is_read: boolean;
  user_avatar?: string;
  user_lvl: number;
  user_rank: string;
}

export interface Group {
  id: number;
  name: string;
  description: string;
  created_by: number;
  created_by_name: string;
  created_at: string;
  avatar_url: string;
  banner_url: string;
  min_level: UserLevel;
  members_count: number;
  messages_count: number;
  pinned_messages: GroupMessage[];
  is_public: boolean;
  // Telegram-like features
  invite_link?: string;
  settings?: GroupSettings;
}

export interface GroupSettings {
  slow_mode?: number; // seconds between messages
  only_admins_can_post?: boolean;
  only_admins_can_edit?: boolean;
}

export interface GroupMember {
  group_id: number;
  user_id: number;
  username: string;
  avatar_url?: string;
  lvl: UserLevel;
  rank: string;
  joined_at: string;
  is_admin: boolean;
  can_post?: boolean;
  can_invite?: boolean;
}

export interface GroupMessage {
  id: number;
  group_id: number;
  user_id: number;
  username: string;
  avatar_url?: string;
  text: string;
  images: string[];
  files?: GroupFile[];
  created_at: string;
  edited_at?: string;
  deleted_at?: string;
  is_edited: boolean;
  is_deleted: boolean;
  deleted_by?: number;
  is_pinned: boolean;
  reply_to?: number;
  reactions?: MessageReaction[];
  views?: number;
}

export interface GroupFile {
  name: string;
  url: string;
  size: number;
  type: string;
}

export interface MessageReaction {
  emoji: string;
  user_id: number;
  username: string;
}

export interface LogEntry {
  id: number;
  type: LogType;
  user_id: number;
  username: string;
  target_id?: number;
  target_username?: string;
  message: string;
  details?: Record<string, any>;
  created_at: string;
  ip_address?: string;
}

export interface Notification {
  id: number;
  user_id: number;
  type: 'ticket' | 'warn' | 'vig' | 'ball' | 'ban' | 'unban' | 'message' | 'system' | 'rating' | 'group' | 'pm';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  data?: Record<string, any>;
}

export interface RatingEntry {
  user_id: number;
  username: string;
  avatar_url?: string;
  lvl: UserLevel;
  rank: string;
  points: number;
  balls: number;
  warns: number;
  vigs: number;
  messages_sent: number;
  week_start: string;
  last_updated: string;
}

export interface Session {
  user_id: number;
  token: string;
  created_at: string;
  expires_at: string;
  ip_address: string;
  user_agent: string;
  device_info: string;
}

export interface LevelConfig {
  level: UserLevel;
  name: string;
  color: string;
  bgColor: string;
  textColor: string;
  glowColor: string;
  permissions: string[];
  canAccess: string[];
  description: string;
}

export interface Position {
  id: string;
  name: string;
  minLevel: UserLevel;
  maxLevel: UserLevel;
  description: string;
}

// Shop types
export interface ShopItem {
  id: number;
  name: string;
  description: string;
  price: number;
  image_url?: string;
  type: 'remove_warn' | 'remove_vig' | 'custom';
  is_active: boolean;
  created_at: string;
  created_by: number;
}

export interface Purchase {
  id: number;
  user_id: number;
  username: string;
  item_id: number;
  item_name: string;
  price: number;
  purchased_at: string;
  status: 'pending' | 'completed' | 'cancelled';
}

// Private Message types
export interface PrivateConversation {
  id: number;
  participant_ids: number[];
  created_at: string;
  updated_at: string;
  last_message?: PrivateMessage;
  unread_count: number;
}

export interface PrivateMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  sender_avatar?: string;
  text: string;
  images: string[];
  files?: GroupFile[];
  created_at: string;
  edited_at?: string;
  is_edited: boolean;
  is_deleted: boolean;
  is_read: boolean;
  read_at?: string;
  reply_to?: number;
}

// Конфигурация уровней - обновленная с цветами ников
export const LEVEL_CONFIG: LevelConfig[] = [
  {
    level: 0,
    name: 'Пользователь',
    color: '#9ca3af',
    bgColor: 'rgba(156, 163, 175, 0.2)',
    textColor: '#d1d5db',
    glowColor: 'rgba(156, 163, 175, 0.5)',
    permissions: ['view_dashboard', 'view_profile', 'create_ticket', 'view_own_stats', 'shop_buy', 'pm_send'],
    canAccess: ['dashboard', 'profile', 'tickets', 'shop', 'messages'],
    description: 'Базовый доступ к системе'
  },
  {
    level: 1,
    name: 'Младший модератор',
    color: '#22d3ee',
    bgColor: 'rgba(34, 211, 238, 0.2)',
    textColor: '#67e8f9',
    glowColor: 'rgba(34, 211, 238, 0.5)',
    permissions: ['view_dashboard', 'view_profile', 'create_ticket', 'answer_tickets', 'view_users', 'view_logs', 'shop_buy', 'pm_send'],
    canAccess: ['dashboard', 'profile', 'tickets', 'users', 'logs', 'control', 'shop', 'messages'],
    description: 'Может отвечать на тикеты и просматривать логи'
  },
  {
    level: 2,
    name: 'Модератор',
    color: '#3b82f6',
    bgColor: 'rgba(59, 130, 246, 0.2)',
    textColor: '#60a5fa',
    glowColor: 'rgba(59, 130, 246, 0.5)',
    permissions: ['view_dashboard', 'view_profile', 'create_ticket', 'answer_tickets', 'view_users', 'view_logs', 'give_warns', 'remove_warns', 'manage_groups', 'shop_buy', 'pm_send'],
    canAccess: ['dashboard', 'profile', 'tickets', 'users', 'logs', 'control', 'groups', 'shop', 'messages'],
    description: 'Может выдавать и снимать выговоры'
  },
  {
    level: 3,
    name: 'Старший модератор',
    color: '#8b5cf6',
    bgColor: 'rgba(139, 92, 246, 0.2)',
    textColor: '#a78bfa',
    glowColor: 'rgba(139, 92, 246, 0.5)',
    permissions: ['view_dashboard', 'view_profile', 'create_ticket', 'answer_tickets', 'close_tickets', 'view_users', 'view_logs', 'give_warns', 'remove_warns', 'give_vigs', 'remove_vigs', 'manage_groups', 'edit_users', 'shop_buy', 'pm_send'],
    canAccess: ['dashboard', 'profile', 'tickets', 'users', 'logs', 'control', 'groups', 'rating', 'shop', 'messages'],
    description: 'Может отвечать/закрывать тикеты, выдавать предупреждения'
  },
  {
    level: 4,
    name: 'Администратор',
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.2)',
    textColor: '#fbbf24',
    glowColor: 'rgba(245, 158, 11, 0.5)',
    permissions: ['view_dashboard', 'view_profile', 'create_ticket', 'answer_tickets', 'close_tickets', 'view_users', 'view_logs', 'give_warns', 'remove_warns', 'give_vigs', 'remove_vigs', 'give_balls', 'remove_balls', 'manage_groups', 'edit_users', 'ban_users', 'change_positions', 'shop_buy', 'pm_send'],
    canAccess: ['dashboard', 'profile', 'tickets', 'users', 'logs', 'control', 'groups', 'rating', 'shop', 'messages'],
    description: 'Полный доступ к управлению пользователями'
  },
  {
    level: 5,
    name: 'Главный администратор',
    color: '#ef4444',
    bgColor: 'rgba(239, 68, 68, 0.2)',
    textColor: '#f87171',
    glowColor: 'rgba(239, 68, 68, 0.5)',
    permissions: ['view_dashboard', 'view_profile', 'create_ticket', 'answer_tickets', 'close_tickets', 'view_users', 'view_logs', 'give_warns', 'remove_warns', 'give_vigs', 'remove_vigs', 'give_balls', 'remove_balls', 'manage_groups', 'edit_users', 'ban_users', 'delete_users', 'change_positions', 'manage_admins', 'shop_buy', 'pm_send'],
    canAccess: ['dashboard', 'profile', 'tickets', 'users', 'logs', 'control', 'groups', 'rating', 'owner', 'shop', 'messages'],
    description: 'Может управлять администрацией и удалять пользователей'
  },
  {
    level: 6,
    name: 'Владелец',
    color: '#fbbf24',
    bgColor: 'linear-gradient(135deg, rgba(251, 191, 36, 0.3), rgba(245, 158, 11, 0.3))',
    textColor: '#fcd34d',
    glowColor: 'rgba(251, 191, 36, 0.8)',
    permissions: ['*'],
    canAccess: ['*'],
    description: 'Полный доступ ко всей системе'
  }
];

// Должности
export const POSITIONS: Position[] = [
  { id: 'user', name: 'Пользователь', minLevel: 0, maxLevel: 0, description: 'Обычный пользователь' },
  { id: 'helper', name: 'Помощник', minLevel: 1, maxLevel: 1, description: 'Помогает новичкам' },
  { id: 'moderator', name: 'Модератор чата', minLevel: 2, maxLevel: 2, description: 'Следит за порядком в чате' },
  { id: 'event_mod', name: 'Ивент-модератор', minLevel: 2, maxLevel: 3, description: 'Проводит мероприятия' },
  { id: 'senior_mod', name: 'Старший модератор', minLevel: 3, maxLevel: 3, description: 'Координирует работу модераторов' },
  { id: 'admin', name: 'Администратор', minLevel: 4, maxLevel: 4, description: 'Управляет сервером' },
  { id: 'tech_admin', name: 'Тех. администратор', minLevel: 4, maxLevel: 5, description: 'Отвечает за техническую часть' },
  { id: 'head_admin', name: 'Главный администратор', minLevel: 5, maxLevel: 5, description: 'Главный по администрации' },
  { id: 'owner', name: 'Владелец', minLevel: 6, maxLevel: 6, description: 'Создатель системы' }
];

// Цвета для уровней - с glow эффектами
export const LEVEL_COLORS: Record<number, { color: string; bg: string; gradient: string; textColor: string; glow: string }> = {
  0: { color: '#9ca3af', bg: 'rgba(156, 163, 175, 0.2)', gradient: 'linear-gradient(135deg, #9ca3af, #6b7280)', textColor: '#d1d5db', glow: '0 0 10px rgba(156, 163, 175, 0.5)' },
  1: { color: '#22d3ee', bg: 'rgba(34, 211, 238, 0.2)', gradient: 'linear-gradient(135deg, #22d3ee, #06b6d4)', textColor: '#67e8f9', glow: '0 0 10px rgba(34, 211, 238, 0.5)' },
  2: { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.2)', gradient: 'linear-gradient(135deg, #3b82f6, #2563eb)', textColor: '#60a5fa', glow: '0 0 10px rgba(59, 130, 246, 0.5)' },
  3: { color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.2)', gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', textColor: '#a78bfa', glow: '0 0 10px rgba(139, 92, 246, 0.5)' },
  4: { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.2)', gradient: 'linear-gradient(135deg, #f59e0b, #d97706)', textColor: '#fbbf24', glow: '0 0 10px rgba(245, 158, 11, 0.5)' },
  5: { color: '#ef4444', bg: 'rgba(239, 68, 68, 0.2)', gradient: 'linear-gradient(135deg, #ef4444, #dc2626)', textColor: '#f87171', glow: '0 0 10px rgba(239, 68, 68, 0.5)' },
  6: { color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.2)', gradient: 'linear-gradient(135deg, #fbbf24, #f59e0b)', textColor: '#fcd34d', glow: '0 0 15px rgba(251, 191, 36, 0.8)' }
};

// Получение отображаемого уровня
export const getDisplayLevel = (lvl: number): number => {
  if (lvl >= 6) return 6;
  if (lvl >= 5) return 5;
  if (lvl >= 4) return 4;
  if (lvl >= 3) return 3;
  if (lvl >= 2) return 2;
  if (lvl >= 1) return 1;
  return 0;
};

// Получение названия ранга
export const getRankName = (lvl: number): string => {
  const config = LEVEL_CONFIG.find(l => l.level === getDisplayLevel(lvl));
  return config?.name || 'Пользователь';
};

// Получение цвета текста для ника
export const getUsernameColor = (lvl: number): string => {
  const config = LEVEL_CONFIG.find(l => l.level === getDisplayLevel(lvl));
  return config?.textColor || '#d1d5db';
};

// Получение glow эффекта для ника
export const getUsernameGlow = (lvl: number): string => {
  const config = LEVEL_CONFIG.find(l => l.level === getDisplayLevel(lvl));
  return config?.glowColor || 'none';
};

// Проверка разрешения
export const hasPermission = (user: User | null, permission: string): boolean => {
  if (!user) return false;
  const config = LEVEL_CONFIG.find(l => l.level === user.lvl);
  if (!config) return false;
  if (config.permissions.includes('*')) return true;
  return config.permissions.includes(permission);
};

// Проверка доступа к разделу
export const canAccess = (user: User | null, section: string): boolean => {
  if (!user) return false;
  const config = LEVEL_CONFIG.find(l => l.level === user.lvl);
  if (!config) return false;
  if (config.canAccess.includes('*')) return true;
  return config.canAccess.includes(section);
};

// Получение списка разрешений пользователя
export const getUserPermissions = (user: User | null): string[] => {
  if (!user) return [];
  const config = LEVEL_CONFIG.find(l => l.level === user.lvl);
  if (!config) return [];
  if (config.permissions.includes('*')) {
    return LEVEL_CONFIG.flatMap(c => c.permissions).filter((v, i, a) => a.indexOf(v) === i);
  }
  return config.permissions;
};

// Получение readable названия разрешения
export const getPermissionLabel = (permission: string): string => {
  const labels: Record<string, string> = {
    'view_dashboard': 'Просмотр главной',
    'view_profile': 'Просмотр профиля',
    'create_ticket': 'Создание тикетов',
    'answer_tickets': 'Ответ на тикеты',
    'close_tickets': 'Закрытие тикетов',
    'view_users': 'Просмотр пользователей',
    'view_logs': 'Просмотр логов',
    'give_warns': 'Выдача выговоров',
    'remove_warns': 'Снятие выговоров',
    'give_vigs': 'Выдача предупреждений',
    'remove_vigs': 'Снятие предупреждений',
    'give_balls': 'Выдача баллов',
    'remove_balls': 'Снятие баллов',
    'manage_groups': 'Управление группами',
    'edit_users': 'Редактирование пользователей',
    'ban_users': 'Блокировка пользователей',
    'delete_users': 'Удаление пользователей',
    'change_positions': 'Изменение должностей',
    'manage_admins': 'Управление администрацией',
    'shop_buy': 'Покупки в магазине',
    'pm_send': 'Отправка сообщений',
    '*': 'Полный доступ'
  };
  return labels[permission] || permission;
};

// Новая система рейтинга: +1 за балл, -30 за выговор, -15 за предупреждение
export const calculateRatingPoints = (user: User): number => {
  let points = user.balls * 1;  // +1 за каждый балл
  points -= user.warns * 30;     // -30 за каждый выговор
  points -= user.vigs * 15;      // -15 за каждое предупреждение
  return Math.max(0, points);
};

// Конвертация 3 предупреждений в 1 выговор
export const processVigConversion = (user: User): { needsConvert: boolean; newWarns: number; newVigs: number } => {
  if (user.vigs >= 3) {
    const warnToAdd = Math.floor(user.vigs / 3);
    const remainingVigs = user.vigs % 3;
    return {
      needsConvert: true,
      newWarns: user.warns + warnToAdd,
      newVigs: remainingVigs
    };
  }
  return { needsConvert: false, newWarns: user.warns, newVigs: user.vigs };
};

// Re-export for convenience
export { calculateRatingPoints as default };

// Конвертация 3 предупреждений в 1 выговор
export const convertVigsToWarn = (user: User): { needsConvert: boolean; newWarns: number; newVigs: number } => {
  if (user.vigs >= 3) {
    const warnToAdd = Math.floor(user.vigs / 3);
    const remainingVigs = user.vigs % 3;
    return {
      needsConvert: true,
      newWarns: user.warns + warnToAdd,
      newVigs: remainingVigs
    };
  }
  return { needsConvert: false, newWarns: user.warns, newVigs: user.vigs };
};

// Максимальное количество
export const MAX_WARNS = 3;
export const MAX_VIGS = 3;

// Награды за рейтинг
export const RATING_REWARDS = {
  first: 40,
  second: 25,
  third: 15
};

// Товары магазина по умолчанию
export const DEFAULT_SHOP_ITEMS: Omit<ShopItem, 'id' | 'created_at'>[] = [
  {
    name: 'Снятие выговора',
    description: 'Снимает один выговор с вашего аккаунта',
    price: 60,
    type: 'remove_warn',
    is_active: true,
    created_by: 0
  },
  {
    name: 'Снятие предупреждения',
    description: 'Снимает одно предупреждение с вашего аккаунта',
    price: 40,
    type: 'remove_vig',
    is_active: true,
    created_by: 0
  }
];
