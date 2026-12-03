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
        setMessage({ text: `تم شراء ${item.nameAr} بنجاح!`, type: 'success' });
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
    food: 'طعام وشراب',
    gift: 'هدايا',
    honor: 'شرف وألقاب',
    activity: 'نشاطات',
    memory: 'ذكريات',
    power: 'قوى خاصة',
  };

  const categories = Array.from(new Set(items.map((i) => i.category)));

  return (
    <div className="w-full" dir="rtl">
      {/* Toast */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 text-white font-bold shadow-lg border ${
              message.type === 'success'
                ? 'bg-emerald-700 border-emerald-900'
                : 'bg-red-700 border-red-900'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Points summary bar */}
      <div
        className="mb-5 p-4 bg-white border border-slate-200 border-r-4 flex items-center justify-between"
        style={{ borderRightColor: kafela.color }}
      >
        <div>
          <p className="text-xs text-slate-500">الرصيد المتاح للشراء</p>
          <p className="text-lg font-bold text-slate-800">{kafela.nameAr}</p>
        </div>
        <div className="text-left">
          <span className="text-3xl font-black" style={{ color: kafela.color }}>
            {kafela.points.toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 mr-1">نقطة</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 border border-slate-300 bg-white mb-6">
        {(['shop', 'purchases'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-2.5 text-sm font-bold transition-colors cursor-pointer ${
              activeTab === tab
                ? 'text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
            style={activeTab === tab ? { backgroundColor: kafela.color } : undefined}
          >
            {tab === 'shop' ? 'المتجر' : `المشتريات (${myPurchases.length})`}
          </button>
        ))}
      </div>

      {activeTab === 'shop' ? (
        <div className="space-y-6">
          {categories.map((cat) => (
            <div key={cat}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 pb-1 border-b border-slate-200">
                {categoryLabels[cat] || cat}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {items
                  .filter((i) => i.category === cat && i.available)
                  .map((item) => {
                    const canAfford = kafela.points >= item.pointsCost;
                    return (
                      <div
                        key={item.id}
                        className={`bg-white border border-slate-200 p-4 flex flex-col justify-between ${
                          canAfford ? '' : 'opacity-65'
                        }`}
                      >
                        <div>
                          <div className="w-full h-24 bg-[#F2F6FA] border border-slate-200 mb-3 flex items-center justify-center text-4xl">
                            {item.placeholderEmoji}
                          </div>
                          <h4 className="font-bold text-sm text-slate-900 mb-1">
                            {item.nameAr}
                          </h4>
                          <p className="text-xs text-slate-500 mb-4">
                            {item.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <span className="font-black text-base" style={{ color: kafela.color }}>
                            {item.pointsCost} نقطة
                          </span>
                          <button
                            onClick={() => handleBuy(item)}
                            disabled={!canAfford || buying === item.id}
                            className="px-4 py-1.5 text-xs font-bold text-white cursor-pointer disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
                            style={canAfford ? { backgroundColor: kafela.color } : undefined}
                          >
                            {buying === item.id ? '...' : canAfford ? 'شراء' : 'غير كافٍ'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 divide-y divide-slate-100">
          {myPurchases.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <p className="text-3xl mb-2">🛍️</p>
              <p className="text-sm">لا توجد مشتريات بعد</p>
            </div>
          ) : (
            myPurchases.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-4"
              >
                <div>
                  <p className="font-bold text-sm text-slate-900">{p.itemName}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(p.timestamp).toLocaleString('ar')}
                  </p>
                </div>
                <span className="font-bold text-sm text-red-700">
                  -{p.pointsCost} نقطة
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
