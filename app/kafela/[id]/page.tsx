'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { Kafela, KafelaId, ShopItem, Purchase } from '@/lib/types';
import { KAFELAS } from '@/lib/constants';
import { subscribeKafelas, subscribeShop, subscribePurchases } from '@/lib/firestore';
import { Shop } from '@/components/Shop';
import { Leaderboard } from '@/components/KafelaCard';

type Tab = 'home' | 'shop' | 'leaderboard';

export default function KafelaPage() {
  const params = useParams();
  const router = useRouter();
  const kafelaId = params?.id as string;

  const [kafelas, setKafelas] = useState<Record<string, Kafela>>({});
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [loaded, setLoaded] = useState(false);

  const kafela = kafelas[kafelaId] || KAFELAS[kafelaId as KafelaId];

  useEffect(() => {
    if (!kafelaId || !KAFELAS[kafelaId as KafelaId]) {
      router.push('/');
      return;
    }
    const unsubs = [
      subscribeKafelas((data) => { setKafelas(data); setLoaded(true); }),
      subscribeShop(setShopItems),
      subscribePurchases(setPurchases),
    ];
    return () => unsubs.forEach((u) => u());
  }, [kafelaId, router]);

  if (!kafela) return null;

  const rank = Object.values(kafelas)
    .sort((a, b) => b.points - a.points)
    .findIndex((k) => k.id === kafelaId) + 1 || 1;

  const rankEmoji = ['🥇', '🥈', '🥉', '4️⃣'][rank - 1];

  return (
    <div
      className="min-h-screen relative overflow-hidden"
      style={{ background: `linear-gradient(160deg, #050510 0%, ${kafela.color}22 50%, #050510 100%)` }}
      dir="rtl"
    >
      {/* Background pattern */}
      <div
        className="fixed inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 20% 20%, ${kafela.accentColor} 0%, transparent 50%), radial-gradient(circle at 80% 80%, ${kafela.color} 0%, transparent 50%)`,
        }}
      />

      {/* Floating Christmas elements */}
      <div className="fixed top-10 right-5 text-4xl animate-bounce opacity-20" style={{ animationDuration: '3s' }}>🎄</div>
      <div className="fixed top-20 left-5 text-3xl animate-bounce opacity-20" style={{ animationDuration: '4s', animationDelay: '1s' }}>⭐</div>
      <div className="fixed bottom-20 right-10 text-2xl animate-bounce opacity-15" style={{ animationDuration: '5s' }}>❄️</div>

      {/* Header */}
      <div
        className="sticky top-0 z-30 px-4 py-3 border-b"
        style={{
          background: `${kafela.color}cc`,
          borderColor: `${kafela.borderColor}44`,
          backdropFilter: 'blur(12px)',
          boxShadow: `0 4px 20px ${kafela.glowColor}`,
        }}
      >
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="text-sm opacity-70 hover:opacity-100 transition-opacity"
            style={{ color: kafela.textColor }}
          >
            ← رجوع
          </button>
          <div className="text-center">
            <div className="flex items-center gap-2 justify-center">
              <span className="text-xl">{kafela.icon}</span>
              <h1 className="font-bold text-lg" style={{ color: kafela.textColor }}>
                {kafela.nameAr}
              </h1>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs opacity-60" style={{ color: kafela.textColor }}>المركز</span>
            <div className="text-xl">{rankEmoji}</div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 pb-32 pt-4">
        {/* Points hero */}
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center pt-6 pb-8"
            >
              {/* Big points display */}
              <motion.div
                className="inline-block mb-6"
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <div
                  className="w-48 h-48 mx-auto rounded-full flex flex-col items-center justify-center border-4"
                  style={{
                    borderColor: kafela.borderColor,
                    background: `radial-gradient(circle, ${kafela.color}88 0%, ${kafela.color}22 100%)`,
                    boxShadow: `0 0 60px ${kafela.glowColor}, inset 0 0 40px ${kafela.color}44`,
                  }}
                >
                  <span className="text-5xl mb-1">{kafela.icon}</span>
                  <span className="text-4xl font-bold" style={{ color: kafela.accentColor }}>
                    {(kafela.points || 0).toLocaleString()}
                  </span>
                  <span className="text-sm opacity-70" style={{ color: kafela.textColor }}>نقطة</span>
                </div>
              </motion.div>

              <h2 className="text-3xl font-bold mb-2" style={{ color: kafela.textColor }}>
                {kafela.nameAr}
              </h2>
              <p className="opacity-60 mb-6" style={{ color: kafela.textColor }}>
                {kafela.description}
              </p>

              {/* Leaders */}
              {kafela.leaders && kafela.leaders.length > 0 && (
                <div
                  className="inline-flex flex-col items-center gap-2 px-6 py-4 rounded-2xl border mb-6"
                  style={{
                    borderColor: `${kafela.borderColor}66`,
                    background: `${kafela.color}22`,
                  }}
                >
                  <span className="text-xs opacity-60" style={{ color: kafela.textColor }}>
                    👤 قيادة القافلة
                  </span>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {kafela.leaders.map((leader, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 rounded-full text-sm font-bold"
                        style={{ background: `${kafela.accentColor}33`, color: kafela.textColor }}
                      >
                        {leader}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick stats */}
              <div className="grid grid-cols-3 gap-3 mt-6">
                {[
                  { label: 'المركز', value: rankEmoji, sub: `من 4` },
                  { label: 'النقاط', value: (kafela.points || 0).toLocaleString(), sub: 'نقطة' },
                  { label: 'المشتريات', value: purchases.filter((p) => p.kafelaId === kafelaId).length, sub: 'عنصر' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-3 rounded-xl border text-center"
                    style={{ borderColor: `${kafela.borderColor}44`, background: `${kafela.color}22` }}
                  >
                    <div className="text-xl font-bold" style={{ color: kafela.accentColor }}>
                      {stat.value}
                    </div>
                    <div className="text-xs opacity-60" style={{ color: kafela.textColor }}>
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === 'shop' && (
            <motion.div
              key="shop"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="pt-4"
            >
              <Shop items={shopItems} kafela={kafela} purchases={purchases} />
            </motion.div>
          )}

          {activeTab === 'leaderboard' && (
            <motion.div
              key="leaderboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="pt-4"
            >
              <h2 className="text-xl font-bold text-white mb-6 text-center">🏆 ترتيب القوافل</h2>
              <div
                className="p-6 rounded-2xl border"
                style={{ borderColor: `${kafela.borderColor}44`, background: `${kafela.color}11` }}
              >
                <Leaderboard kafelas={Object.values(kafelas)} />
              </div>

              {/* Event Christmas decoration */}
              <div className="mt-8 text-center space-y-2">
                <p className="text-4xl">🎄🌟🎄</p>
                <p className="text-white/60 text-sm">كل عام وأنتم بخير</p>
                <p className="text-white/40 text-xs">ميلاد مجيد</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom nav */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 px-4 py-3 border-t"
        style={{
          background: `${kafela.color}ee`,
          borderColor: `${kafela.borderColor}44`,
          backdropFilter: 'blur(12px)',
        }}
      >
        <div className="max-w-2xl mx-auto grid grid-cols-3 gap-2">
          {([
            { key: 'home', label: 'الرئيسية', emoji: kafela.icon },
            { key: 'shop', label: 'المتجر', emoji: '🏪' },
            { key: 'leaderboard', label: 'الترتيب', emoji: '🏆' },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className="flex flex-col items-center gap-1 py-2 rounded-xl transition-all"
              style={{
                background: activeTab === tab.key ? `${kafela.accentColor}33` : 'transparent',
                color: activeTab === tab.key ? kafela.accentColor : `${kafela.textColor}88`,
              }}
            >
              <span className="text-xl">{tab.emoji}</span>
              <span className="text-xs font-bold">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
