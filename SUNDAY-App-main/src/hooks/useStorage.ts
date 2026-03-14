import { useState, useEffect, useCallback } from 'react';
import type { 
  User, Ticket, Group, GroupMessage, GroupMember, 
  LogEntry, Notification, RatingEntry, Session, 
  ShopItem, Purchase, PrivateConversation, PrivateMessage 
} from '@/types';
import { 
  convertVigsToWarn, 
  MAX_WARNS, DEFAULT_SHOP_ITEMS, RATING_REWARDS 
} from '@/types';
import { useRealtimeSync } from './useRealtimeSync';

const OWNER_VK_IDS = [1080373719, 692821767];

// Ключи для localStorage
const STORAGE_KEYS = {
  USERS: 'sunday_app_users',
  TICKETS: 'sunday_app_tickets',
  GROUPS: 'sunday_app_groups',
  GROUP_MESSAGES: 'sunday_app_group_messages',
  GROUP_MEMBERS: 'sunday_app_group_members',
  LOGS: 'sunday_app_logs',
  NOTIFICATIONS: 'sunday_app_notifications',
  RATING: 'sunday_app_rating',
  SESSIONS: 'sunday_app_sessions',
  CURRENT_SESSION: 'sunday_app_current_session',
  WEEK_START: 'sunday_app_week_start',
  SHOP_ITEMS: 'sunday_app_shop_items',
  PURCHASES: 'sunday_app_purchases',
  PM_CONVERSATIONS: 'sunday_app_pm_conversations',
  PM_MESSAGES: 'sunday_app_pm_messages',
  SOUND_ENABLED: 'sunday_app_sound_enabled'
};

// Генерация хеша пароля
export const hashPassword = (password: string): string => {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36).padStart(10, '0');
};

// Генерация ID
export const generateId = (): number => Date.now() + Math.floor(Math.random() * 1000);

// Генерация invite link
export const generateInviteLink = (): string => {
  return 'invite_' + Math.random().toString(36).substring(2, 15);
};

// Получение информации об устройстве
const getDeviceInfo = () => {
  const userAgent = navigator.userAgent;
  let deviceInfo = 'Unknown';
  
  if (userAgent.match(/Windows/i)) deviceInfo = 'Windows';
  else if (userAgent.match(/Mac/i)) deviceInfo = 'MacOS';
  else if (userAgent.match(/Linux/i)) deviceInfo = 'Linux';
  else if (userAgent.match(/Android/i)) deviceInfo = 'Android';
  else if (userAgent.match(/iPhone|iPad/i)) deviceInfo = 'iOS';

  if (userAgent.match(/Chrome/i)) deviceInfo += ' / Chrome';
  else if (userAgent.match(/Firefox/i)) deviceInfo += ' / Firefox';
  else if (userAgent.match(/Safari/i)) deviceInfo += ' / Safari';
  else if (userAgent.match(/Edge/i)) deviceInfo += ' / Edge';

  return {
    ip: '127.0.0.1',
    user_agent: userAgent,
    device_info: deviceInfo
  };
};

// Получение данных из localStorage
const getStorageItem = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
};

// Сохранение данных в localStorage
const setStorageItem = <T>(key: string, value: T): void => {
  localStorage.setItem(key, JSON.stringify(value));
};

// Проверка VK ID (симуляция - в реальности нужен API VK)
export const validateVkId = async (vkId: number): Promise<boolean> => {
  // Владельцы всегда валидны
  if (OWNER_VK_IDS.includes(vkId)) return true;
  // Для демо - все ID валидны кроме очевидно неверных
  return vkId > 0 && vkId < 9999999999;
};

// Инициализация базы данных
export const initDatabase = () => {
  const users = getUsers();
  
  // Создаем владельцев если их нет
  OWNER_VK_IDS.forEach((vkId, index) => {
    if (!users.find(u => u.vk_id === vkId)) {
      const owner: User = {
        id: generateId(),
        vk_id: vkId,
        username: index === 0 ? 'Stepa' : 'Owner',
        password_hash: hashPassword('owner2026'),
        lvl: 6,
        rank: 'Владелец',
        position: 'Создатель системы',
        warns: 0,
        vigs: 0,
        balls: 9999,
        joined_at: new Date().toISOString(),
        display_name: index === 0 ? 'Stepa' : 'Owner',
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=Owner${vkId}`,
        banner_url: '',
        description: 'Главный администратор системы',
        last_login: new Date().toISOString(),
        login_attempts: 0,
        locked_until: null,
        is_online: false,
        is_banned: false,
        is_ghost_mode: false,
        is_pm_closed: false
      };
      saveUser(owner);
    }
  });

  // Инициализация недели рейтинга
  const weekStart = localStorage.getItem(STORAGE_KEYS.WEEK_START);
  if (!weekStart) {
    localStorage.setItem(STORAGE_KEYS.WEEK_START, new Date().toISOString());
  }

  // Инициализация товаров магазина
  const shopItems = getShopItems();
  if (shopItems.length === 0) {
    DEFAULT_SHOP_ITEMS.forEach(item => {
      createShopItem({ ...item, created_by: OWNER_VK_IDS[0] } as any);
    });
  }
};

// ============ USERS ============
export const getUsers = (): User[] => getStorageItem(STORAGE_KEYS.USERS, []);
export const getUserById = (id: number): User | undefined => getUsers().find(u => u.id === id);
export const getUserByVkId = (vkId: number): User | undefined => getUsers().find(u => u.vk_id === vkId);
export const getUserByUsername = (username: string): User | undefined => 
  getUsers().find(u => u.username.toLowerCase() === username.toLowerCase());

export const saveUser = (user: User): void => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === user.id);
  
  if (index >= 0) {
    users[index] = { ...users[index], ...user };
  } else {
    users.push(user);
  }
  
  setStorageItem(STORAGE_KEYS.USERS, users);
};

export const deleteUser = (userId: number): void => {
  const users = getUsers().filter(u => u.id !== userId);
  setStorageItem(STORAGE_KEYS.USERS, users);
};

// Проверка привязки VK ID к логину
export const validateVkIdLogin = (vkId: number, username: string): boolean => {
  const user = getUserByVkId(vkId);
  if (!user) return true; // Новый пользователь
  return user.username.toLowerCase() === username.toLowerCase();
};

// Обработка конвертации предупреждений в выговоры
export const processVigConversion = (userId: number): User | null => {
  const user = getUserById(userId);
  if (!user) return null;
  
  const conversion = convertVigsToWarn(user);
  if (conversion.needsConvert) {
    const updatedUser = { 
      ...user, 
      warns: Math.min(conversion.newWarns, MAX_WARNS), 
      vigs: conversion.newVigs 
    };
    saveUser(updatedUser);
    
    // Создаем лог
    createLog({
      type: 'warn',
      user_id: 0,
      username: 'System',
      target_id: userId,
      target_username: user.username,
      message: `3 предупреждения конвертированы в 1 выговор для ${user.username}`
    });
    
    return updatedUser;
  }
  return user;
};

// ============ TICKETS ============
export const getTickets = (): Ticket[] => getStorageItem(STORAGE_KEYS.TICKETS, []);
export const getTicketById = (id: number): Ticket | undefined => getTickets().find(t => t.id === id);
export const getUserTickets = (userId: number): Ticket[] => 
  getTickets().filter(t => t.user_id === userId).sort((a, b) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

export const createTicket = (ticket: Omit<Ticket, 'id' | 'created_at' | 'status' | 'is_read'>): Ticket => {
  const tickets = getTickets();
  const newTicket: Ticket = {
    ...ticket,
    id: generateId(),
    created_at: new Date().toISOString(),
    status: 'open',
    is_read: false
  };
  tickets.push(newTicket);
  setStorageItem(STORAGE_KEYS.TICKETS, tickets);
  return newTicket;
};

export const updateTicket = (ticketId: number, updates: Partial<Ticket>): void => {
  const tickets = getTickets();
  const index = tickets.findIndex(t => t.id === ticketId);
  if (index >= 0) {
    tickets[index] = { ...tickets[index], ...updates };
    setStorageItem(STORAGE_KEYS.TICKETS, tickets);
  }
};

export const answerTicket = (ticketId: number, answerText: string, answeredBy: number): void => {
  updateTicket(ticketId, {
    status: 'answered',
    answer_text: answerText,
    answered_by: answeredBy,
    answered_at: new Date().toISOString(),
    is_read: false
  });
};

export const closeTicket = (ticketId: number, closedBy: number, reason?: string): void => {
  updateTicket(ticketId, {
    status: 'closed',
    closed_at: new Date().toISOString(),
    closed_by: closedBy,
    close_reason: reason
  });
};

export const deleteTicket = (ticketId: number, deletedBy: number, reason: string): void => {
  updateTicket(ticketId, {
    status: 'closed',
    closed_at: new Date().toISOString(),
    closed_by: deletedBy,
    delete_reason: reason
  });
  // Фактически не удаляем, а помечаем
};

// ============ GROUPS ============
export const getGroups = (): Group[] => getStorageItem(STORAGE_KEYS.GROUPS, []);
export const getGroupById = (id: number): Group | undefined => getGroups().find(g => g.id === id);

export const getUserGroups = (userId: number): Group[] => {
  const members = getGroupMembers();
  const userGroupIds = members.filter(m => m.user_id === userId).map(m => m.group_id);
  return getGroups().filter(g => userGroupIds.includes(g.id));
};

export const createGroup = (group: Omit<Group, 'id' | 'created_at' | 'members_count' | 'messages_count' | 'invite_link'>): Group => {
  const groups = getGroups();
  const newGroup: Group = {
    ...group,
    id: generateId(),
    created_at: new Date().toISOString(),
    members_count: 1,
    messages_count: 0,
    pinned_messages: [],
    invite_link: generateInviteLink()
  };
  groups.push(newGroup);
  setStorageItem(STORAGE_KEYS.GROUPS, groups);
  
  // Добавляем создателя как администратора
  const creator = getUserById(group.created_by);
  addGroupMember({
    group_id: newGroup.id,
    user_id: group.created_by,
    username: group.created_by_name,
    avatar_url: creator?.avatar_url,
    lvl: creator?.lvl || 0,
    rank: creator?.rank || 'Пользователь',
    joined_at: new Date().toISOString(),
    is_admin: true,
    can_post: true,
    can_invite: true
  });
  
  return newGroup;
};

export const updateGroup = (groupId: number, updates: Partial<Group>): void => {
  const groups = getGroups();
  const index = groups.findIndex(g => g.id === groupId);
  if (index >= 0) {
    groups[index] = { ...groups[index], ...updates };
    setStorageItem(STORAGE_KEYS.GROUPS, groups);
  }
};

export const deleteGroup = (groupId: number): void => {
  const groups = getGroups().filter(g => g.id !== groupId);
  setStorageItem(STORAGE_KEYS.GROUPS, groups);
  
  const messages = getGroupMessages().filter(m => m.group_id !== groupId);
  setStorageItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
  
  const members = getGroupMembers().filter(m => m.group_id !== groupId);
  setStorageItem(STORAGE_KEYS.GROUP_MEMBERS, members);
};

// ============ GROUP MEMBERS ============
export const getGroupMembers = (): GroupMember[] => getStorageItem(STORAGE_KEYS.GROUP_MEMBERS, []);
export const getGroupMembersList = (groupId: number): GroupMember[] => 
  getGroupMembers().filter(m => m.group_id === groupId);

export const isGroupMember = (groupId: number, userId: number): boolean => {
  return getGroupMembers().some(m => m.group_id === groupId && m.user_id === userId);
};

export const addGroupMember = (member: GroupMember): void => {
  const members = getGroupMembers();
  
  if (members.find(m => m.group_id === member.group_id && m.user_id === member.user_id)) {
    return;
  }
  
  members.push(member);
  setStorageItem(STORAGE_KEYS.GROUP_MEMBERS, members);
  
  const group = getGroupById(member.group_id);
  if (group) {
    updateGroup(member.group_id, { members_count: group.members_count + 1 });
  }
};

export const removeGroupMember = (groupId: number, userId: number): void => {
  const members = getGroupMembers().filter(m => !(m.group_id === groupId && m.user_id === userId));
  setStorageItem(STORAGE_KEYS.GROUP_MEMBERS, members);
  
  const group = getGroupById(groupId);
  if (group) {
    updateGroup(groupId, { members_count: Math.max(0, group.members_count - 1) });
  }
};

export const joinGroupByInvite = (inviteLink: string, userId: number): Group | null => {
  const group = getGroups().find(g => g.invite_link === inviteLink);
  if (!group) return null;
  
  const user = getUserById(userId);
  if (!user) return null;
  
  addGroupMember({
    group_id: group.id,
    user_id: userId,
    username: user.display_name,
    avatar_url: user.avatar_url,
    lvl: user.lvl,
    rank: user.rank,
    joined_at: new Date().toISOString(),
    is_admin: false,
    can_post: true,
    can_invite: false
  });
  
  return group;
};

// ============ GROUP MESSAGES ============
export const getGroupMessages = (): GroupMessage[] => getStorageItem(STORAGE_KEYS.GROUP_MESSAGES, []);

export const getGroupMessagesList = (groupId: number): GroupMessage[] => {
  return getGroupMessages()
    .filter(m => m.group_id === groupId && !m.is_deleted)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
};

export const createGroupMessage = (message: Omit<GroupMessage, 'id' | 'created_at' | 'is_edited' | 'is_deleted' | 'is_pinned'>): GroupMessage => {
  const messages = getGroupMessages();
  const newMessage: GroupMessage = {
    ...message,
    id: generateId(),
    created_at: new Date().toISOString(),
    is_edited: false,
    is_deleted: false,
    is_pinned: false,
    views: 0
  };
  messages.push(newMessage);
  setStorageItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
  
  const group = getGroupById(message.group_id);
  if (group) {
    updateGroup(message.group_id, { messages_count: group.messages_count + 1 });
  }
  
  return newMessage;
};

export const editGroupMessage = (messageId: number, text: string): void => {
  const messages = getGroupMessages();
  const index = messages.findIndex(m => m.id === messageId);
  if (index >= 0) {
    messages[index] = {
      ...messages[index],
      text,
      edited_at: new Date().toISOString(),
      is_edited: true
    };
    setStorageItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
  }
};

export const deleteGroupMessage = (messageId: number, deletedBy: number): void => {
  const messages = getGroupMessages();
  const index = messages.findIndex(m => m.id === messageId);
  
  if (index >= 0) {
    messages[index] = {
      ...messages[index],
      is_deleted: true,
      deleted_by: deletedBy,
      deleted_at: new Date().toISOString()
    };
    setStorageItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
  }
};

export const pinGroupMessage = (messageId: number, groupId: number): void => {
  const messages = getGroupMessages();
  messages.forEach(m => {
    if (m.group_id === groupId) m.is_pinned = false;
  });
  
  const index = messages.findIndex(m => m.id === messageId);
  if (index >= 0) {
    messages[index].is_pinned = true;
    setStorageItem(STORAGE_KEYS.GROUP_MESSAGES, messages);
    
    const group = getGroupById(groupId);
    if (group) {
      const pinnedMessages = messages.filter(m => m.group_id === groupId && m.is_pinned);
      updateGroup(groupId, { pinned_messages: pinnedMessages });
    }
  }
};

// ============ LOGS ============
export const getLogs = (): LogEntry[] => getStorageItem(STORAGE_KEYS.LOGS, []);

export const createLog = (log: Omit<LogEntry, 'id' | 'created_at'>): void => {
  const logs = getLogs();
  const newLog: LogEntry = {
    ...log,
    id: generateId(),
    created_at: new Date().toISOString()
  };
  logs.unshift(newLog);
  
  if (logs.length > 1000) logs.length = 1000;
  
  setStorageItem(STORAGE_KEYS.LOGS, logs);
};

export const getLogsByType = (type: string): LogEntry[] => {
  return getLogs().filter(l => l.type === type);
};

export const getLogsByUser = (username: string): LogEntry[] => {
  return getLogs().filter(l => 
    l.username.toLowerCase().includes(username.toLowerCase()) ||
    l.target_username?.toLowerCase().includes(username.toLowerCase())
  );
};

// ============ NOTIFICATIONS ============
export const getNotifications = (): Notification[] => getStorageItem(STORAGE_KEYS.NOTIFICATIONS, []);

export const getUserNotifications = (userId: number): Notification[] => {
  return getNotifications()
    .filter(n => n.user_id === userId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
};

export const getUnreadNotificationsCount = (userId: number): number => {
  return getUserNotifications(userId).filter(n => !n.is_read).length;
};

export const createNotification = (notification: Omit<Notification, 'id' | 'created_at' | 'is_read'>): Notification => {
  const notifications = getNotifications();
  const newNotification: Notification = {
    ...notification,
    id: generateId(),
    created_at: new Date().toISOString(),
    is_read: false
  };
  notifications.push(newNotification);
  setStorageItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
  return newNotification;
};

export const markNotificationAsRead = (notificationId: number): void => {
  const notifications = getNotifications();
  const index = notifications.findIndex(n => n.id === notificationId);
  if (index >= 0) {
    notifications[index].is_read = true;
    setStorageItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
  }
};

export const markAllNotificationsAsRead = (userId: number): void => {
  const notifications = getNotifications();
  notifications.forEach(n => {
    if (n.user_id === userId) n.is_read = true;
  });
  setStorageItem(STORAGE_KEYS.NOTIFICATIONS, notifications);
};

// ============ RATING ============
export const getRating = (): RatingEntry[] => getStorageItem(STORAGE_KEYS.RATING, []);
export const getUserRating = (userId: number): RatingEntry | undefined => getRating().find(r => r.user_id === userId);

export const updateRating = (entry: RatingEntry): void => {
  const rating = getRating();
  const index = rating.findIndex(r => r.user_id === entry.user_id);
  
  if (index >= 0) {
    rating[index] = { ...rating[index], ...entry };
  } else {
    rating.push(entry);
  }
  
  setStorageItem(STORAGE_KEYS.RATING, rating);
};

export const resetWeeklyRating = (): void => {
  // Награждаем топ-3 перед сбросом
  const rating = getRating().sort((a, b) => b.points - a.points);
  
  if (rating[0]) {
    const user = getUserById(rating[0].user_id);
    if (user) {
      saveUser({ ...user, balls: user.balls + RATING_REWARDS.first });
      createNotification({
        user_id: user.id,
        type: 'rating',
        title: 'Победа в рейтинге!',
        message: `Вы заняли 1 место и получили ${RATING_REWARDS.first} баллов!`
      });
    }
  }
  
  if (rating[1]) {
    const user = getUserById(rating[1].user_id);
    if (user) {
      saveUser({ ...user, balls: user.balls + RATING_REWARDS.second });
      createNotification({
        user_id: user.id,
        type: 'rating',
        title: 'Призовое место!',
        message: `Вы заняли 2 место и получили ${RATING_REWARDS.second} баллов!`
      });
    }
  }
  
  if (rating[2]) {
    const user = getUserById(rating[2].user_id);
    if (user) {
      saveUser({ ...user, balls: user.balls + RATING_REWARDS.third });
      createNotification({
        user_id: user.id,
        type: 'rating',
        title: 'Призовое место!',
        message: `Вы заняли 3 место и получили ${RATING_REWARDS.third} баллов!`
      });
    }
  }
  
  localStorage.setItem(STORAGE_KEYS.WEEK_START, new Date().toISOString());
  setStorageItem(STORAGE_KEYS.RATING, []);
};

// ============ SHOP ============
export const getShopItems = (): ShopItem[] => getStorageItem(STORAGE_KEYS.SHOP_ITEMS, []);
export const getShopItemById = (id: number): ShopItem | undefined => getShopItems().find(i => i.id === id);

export const createShopItem = (item: Omit<ShopItem, 'id' | 'created_at'>): ShopItem => {
  const items = getShopItems();
  const newItem: ShopItem = {
    ...item,
    id: generateId(),
    created_at: new Date().toISOString()
  };
  items.push(newItem);
  setStorageItem(STORAGE_KEYS.SHOP_ITEMS, items);
  return newItem;
};

export const updateShopItem = (itemId: number, updates: Partial<ShopItem>): void => {
  const items = getShopItems();
  const index = items.findIndex(i => i.id === itemId);
  if (index >= 0) {
    items[index] = { ...items[index], ...updates };
    setStorageItem(STORAGE_KEYS.SHOP_ITEMS, items);
  }
};

export const deleteShopItem = (itemId: number): void => {
  const items = getShopItems().filter(i => i.id !== itemId);
  setStorageItem(STORAGE_KEYS.SHOP_ITEMS, items);
};

// ============ PURCHASES ============
export const getPurchases = (): Purchase[] => getStorageItem(STORAGE_KEYS.PURCHASES, []);

export const getUserPurchases = (userId: number): Purchase[] => 
  getPurchases().filter(p => p.user_id === userId).sort((a, b) => 
    new Date(b.purchased_at).getTime() - new Date(a.purchased_at).getTime()
  );

export const getPendingPurchases = (): Purchase[] => 
  getPurchases().filter(p => p.status === 'pending');

export const createPurchase = (purchase: Omit<Purchase, 'id' | 'purchased_at'>): Purchase => {
  const purchases = getPurchases();
  const newPurchase: Purchase = {
    ...purchase,
    id: generateId(),
    purchased_at: new Date().toISOString()
  };
  purchases.push(newPurchase);
  setStorageItem(STORAGE_KEYS.PURCHASES, purchases);
  return newPurchase;
};

export const completePurchase = (purchaseId: number): void => {
  const purchases = getPurchases();
  const index = purchases.findIndex(p => p.id === purchaseId);
  if (index >= 0) {
    purchases[index].status = 'completed';
    setStorageItem(STORAGE_KEYS.PURCHASES, purchases);
    
    const purchase = purchases[index];
    const user = getUserById(purchase.user_id);
    
    // Применяем эффект покупки
    if (user) {
      const item = getShopItemById(purchase.item_id);
      if (item?.type === 'remove_warn' && user.warns > 0) {
        saveUser({ ...user, warns: user.warns - 1 });
      } else if (item?.type === 'remove_vig' && user.vigs > 0) {
        saveUser({ ...user, vigs: user.vigs - 1 });
      }
    }
  }
};

// ============ PRIVATE MESSAGES ============
export const getConversations = (): PrivateConversation[] => getStorageItem(STORAGE_KEYS.PM_CONVERSATIONS, []);

export const getUserConversations = (userId: number): PrivateConversation[] => {
  return getConversations()
    .filter(c => c.participant_ids.includes(userId))
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
};

export const getConversationById = (id: number): PrivateConversation | undefined => 
  getConversations().find(c => c.id === id);

export const getConversationBetweenUsers = (userId1: number, userId2: number): PrivateConversation | undefined => {
  return getConversations().find(c => 
    c.participant_ids.includes(userId1) && c.participant_ids.includes(userId2)
  );
};

export const createConversation = (participantIds: number[]): PrivateConversation => {
  const conversations = getConversations();
  const newConversation: PrivateConversation = {
    id: generateId(),
    participant_ids: participantIds,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    unread_count: 0
  };
  conversations.push(newConversation);
  setStorageItem(STORAGE_KEYS.PM_CONVERSATIONS, conversations);
  return newConversation;
};

export const updateConversation = (conversationId: number, updates: Partial<PrivateConversation>): void => {
  const conversations = getConversations();
  const index = conversations.findIndex(c => c.id === conversationId);
  if (index >= 0) {
    conversations[index] = { ...conversations[index], ...updates, updated_at: new Date().toISOString() };
    setStorageItem(STORAGE_KEYS.PM_CONVERSATIONS, conversations);
  }
};

export const getPMMessages = (): PrivateMessage[] => getStorageItem(STORAGE_KEYS.PM_MESSAGES, []);

export const getConversationMessages = (conversationId: number): PrivateMessage[] => {
  return getPMMessages()
    .filter(m => m.conversation_id === conversationId && !m.is_deleted)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
};

export const createPMMessage = (message: Omit<PrivateMessage, 'id' | 'created_at' | 'is_edited' | 'is_deleted' | 'is_read'>): PrivateMessage => {
  const messages = getPMMessages();
  const newMessage: PrivateMessage = {
    ...message,
    id: generateId(),
    created_at: new Date().toISOString(),
    is_edited: false,
    is_deleted: false,
    is_read: false
  };
  messages.push(newMessage);
  setStorageItem(STORAGE_KEYS.PM_MESSAGES, messages);
  
  // Обновляем беседу
  const conversation = getConversationById(message.conversation_id);
  if (conversation) {
    updateConversation(message.conversation_id, {
      last_message: newMessage,
      unread_count: conversation.unread_count + 1
    });
  }
  
  return newMessage;
};

export const markMessagesAsRead = (conversationId: number, userId: number): void => {
  const messages = getPMMessages();
  messages.forEach(m => {
    if (m.conversation_id === conversationId && m.sender_id !== userId && !m.is_read) {
      m.is_read = true;
      m.read_at = new Date().toISOString();
    }
  });
  setStorageItem(STORAGE_KEYS.PM_MESSAGES, messages);
  
  const conversation = getConversationById(conversationId);
  if (conversation) {
    updateConversation(conversationId, { unread_count: 0 });
  }
};

// ============ SESSIONS ============
export const createSession = (user: User): Session => {
  const deviceInfo = getDeviceInfo();
  const session: Session = {
    user_id: user.id,
    token: hashPassword(`${user.id}-${Date.now()}-${Math.random()}`),
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ip_address: deviceInfo.ip,
    user_agent: deviceInfo.user_agent,
    device_info: deviceInfo.device_info
  };
  
  const sessions = getStorageItem<Session[]>(STORAGE_KEYS.SESSIONS, []);
  sessions.push(session);
  setStorageItem(STORAGE_KEYS.SESSIONS, sessions);
  
  localStorage.setItem(STORAGE_KEYS.CURRENT_SESSION, JSON.stringify(session));
  
  saveUser({ ...user, is_online: true, last_login: new Date().toISOString() });
  
  createLog({
    type: 'login',
    user_id: user.id,
    username: user.username,
    message: `${user.username} вошел в систему`,
    ip_address: deviceInfo.ip
  });
  
  return session;
};

export const getCurrentSession = (): Session | null => 
  getStorageItem<Session | null>(STORAGE_KEYS.CURRENT_SESSION, null);

export const logoutSession = (): void => {
  const session = getCurrentSession();
  if (session) {
    const user = getUserById(session.user_id);
    if (user) {
      saveUser({ ...user, is_online: false });
      
      createLog({
        type: 'logout',
        user_id: user.id,
        username: user.username,
        message: `${user.username} вышел из системы`
      });
    }
  }
  
  localStorage.removeItem(STORAGE_KEYS.CURRENT_SESSION);
};

// ============ SOUND SETTINGS ============
export const isSoundEnabled = (): boolean => 
  getStorageItem(STORAGE_KEYS.SOUND_ENABLED, true);

export const setSoundEnabled = (enabled: boolean): void => {
  setStorageItem(STORAGE_KEYS.SOUND_ENABLED, enabled);
};

// ============ HOOKS ============

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { subscribe, broadcast } = useRealtimeSync();

  const refreshUser = useCallback(() => {
    const session = getCurrentSession();
    if (session) {
      const currentUser = getUserById(session.user_id);
      setUser(currentUser || null);
    } else {
      setUser(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshUser();
    const unsubscribe = subscribe('*', refreshUser);
    const interval = setInterval(refreshUser, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refreshUser, subscribe]);

  const logout = useCallback(() => {
    logoutSession();
    setUser(null);
    broadcast('user_updated', { userId: user?.id });
  }, [broadcast, user?.id]);

  return { user, loading, refreshUser, logout };
}

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const { subscribe, broadcast } = useRealtimeSync();

  const refresh = useCallback(() => setUsers(getUsers()), []);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribe('*', refresh);
    const interval = setInterval(refresh, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe]);

  const updateUser = useCallback((userId: number, updates: Partial<User>) => {
    const user = getUserById(userId);
    if (user) {
      saveUser({ ...user, ...updates });
      broadcast('user_updated', { userId, updates });
      refresh();
    }
  }, [broadcast, refresh]);

  const addUser = useCallback((user: User) => {
    saveUser(user);
    broadcast('user_created', { user });
    refresh();
  }, [broadcast, refresh]);

  const removeUser = useCallback((userId: number) => {
    deleteUser(userId);
    broadcast('user_deleted', { userId });
    refresh();
  }, [broadcast, refresh]);

  return { users, refresh, updateUser, addUser, removeUser };
}

export function useTickets(userId?: number) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const { subscribe, broadcast } = useRealtimeSync();

  const refresh = useCallback(() => {
    if (userId) {
      setTickets(getUserTickets(userId));
    } else {
      setTickets(getTickets());
    }
  }, [userId]);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribe('*', refresh);
    const interval = setInterval(refresh, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe]);

  const create = useCallback((ticket: Omit<Ticket, 'id' | 'created_at' | 'status' | 'is_read'>) => {
    const newTicket = createTicket(ticket);
    broadcast('ticket_created', { ticket: newTicket });
    refresh();
    return newTicket;
  }, [broadcast, refresh]);

  const answer = useCallback((ticketId: number, answerText: string, answeredBy: number) => {
    answerTicket(ticketId, answerText, answeredBy);
    broadcast('ticket_answered', { ticketId, answerText, answeredBy });
    refresh();
  }, [broadcast, refresh]);

  const close = useCallback((ticketId: number, closedBy: number, reason?: string) => {
    closeTicket(ticketId, closedBy, reason);
    broadcast('ticket_updated', { ticketId, status: 'closed' });
    refresh();
  }, [broadcast, refresh]);

  return { tickets, refresh, create, answer, close };
}

export function useNotifications(userId: number) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { subscribe, broadcast } = useRealtimeSync();

  const refresh = useCallback(() => {
    const userNotifications = getUserNotifications(userId);
    setNotifications(userNotifications);
    setUnreadCount(getUnreadNotificationsCount(userId));
  }, [userId]);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribe('*', refresh);
    const interval = setInterval(refresh, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe]);

  const markAsRead = useCallback((notificationId: number) => {
    markNotificationAsRead(notificationId);
    refresh();
  }, [refresh]);

  const markAllAsRead = useCallback(() => {
    markAllNotificationsAsRead(userId);
    refresh();
  }, [userId, refresh]);

  const send = useCallback((notification: Omit<Notification, 'id' | 'created_at' | 'is_read'>) => {
    const newNotification = createNotification(notification);
    broadcast('notification', { userId: notification.user_id, notification: newNotification });
    return newNotification;
  }, [broadcast]);

  return { notifications, unreadCount, refresh, markAsRead, markAllAsRead, send };
}

export function useGroups(userId?: number) {
  const [groups, setGroups] = useState<Group[]>([]);
  const { subscribe, broadcast } = useRealtimeSync();

  const refresh = useCallback(() => {
    if (userId) {
      setGroups(getUserGroups(userId));
    } else {
      setGroups(getGroups());
    }
  }, [userId]);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribe('*', refresh);
    const interval = setInterval(refresh, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe]);

  return { groups, refresh };
}

export function useShop() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const { subscribe } = useRealtimeSync();

  const refresh = useCallback(() => setItems(getShopItems().filter(i => i.is_active)), []);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribe('*', refresh);
    const interval = setInterval(refresh, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe]);

  return { items, refresh };
}

export function usePurchases() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const { subscribe } = useRealtimeSync();

  const refresh = useCallback(() => setPurchases(getPendingPurchases()), []);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribe('*', refresh);
    const interval = setInterval(refresh, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe]);

  return { purchases, refresh, completePurchase };
}

export function usePM(userId: number) {
  const [conversations, setConversations] = useState<PrivateConversation[]>([]);
  const { subscribe } = useRealtimeSync();

  const refresh = useCallback(() => {
    setConversations(getUserConversations(userId));
  }, [userId]);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribe('*', refresh);
    const interval = setInterval(refresh, 500);
    return () => { unsubscribe(); clearInterval(interval); };
  }, [refresh, subscribe]);

  const sendMessage = useCallback((conversationId: number, text: string, senderId: number, senderName: string, senderAvatar?: string) => {
    const message = createPMMessage({
      conversation_id: conversationId,
      sender_id: senderId,
      sender_name: senderName,
      sender_avatar: senderAvatar,
      text,
      images: []
    });
    refresh();
    return message;
  }, [refresh]);

  const startConversation = useCallback((participantIds: number[]) => {
    let conversation = getConversationBetweenUsers(participantIds[0], participantIds[1]);
    if (!conversation) {
      conversation = createConversation(participantIds);
    }
    refresh();
    return conversation;
  }, [refresh]);

  return { conversations, refresh, sendMessage, startConversation, markMessagesAsRead };
}
