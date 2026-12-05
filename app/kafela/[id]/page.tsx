'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { Kafela, KafelaId, ShopItem, Purchase } from '@/lib/types';
import { KAFELAS, DEFAULT_KAFELA_PINS } from '@/lib/constants';
import { subscribeKafelas, subscribeShop, subscribePurchases } from '@/lib/firestore';
import { Shop } from '@/components/Shop';
import { Leaderboard, Snowflake } from '@/components/KafelaCard';

type Tab = 'home' | 'shop' | 'leaderboard';

export default function KafelaPage() {
  const params = useParams();
  const router = useRouter();
  const kafelaId = params?.id as string;

  const [kafelas, setKafelas] = useState<Record<string, Kafela>>({});
  const [loaded, setLoaded] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('home');

  const kafela = kafelas[kafelaId] || KAFELAS[kafelaId as KafelaId];
  const expectedPin =
    kafelas[kafelaId]?.pin || DEFAULT_KAFELA_PINS[kafelaId as KafelaId] || '';

  useEffect(() => {
    if (!kafelaId || !KAFELAS[kafelaId as KafelaId]) {
      router.push('/');
      return;
    }
    const unsubs = [
      subscribeKafelas((data) => {
        setKafelas(data);
        setLoaded(true);
      }),
      subscribeShop(setShopItems),
      subscribePurchases(setPurchases),
    ];
    return () => unsubs.forEach((u) => u());
  }, [kafelaId, router]);

  useEffect(() => {
    if (!loaded || !expectedPin) return;
    const savedPin = typeof window !== 'undefined' ? localStorage.getItem(`kafela_pin_${kafelaId}`) : null;
    setUnlocked(savedPin === expectedPin);
  }, [loaded, expectedPin, kafelaId]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === expectedPin) {
      localStorage.setItem(`kafela_pin_${kafelaId}`, expectedPin);
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('كلمة المرور غير صحيحة');
    }
  };

  if (!kafela) return null;

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-4" dir="rtl">
        <p className="text-sm font-bold text-slate-600">جاري التحميل...</p>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-4" dir="rtl">
        <div
          className="w-full max-w-sm bg-white border border-slate-200 border-t-4 p-6 shadow-sm"
          style={{ borderTopColor: kafela.color }}
        >
          <div className="text-center mb-5">
            <div className="text-4xl mb-2">{kafela.icon}</div>
            <h1 className="text-xl font-black text-slate-900 mb-1">{kafela.nameAr}</h1>
            <p className="text-xs text-slate-500">أدخل كلمة مرور القافلة للدخول</p>
          </div>
          <form onSubmit={handleUnlock} className="space-y-4">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full bg-[#F8FAFC] px-4 py-3 text-slate-900 text-center text-lg outline-none border border-slate-300 focus:border-slate-900 tracking-widest"
              placeholder="••••"
              dir="ltr"
              autoFocus
            />
            {pinError && <p className="text-red-700 text-xs text-center font-bold">{pinError}</p>}
            <button
              type="submit"
              className="w-full py-3 text-white font-bold text-sm cursor-pointer transition-colors"
              style={{ backgroundColor: kafela.color }}
            >
              دخول القافلة
            </button>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="w-full py-2 text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
            >
              ← العودة للرئيسية
            </button>
          </form>
        </div>
      </div>
    );
  }

  const rank =
    Object.values(kafelas)
      .sort((a, b) => b.points - a.points)
      .findIndex((k) => k.id === kafelaId) + 1 || 1;

  return (
    <div className="min-h-screen bg-[#F2F6FA] relative overflow-hidden" dir="rtl">
      {/* Subtle Snowflakes */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {Array.from({ length: 12 }, (_, i) => (
          <Snowflake key={i} id={i} />
        ))}
      </div>

      {/* Top Kafela + Christmas Header */}
      <header
        className="sticky top-0 z-30 text-white border-b-4 border-[#B45309] shadow-sm"
        style={{ backgroundColor: kafela.color }}
      >
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="text-xs font-bold px-3 py-1.5 bg-white/15 hover:bg-white/25 border border-white/25 cursor-pointer transition-colors"
          >
            ← الرئيسية
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xl">{kafela.icon}</span>
            <h1 className="font-bold text-lg">{kafela.nameAr}</h1>
          </div>
          <div className="text-xs font-bold px-2.5 py-1 bg-black/20 border border-white/20">
            المركز #{rank}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="relative z-10 max-w-2xl mx-auto px-4 pb-28 pt-6">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-4"
            >
              {/* Hero Score Box */}
              <div
                className="bg-white border border-slate-200 border-t-4 p-6 text-center shadow-xs"
                style={{ borderTopColor: kafela.color }}
              >
                <div className="text-4xl mb-2">{kafela.icon}</div>
                <h2 className="text-2xl font-black mb-1" style={{ color: kafela.textColor }}>
                  {kafela.nameAr}
                </h2>
                <p className="text-xs text-slate-500 mb-5">{kafela.description}</p>

                <div className="inline-block bg-[#F2F6FA] border border-slate-200 px-8 py-4">
                  <p className="text-xs font-semibold text-slate-500 mb-1">النقاط الحالية</p>
                  <p className="text-5xl font-black" style={{ color: kafela.color }}>
                    {(kafela.points || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'المركز', value: `#${rank}` },
                  { label: 'النقاط', value: (kafela.points || 0).toLocaleString() },
                  { label: 'المشتريات', value: purchases.filter((p) => p.kafelaId === kafelaId).length },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-3 bg-white border border-slate-200 text-center"
                  >
                    <div className="text-xl font-black" style={{ color: kafela.color }}>
                      {stat.value}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Leaders Box */}
              <div className="bg-white border border-slate-200 p-4">
                <h3 className="text-xs font-bold text-slate-500 mb-2">قيادة القافلة</h3>
                {kafela.leaders && kafela.leaders.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {kafela.leaders.map((leader, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 bg-[#F2F6FA] border border-slate-200 text-sm font-bold text-slate-800"
                      >
                        {leader}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">لم يتم تعيين القيادة بعد</p>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'shop' && (
            <motion.div
              key="shop"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              <Shop items={shopItems} kafela={kafela} allKafelas={kafelas} purchases={purchases} />
            </motion.div>
          )}

          {activeTab === 'leaderboard' && (
            <motion.div
              key="leaderboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-4"
            >
              <div className="bg-white border border-slate-200 border-t-4 border-t-[#9E1B1B] p-5">
                <h2 className="text-lg font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100">
                  ترتيب القوافل
                </h2>
                <Leaderboard kafelas={Object.values(kafelas)} />
              </div>

              <div className="text-center py-4 text-slate-500 text-xs">
                🎄 ميلاد مجيد · كل عام وأنتم بخير 🎄
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-300 shadow-sm">
        <div className="max-w-2xl mx-auto grid grid-cols-3 divide-x divide-x-reverse divide-slate-200">
          {([
            { key: 'home', label: 'الرئيسية', emoji: kafela.icon },
            { key: 'shop', label: 'المتجر', emoji: '🏪' },
            { key: 'leaderboard', label: 'الترتيب', emoji: '🏆' },
          ] as const).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex flex-col items-center gap-0.5 py-2.5 cursor-pointer transition-colors ${
                  active ? 'text-white font-bold' : 'text-slate-600 hover:bg-slate-50'
                }`}
                style={active ? { backgroundColor: kafela.color } : undefined}
              >
                <span className="text-base">{tab.emoji}</span>
                <span className="text-xs">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
