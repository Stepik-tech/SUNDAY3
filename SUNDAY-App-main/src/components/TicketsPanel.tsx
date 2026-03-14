import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { 
  Ticket, Plus, Search, MessageSquare, Check, 
  Trash2
} from 'lucide-react';
import { 
  useTickets, createTicket, updateTicket, 
  createNotification, createLog
} from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User, Ticket as TicketType } from '@/types';
// No additional imports needed

interface TicketsPanelProps {
  currentUser: User;
}

// Звук уведомления о новом тикете
const playTicketSound = () => {
  const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZURE');
  audio.volume = 0.3;
  audio.play().catch(() => {});
};

export default function TicketsPanel({ currentUser }: TicketsPanelProps) {
  const [filter, setFilter] = useState<'all' | 'open' | 'answered' | 'closed'>('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isAnswerOpen, setIsAnswerOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null);
  const [newTicketText, setNewTicketText] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const { tickets, refresh } = useTickets();
  const { subscribe, broadcast } = useRealtimeSync();

  // Подписка на новые тикеты для звукового уведомления
  useEffect(() => {
    const unsubscribe = subscribe('ticket_created', (eventData) => {
      const d = eventData as { ticket: TicketType };
      const ticket = d.ticket;
      // Звук только для админов с уровнем 3+
      if (currentUser.lvl >= 3 && ticket.user_id !== currentUser.id) {
        playTicketSound();
      }
    });
    return unsubscribe;
  }, [subscribe, currentUser.lvl, currentUser.id]);

  const filteredTickets = tickets.filter(ticket => {
    const matchesFilter = filter === 'all' || ticket.status === filter;
    const matchesSearch = 
      ticket.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.text.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Пользователи видят только свои тикеты
    if (currentUser.lvl < 3) {
      return ticket.user_id === currentUser.id && matchesFilter && matchesSearch;
    }
    
    return matchesFilter && matchesSearch;
  });

  const handleCreateTicket = () => {
    if (!newTicketText.trim()) return;

    const ticket = createTicket({
      user_id: currentUser.id,
      username: currentUser.display_name,
      text: newTicketText,
      user_avatar: currentUser.avatar_url,
      user_lvl: currentUser.lvl,
      user_rank: currentUser.rank
    });

    broadcast('ticket_created', { ticket });
    
    createLog({
      type: 'ticket',
      user_id: currentUser.id,
      username: currentUser.username,
      message: `Создан тикет #${ticket.id}`
    });

    setNewTicketText('');
    setIsCreateOpen(false);
    refresh();
  };

  const handleAnswerTicket = () => {
    if (!selectedTicket || !answerText.trim()) return;
    
    // Проверка на пробелы/точки
    const trimmedAnswer = answerText.trim();
    if (trimmedAnswer.length < 3 || /^[.\s]+$/.test(trimmedAnswer)) {
      return; // Нельзя отправить пустой или некорректный ответ
    }

    updateTicket(selectedTicket.id, {
      status: 'answered',
      answer_text: answerText,
      answered_by: currentUser.id,
      answered_at: new Date().toISOString(),
      is_read: false
    });

    broadcast('ticket_answered', { 
      ticketId: selectedTicket.id, 
      answerText, 
      answeredBy: currentUser.id 
    });

    // Уведомление пользователю
    createNotification({
      user_id: selectedTicket.user_id,
      type: 'ticket',
      title: 'Ответ на тикет',
      message: `На ваш тикет #${selectedTicket.id} получен ответ`
    });

    createLog({
      type: 'ticket',
      user_id: currentUser.id,
      username: currentUser.username,
      target_id: selectedTicket.user_id,
      target_username: selectedTicket.username,
      message: `Ответ на тикет #${selectedTicket.id}`
    });

    setAnswerText('');
    setIsAnswerOpen(false);
    setSelectedTicket(null);
    refresh();
  };

  const handleCloseTicket = () => {
    if (!selectedTicket) return;

    // Нельзя закрыть без ответа
    if (selectedTicket.status === 'open') {
      return;
    }

    updateTicket(selectedTicket.id, {
      status: 'closed',
      closed_at: new Date().toISOString(),
      closed_by: currentUser.id
    });

    broadcast('ticket_updated', { ticketId: selectedTicket.id, status: 'closed' });
    refresh();
  };

  const handleDeleteTicket = () => {
    if (!selectedTicket || !deleteReason.trim()) return;

    updateTicket(selectedTicket.id, {
      status: 'closed',
      closed_at: new Date().toISOString(),
      closed_by: currentUser.id,
      delete_reason: deleteReason
    });

    broadcast('ticket_deleted', { 
      ticketId: selectedTicket.id, 
      deletedBy: currentUser.id,
      reason: deleteReason
    });

    createLog({
      type: 'ticket',
      user_id: currentUser.id,
      username: currentUser.username,
      message: `Удален тикет #${selectedTicket.id}. Причина: ${deleteReason}`
    });

    setDeleteReason('');
    setIsDeleteOpen(false);
    setSelectedTicket(null);
    refresh();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/50">Открыт</Badge>;
      case 'answered':
        return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50">Отвечен</Badge>;
      case 'closed':
        return <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/50">Закрыт</Badge>;
      default:
        return null;
    }
  };

  const canAnswerTickets = currentUser.lvl >= 3;
  const canDeleteTickets = currentUser.lvl >= 4;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Тикеты</h1>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Создать тикет
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <Input
            placeholder="Поиск тикетов..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white/5 border-white/10"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'open', 'answered', 'closed'] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f === 'all' ? 'Все' : f === 'open' ? 'Открытые' : f === 'answered' ? 'Отвеченные' : 'Закрытые'}
            </Button>
          ))}
        </div>
      </div>

      {/* Tickets List */}
      <div className="space-y-3">
        <AnimatePresence>
          {filteredTickets.map((ticket) => (
            <motion.div
              key={ticket.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="bg-white/5 border-white/10 hover:bg-white/10 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <img 
                      src={ticket.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${ticket.username}`}
                      alt={ticket.username}
                      className="w-10 h-10 rounded-full"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <span className="font-medium text-white">{ticket.username}</span>
                        {getStatusBadge(ticket.status)}
                        <span className="text-xs text-white/40">
                          #{ticket.id} • {new Date(ticket.created_at).toLocaleDateString('ru-RU')}
                        </span>
                      </div>
                      <p className="text-white/70 mb-3">{ticket.text}</p>
                      
                      {ticket.answer_text && (
                        <div className="p-3 bg-violet-500/10 border border-violet-500/30 rounded-lg mb-3">
                          <p className="text-sm text-violet-300 mb-1">Ответ:</p>
                          <p className="text-white/80">{ticket.answer_text}</p>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {canAnswerTickets && ticket.status === 'open' && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedTicket(ticket);
                              setIsAnswerOpen(true);
                            }}
                          >
                            <MessageSquare className="w-4 h-4 mr-1" />
                            Ответить
                          </Button>
                        )}
                        
                        {canAnswerTickets && ticket.status === 'answered' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedTicket(ticket);
                              handleCloseTicket();
                            }}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Закрыть
                          </Button>
                        )}

                        {canDeleteTickets && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-400 hover:text-red-300"
                            onClick={() => {
                              setSelectedTicket(ticket);
                              setIsDeleteOpen(true);
                            }}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Удалить
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredTickets.length === 0 && (
          <div className="text-center py-12 text-white/40">
            <Ticket className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>Тикетов не найдено</p>
          </div>
        )}
      </div>

      {/* Create Ticket Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Создать тикет</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Textarea
              value={newTicketText}
              onChange={(e) => setNewTicketText(e.target.value)}
              placeholder="Опишите вашу проблему..."
              className="bg-white/5 border-white/10 resize-none"
              rows={5}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateTicket} disabled={!newTicketText.trim()}>
              Создать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Answer Ticket Dialog */}
      <Dialog open={isAnswerOpen} onOpenChange={setIsAnswerOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Ответить на тикет</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedTicket && (
              <div className="p-3 bg-white/5 rounded-lg">
                <p className="text-sm text-white/50 mb-1">Вопрос:</p>
                <p className="text-white/80">{selectedTicket.text}</p>
              </div>
            )}
            <Textarea
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Введите ответ..."
              className="bg-white/5 border-white/10 resize-none"
              rows={5}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAnswerOpen(false)}>Отмена</Button>
            <Button 
              onClick={handleAnswerTicket} 
              disabled={!answerText.trim() || answerText.trim().length < 3 || /^[.\s]+$/.test(answerText.trim())}
            >
              Отправить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Ticket Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Удалить тикет</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-white/60">Вы уверены, что хотите удалить этот тикет? Это действие нельзя отменить.</p>
            <div className="space-y-2">
              <span className="text-sm text-white/80">Причина удаления <span className="text-red-400">*</span></span>
              <Textarea
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Укажите причину удаления..."
                className="bg-white/5 border-white/10 resize-none"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Отмена</Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteTicket}
              disabled={!deleteReason.trim()}
            >
              Удалить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
