import { useState, useEffect, useCallback, useRef } from 'react';

// Типы событий синхронизации
export type SyncEventType = 
  | 'user_updated' 
  | 'user_created' 
  | 'user_deleted' 
  | 'user_banned'
  | 'ticket_created' 
  | 'ticket_updated' 
  | 'ticket_answered'
  | 'ticket_deleted'
  | 'group_created' 
  | 'group_updated' 
  | 'group_message'
  | 'message_edited'
  | 'message_deleted'
  | 'notification'
  | 'rating_updated'
  | 'log_created'
  | 'force_refresh'
  | 'shop_updated'
  | 'purchase_created'
  | 'purchase_completed'
  | 'pm_message'
  | 'pm_conversation_created'
  | '*';

export interface SyncEvent {
  type: SyncEventType;
  data: any;
  timestamp: number;
  source: string;
  tabId: string;
}

// Ключи для хранения событий
const SYNC_KEY = 'sunday_app_sync';
const SYNC_TIMESTAMP_KEY = 'sunday_app_sync_ts';

// Генерация уникальных ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Генерация ID вкладки
const getTabId = () => {
  if (typeof window === 'undefined') return 'server';
  let tabId = sessionStorage.getItem('sunday_tab_id');
  if (!tabId) {
    tabId = generateId();
    sessionStorage.setItem('sunday_tab_id', tabId);
  }
  return tabId;
};

export function useRealtimeSync() {
  const [sessionId] = useState(() => generateId());
  const [lastEvent, setLastEvent] = useState<SyncEvent | null>(null);
  const tabId = useRef(getTabId());
  const listenersRef = useRef<Map<string, Set<(data: any) => void>>>(new Map());
  const lastSyncRef = useRef<number>(Date.now());

  // Отправка события через localStorage
  const broadcast = useCallback(<T = unknown>(type: SyncEventType, data: T) => {
    const event: SyncEvent = {
      type,
      data,
      timestamp: Date.now(),
      source: sessionId,
      tabId: tabId.current
    };

    // Сохраняем в localStorage для других вкладок/браузеров
    const events = JSON.parse(localStorage.getItem(SYNC_KEY) || '[]');
    events.push(event);
    
    // Очищаем старые события (старше 30 секунд)
    const cutoff = Date.now() - 30000;
    const filteredEvents = events.filter((e: SyncEvent) => e.timestamp > cutoff);
    
    localStorage.setItem(SYNC_KEY, JSON.stringify(filteredEvents));
    localStorage.setItem(SYNC_TIMESTAMP_KEY, Date.now().toString());
    
    // Trigger storage event для текущего окна
    window.dispatchEvent(new StorageEvent('storage', {
      key: SYNC_KEY,
      newValue: JSON.stringify(filteredEvents)
    }));
  }, [sessionId]);

  // Подписка на события
  const subscribe = useCallback(<T = unknown>(
    type: SyncEventType | '*', 
    callback: (data: T) => void
  ) => {
    const typeKey = type as string;
    if (!listenersRef.current.has(typeKey)) {
      listenersRef.current.set(typeKey, new Set());
    }
    
    const listeners = listenersRef.current.get(typeKey)!;
    listeners.add(callback as (data: unknown) => void);

    return () => {
      listeners.delete(callback as (data: unknown) => void);
    };
  }, []);

  // Обработка новых событий
  const processEvents = useCallback(() => {
    try {
      const events: SyncEvent[] = JSON.parse(localStorage.getItem(SYNC_KEY) || '[]');
      const newEvents = events.filter(e => 
        e.timestamp > lastSyncRef.current && 
        e.source !== sessionId
      );

      if (newEvents.length > 0) {
        lastSyncRef.current = Date.now();
        
        newEvents.forEach(event => {
          setLastEvent(event);
          
          // Вызываем специфичные слушатели
          const listeners = listenersRef.current.get(event.type);
          if (listeners) {
            listeners.forEach(cb => cb(event.data));
          }
          
          // Вызываем универсальные слушатели
          const universalListeners = listenersRef.current.get('*');
          if (universalListeners) {
            universalListeners.forEach(cb => cb(event));
          }
        });
      }
    } catch (error) {
      console.error('Sync error:', error);
    }
  }, [sessionId]);

  // Слушаем изменения localStorage
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === SYNC_KEY || e.key === SYNC_TIMESTAMP_KEY) {
        processEvents();
      }
    };

    window.addEventListener('storage', handleStorage);
    
    // Периодическая проверка (fallback)
    const interval = setInterval(processEvents, 300);
    
    // Первичная проверка
    processEvents();

    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, [processEvents]);

  // Принудительное обновление
  const forceRefreshAll = useCallback(() => {
    broadcast('force_refresh', { timestamp: Date.now() });
  }, [broadcast]);

  return {
    lastEvent,
    broadcast,
    subscribe,
    forceRefreshAll,
    sessionId
  };
}

// Хук для синхронизированного состояния
export function useSyncedState<T>(
  key: string,
  initialValue: T,
  syncType: SyncEventType
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const { broadcast, subscribe } = useRealtimeSync();

  useEffect(() => {
    const unsubscribe = subscribe(syncType, (eventData) => {
      const d = eventData as { key: string; value: T };
      if (d.key === key) {
        setState(d.value);
      }
    });

    return unsubscribe;
  }, [key, syncType, subscribe]);

  const setSyncedState = useCallback((value: T | ((prev: T) => T)) => {
    setState(prev => {
      const newValue = typeof value === 'function' 
        ? (value as (prev: T) => T)(prev) 
        : value;
      
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, JSON.stringify(newValue));
      }
      
      broadcast(syncType, { key, value: newValue });
      
      return newValue;
    });
  }, [key, syncType, broadcast]);

  const refresh = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(key);
      if (stored) setState(JSON.parse(stored));
    } catch (error) {
      console.error('Refresh error:', error);
    }
  }, [key]);

  return [state, setSyncedState, refresh];
}
