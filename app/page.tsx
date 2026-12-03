'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Kafela } from '@/lib/types';
import { KAFELAS, KAFELA_IDS } from '@/lib/constants';
import { subscribeKafelas, initializeData } from '@/lib/firestore';
import { KafelaCard, Snowflake, Leaderboard } from '@/components/KafelaCard';

const SNOW_COUNT = 18;

export default function HomePage() {
  const router = useRouter();
  const [kafelas, setKafelas] = useState<Record<string, Kafela>>(
    Object.fromEntries(KAFELA_IDS.map((id) => [id, { ...KAFELAS[id] }]))
  );
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    initializeData().catch(console.error);

    const unsub = subscribeKafelas((data) => {
      setKafelas((prev) => ({ ...prev, ...data }));
    });
    return unsub;
  }, []);

  const sortedKafelas = KAFELA_IDS
    .map((id) => kafelas[id])
    .sort((a, b) => b.points - a.points);

  const ranks: Record<string, number> = {};
  sortedKafelas.forEach((k, i) => { ranks[k.id] = i + 1; });

  return (
    <div className="min-h-screen bg-[#F2F6FA] relative overflow-hidden" dir="rtl">
      {/* Subtle Cold Snowflakes */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {Array.from({ length: SNOW_COUNT }, (_, i) => (
          <Snowflake key={i} id={i} />
        ))}
      </div>

      {/* Top Christmas Red Banner */}
      <header className="relative z-10 bg-[#9E1B1B] text-white border-b-4 border-[#B45309] shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-8 text-center">
          <div className="flex justify-center gap-3 text-2xl mb-3">
            <span>🎄</span>
            <span>⭐</span>
            <span>🎄</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-2">
            احتفال عيد الميلاد
          </h1>
          <p className="text-red-100 text-sm font-semibold">
            نظام نقاط القوافل · ميلاد مجيد وكل عام وأنتم بخير
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-3xl mx-auto px-4 py-8 pb-16">
        {/* Section Heading */}
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-300">
          <h2 className="text-sm font-bold text-slate-700">اختر قافلتك</h2>
          <span className="text-xs text-slate-500">تحديث مباشر</span>
        </div>

        {/* Kafela Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          {sortedKafelas.map((kafela, i) => (
            <KafelaCard
              key={kafela.id}
              kafela={kafela}
              rank={ranks[kafela.id] || i + 1}
              onClick={() => router.push(`/kafela/${kafela.id}`)}
            />
          ))}
        </div>

        {/* Leaderboard Toggle */}
        <button
          onClick={() => setShowLeaderboard((v) => !v)}
          className="w-full py-3 bg-white border border-slate-300 border-r-4 border-r-[#9E1B1B] text-slate-800 font-bold text-sm hover:bg-slate-50 transition-colors cursor-pointer mb-4 shadow-xs"
        >
          {showLeaderboard ? '▲ إخفاء الترتيب العام' : '🏆 عرض الترتيب العام للقوافل'}
        </button>

        <AnimatePresence>
          {showLeaderboard && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-8"
            >
              <div className="p-5 bg-white border border-slate-200 shadow-xs">
                <Leaderboard kafelas={sortedKafelas} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Admin link */}
        <div className="text-center pt-4 border-t border-slate-200">
          <button
            onClick={() => router.push('/admin')}
            className="text-xs font-semibold text-slate-500 hover:text-[#9E1B1B] transition-colors cursor-pointer underline underline-offset-4"
          >
            دخول المشرف (Admin)
          </button>
        </div>
      </main>
    </div>
  );
}
