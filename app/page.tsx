'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Kafela } from '@/lib/types';
import { KAFELAS, KAFELA_IDS } from '@/lib/constants';
import { subscribeKafelas, initializeData } from '@/lib/firestore';
import { KafelaCard, Snowflake, Leaderboard } from '@/components/KafelaCard';

const SNOW_COUNT = 20;

export default function HomePage() {
  const router = useRouter();
  const [kafelas, setKafelas] = useState<Record<string, Kafela>>(
    Object.fromEntries(KAFELA_IDS.map((id) => [id, { ...KAFELAS[id] }]))
  );
  const [initialized, setInitialized] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  useEffect(() => {
    initializeData()
      .then(() => setInitialized(true))
      .catch(console.error);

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
    <div className="min-h-screen bg-[#050510] relative overflow-hidden" dir="rtl">
      {/* Snowflakes */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {Array.from({ length: SNOW_COUNT }, (_, i) => (
          <Snowflake key={i} id={i} />
        ))}
      </div>

      {/* Background gradient blobs */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-900/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-green-900/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-yellow-900/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 pb-16 pt-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <div className="flex justify-center gap-3 text-4xl mb-4">
            <span className="animate-bounce" style={{ animationDelay: '0s' }}>🎄</span>
            <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>⭐</span>
            <span className="animate-bounce" style={{ animationDelay: '0.4s' }}>🎄</span>
          </div>

          <h1 className="text-4xl font-bold text-white mb-2 drop-shadow-lg">
            احتفال{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-yellow-400 to-green-400">
              عيد الميلاد
            </span>
          </h1>
          <p className="text-gray-400 text-sm mb-1">نظام نقاط القوافل</p>
          <p className="text-gray-500 text-xs">ميلاد مجيد وكل عام وأنتم بخير 🙏</p>
        </motion.div>

        {/* Stars/decorations row */}
        <div className="flex justify-center gap-6 mb-8 text-2xl opacity-40">
          <span>✨</span>
          <span>🕊️</span>
          <span>✝️</span>
          <span>🕊️</span>
          <span>✨</span>
        </div>

        {/* Kafela cards */}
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

        {/* Leaderboard toggle */}
        <motion.button
          onClick={() => setShowLeaderboard((v) => !v)}
          className="w-full py-3 rounded-2xl border border-yellow-700/50 text-yellow-400 font-bold text-sm bg-yellow-900/10 hover:bg-yellow-900/20 transition-colors mb-4"
          whileTap={{ scale: 0.98 }}
        >
          {showLeaderboard ? '▲ إخفاء الترتيب' : '🏆 عرض الترتيب الكامل'}
        </motion.button>

        <AnimatePresence>
          {showLeaderboard && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-8"
            >
              <div className="p-6 rounded-2xl border border-yellow-700/30 bg-yellow-900/10">
                <Leaderboard kafelas={sortedKafelas} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Admin link */}
        <div className="text-center">
          <button
            onClick={() => router.push('/admin')}
            className="text-xs text-gray-600 hover:text-gray-400 transition-colors underline underline-offset-2"
          >
            🔐 دخول المشرف
          </button>
        </div>
      </div>
    </div>
  );
}
