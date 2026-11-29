'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShopItem, Kafela, Purchase } from '@/lib/types';
import { buyItem } from '@/lib/firestore';

interface ShopProps {
  items: ShopItem[];
  kafela: Kafela;
  purchases: Purchase[];
}

export function Shop({ items, kafela, purchases }: ShopProps) {
  const [buying, setBuying] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [activeTab, setActiveTab] = useState<'shop' | 'purchases'>('shop');

  const myPurchases = purchases.filter((p) => p.kafelaId === kafela.id);

  const handleBuy = async (item: ShopItem) => {
    if (kafela.points < item.pointsCost) {
      setMessage({ text: 'نقاطك غير كافية!', type: 'error' });
      setTimeout(() => setMessage(null), 3000);
      return;
    }
    setBuying(item.id);
    try {
      const success = await buyItem(kafela.id, item);
      if (success) {
        setMessage({ text: `تم شراء ${item.nameAr} بنجاح! 🎉`, type: 'success' });
      } else {
        setMessage({ text: 'حدث خطأ، حاول مجدداً', type: 'error' });
      }
    } catch {
      setMessage({ text: 'حدث خطأ، حاول مجدداً', type: 'error' });
    } finally {
      setBuying(null);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const categoryLabels: Record<string, string> = {
    food: '🍽️ طعام وشراب',
    gift: '🎁 هدايا',
    honor: '🏆 شرف ولقب',
    activity: '🎮 نشاطات',
    memory: '📸 ذكريات',
    power: '⭐ قوى خاصة',
  };

  const categories = Array.from(new Set(items.map((i) => i.category)));

  return (
    <div className="w-full" dir="rtl">
      {/* Toast */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-xl text-white font-bold shadow-lg ${
              message.type === 'success' ? 'bg-green-600' : 'bg-red-600'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Points display */}
      <div
        className="mb-6 p-4 rounded-xl text-center border"
        style={{
          borderColor: kafela.borderColor,
          background: `linear-gradient(135deg, ${kafela.color}33, ${kafela.color}66)`,
          boxShadow: `0 0 15px ${kafela.glowColor}`,
        }}
      >
        <p className="text-sm opacity-70 mb-1" style={{ color: kafela.textColor }}>
          نقاطك الحالية
        </p>
        <p className="text-4xl font-bold" style={{ color: kafela.accentColor }}>
          {kafela.points.toLocaleString()}
        </p>
        <p className="text-sm opacity-70" style={{ color: kafela.textColor }}>
          نقطة
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {(['shop', 'purchases'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${
              activeTab === tab ? 'text-black' : 'opacity-50'
            }`}
            style={activeTab === tab ? { backgroundColor: kafela.accentColor } : { backgroundColor: `${kafela.color}44`, color: kafela.textColor }}
          >
            {tab === 'shop' ? '🏪 المتجر' : `🛍️ مشترياتي (${myPurchases.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'shop' ? (
        /* Shop items */
        <div className="space-y-6">
          {categories.map((cat) => (
            <div key={cat}>
              <h3 className="text-sm font-bold mb-3 opacity-70" style={{ color: kafela.textColor }}>
                {categoryLabels[cat] || cat}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items
                  .filter((i) => i.category === cat && i.available)
                  .map((item) => {
                    const canAfford = kafela.points >= item.pointsCost;
                    return (
                      <motion.div
                        key={item.id}
                        className="relative rounded-xl p-4 border overflow-hidden"
                        style={{
                          borderColor: `${kafela.borderColor}66`,
                          background: `linear-gradient(135deg, ${kafela.color}22, ${kafela.color}44)`,
                          opacity: canAfford ? 1 : 0.6,
                        }}
                        whileHover={canAfford ? { scale: 1.02 } : {}}
                      >
                        {/* Item image placeholder */}
                        <div
                          className="w-full h-28 rounded-lg mb-3 flex items-center justify-center text-5xl"
                          style={{ background: `${kafela.color}44` }}
                        >
                          {item.placeholderEmoji}
                        </div>

                        <h4 className="font-bold text-sm mb-1" style={{ color: kafela.textColor }}>
                          {item.nameAr}
                        </h4>
                        <p className="text-xs opacity-60 mb-3" style={{ color: kafela.textColor }}>
                          {item.description}
                        </p>

                        <div className="flex items-center justify-between">
                          <span
                            className="font-bold text-lg"
                            style={{ color: kafela.accentColor }}
                          >
                            {item.pointsCost} نقطة
                          </span>
                          <motion.button
                            onClick={() => handleBuy(item)}
                            disabled={!canAfford || buying === item.id}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                            style={{
                              backgroundColor: canAfford ? kafela.accentColor : `${kafela.color}44`,
                              color: canAfford ? '#000' : kafela.textColor,
                            }}
                            whileTap={canAfford ? { scale: 0.95 } : {}}
                          >
                            {buying === item.id ? '...' : canAfford ? 'شراء' : 'غير كافٍ'}
                          </motion.button>
                        </div>
                      </motion.div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Purchases history */
        <div className="space-y-3">
          {myPurchases.length === 0 ? (
            <div className="text-center py-12 opacity-50" style={{ color: kafela.textColor }}>
              <p className="text-4xl mb-3">🛍️</p>
              <p>لا توجد مشتريات بعد</p>
            </div>
          ) : (
            myPurchases.map((p) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center justify-between p-3 rounded-xl border"
                style={{
                  borderColor: `${kafela.borderColor}44`,
                  background: `${kafela.color}22`,
                }}
              >
                <div>
                  <p className="font-bold text-sm" style={{ color: kafela.textColor }}>
                    {p.itemName}
                  </p>
                  <p className="text-xs opacity-50" style={{ color: kafela.textColor }}>
                    {new Date(p.timestamp).toLocaleString('ar')}
                  </p>
                </div>
                <span className="font-bold text-sm" style={{ color: kafela.accentColor }}>
                  -{p.pointsCost} نقطة
                </span>
              </motion.div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
