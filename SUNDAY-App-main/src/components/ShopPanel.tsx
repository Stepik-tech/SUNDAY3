import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  ShoppingBag, Plus, Edit2, Trash2, Check, X, 
  Sparkles, CreditCard
} from 'lucide-react';
import { useShop, createShopItem, updateShopItem, deleteShopItem, createPurchase, saveUser, createNotification, createLog } from '@/hooks/useStorage';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import type { User, ShopItem } from '@/types';

interface ShopPanelProps {
  currentUser: User;
}

export default function ShopPanel({ currentUser }: ShopPanelProps) {
  const { items, refresh } = useShop();
  const { broadcast } = useRealtimeSync();
  const [isAdminDialogOpen, setIsAdminDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShopItem | null>(null);
  const [newItem, setNewItem] = useState({ name: '', description: '', price: 0, image_url: '' });
  const [purchaseSuccess, setPurchaseSuccess] = useState<number | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  const handleCreateItem = () => {
    if (!newItem.name || !newItem.description || newItem.price <= 0) return;
    
    createShopItem({
      ...newItem,
      type: 'custom',
      is_active: true,
      created_by: currentUser.id
    });
    
    broadcast('shop_updated', { action: 'create' });
    setNewItem({ name: '', description: '', price: 0, image_url: '' });
    setIsAdminDialogOpen(false);
    refresh();
  };

  const handleUpdateItem = () => {
    if (!editingItem) return;
    
    updateShopItem(editingItem.id, editingItem);
    broadcast('shop_updated', { action: 'update', itemId: editingItem.id });
    setEditingItem(null);
    refresh();
  };

  const handleDeleteItem = (itemId: number) => {
    deleteShopItem(itemId);
    broadcast('shop_updated', { action: 'delete', itemId });
    refresh();
  };

  const handlePurchase = async (item: ShopItem) => {
    setPurchaseSuccess(null);
    setPurchaseError(null);

    // Проверяем хватает ли баллов
    if (currentUser.balls < item.price) {
      setPurchaseError('Недостаточно баллов!');
      setTimeout(() => setPurchaseError(null), 3000);
      return;
    }

    // Создаем покупку
    const purchase = createPurchase({
      user_id: currentUser.id,
      username: currentUser.username,
      item_id: item.id,
      item_name: item.name,
      price: item.price,
      status: 'pending'
    });

    // Списываем баллы
    const updatedUser = { ...currentUser, balls: currentUser.balls - item.price };
    saveUser(updatedUser);

    // Применяем эффект товара
    if (item.type === 'remove_warn' && updatedUser.warns > 0) {
      saveUser({ ...updatedUser, warns: updatedUser.warns - 1 });
    } else if (item.type === 'remove_vig' && updatedUser.vigs > 0) {
      saveUser({ ...updatedUser, vigs: updatedUser.vigs - 1 });
    }

    // Уведомление
    createNotification({
      user_id: currentUser.id,
      type: 'system',
      title: 'Покупка совершена!',
      message: `Вы купили "${item.name}" за ${item.price} баллов`
    });

    // Лог
    createLog({
      type: 'purchase',
      user_id: currentUser.id,
      username: currentUser.username,
      message: `Куплен товар: ${item.name}`,
      details: { itemId: item.id, price: item.price }
    });

    broadcast('purchase_completed', { purchaseId: purchase.id });
    setPurchaseSuccess(item.id);
    setTimeout(() => setPurchaseSuccess(null), 3000);
    refresh();
  };

  const isOwner = currentUser.lvl === 6;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Магазин</h1>
          <p className="text-white/50">Баллы: <span className="text-amber-400 font-bold">{currentUser.balls}</span></p>
        </div>
        {isOwner && (
          <Button onClick={() => setIsAdminDialogOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Добавить товар
          </Button>
        )}
      </div>

      {/* Success/Error Messages */}
      <AnimatePresence>
        {purchaseSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-4 bg-emerald-500/20 border border-emerald-500/50 rounded-xl flex items-center gap-3"
          >
            <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center">
              <Check className="w-5 h-5 text-white" />
            </div>
            <span className="text-emerald-400">Покупка успешно совершена!</span>
          </motion.div>
        )}
        {purchaseError && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl flex items-center gap-3"
          >
            <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <X className="w-5 h-5 text-white" />
            </div>
            <span className="text-red-400">{purchaseError}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Items Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {items.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className="bg-white/5 border-white/10 overflow-hidden group hover:border-violet-500/50 transition-all">
                {item.image_url && (
                  <div className="h-40 overflow-hidden">
                    <img 
                      src={item.image_url} 
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                    />
                  </div>
                )}
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-white">{item.name}</h3>
                    {isOwner && (
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-7 h-7"
                          onClick={() => setEditingItem(item)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-7 h-7 text-red-400"
                          onClick={() => handleDeleteItem(item.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-white/60 mb-4">{item.description}</p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-400">
                      <Sparkles className="w-4 h-4" />
                      <span className="font-bold">{item.price}</span>
                    </div>
                    <Button 
                      size="sm"
                      onClick={() => handlePurchase(item)}
                      disabled={currentUser.balls < item.price}
                      className="gap-1"
                    >
                      <CreditCard className="w-4 h-4" />
                      Купить
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {items.length === 0 && (
        <div className="text-center py-12 text-white/40">
          <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p>Товаров пока нет</p>
        </div>
      )}

      {/* Add Item Dialog */}
      <Dialog open={isAdminDialogOpen} onOpenChange={setIsAdminDialogOpen}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Добавить товар</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <span className="text-sm text-white/80">Название</span>
              <Input
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                placeholder="Название товара"
                className="bg-white/5 border-white/10"
              />
            </div>
            <div className="space-y-2">
              <span className="text-sm text-white/80">Описание</span>
              <Textarea
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                placeholder="Описание товара"
                className="bg-white/5 border-white/10 resize-none"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <span className="text-sm text-white/80">Цена (баллы)</span>
              <Input
                type="number"
                value={newItem.price}
                onChange={(e) => setNewItem({ ...newItem, price: parseInt(e.target.value) || 0 })}
                placeholder="0"
                className="bg-white/5 border-white/10"
              />
            </div>
            <div className="space-y-2">
              <span className="text-sm text-white/80">URL изображения (опционально)</span>
              <Input
                value={newItem.image_url}
                onChange={(e) => setNewItem({ ...newItem, image_url: e.target.value })}
                placeholder="https://..."
                className="bg-white/5 border-white/10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAdminDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateItem} disabled={!newItem.name || !newItem.description || newItem.price <= 0}>
              Добавить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
        <DialogContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">Редактировать товар</DialogTitle>
          </DialogHeader>
          {editingItem && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <span className="text-sm text-white/80">Название</span>
                <Input
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="bg-white/5 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <span className="text-sm text-white/80">Описание</span>
                <Textarea
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="bg-white/5 border-white/10 resize-none"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <span className="text-sm text-white/80">Цена</span>
                <Input
                  type="number"
                  value={editingItem.price}
                  onChange={(e) => setEditingItem({ ...editingItem, price: parseInt(e.target.value) || 0 })}
                  className="bg-white/5 border-white/10"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>Отмена</Button>
            <Button onClick={handleUpdateItem}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
