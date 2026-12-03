'use client';

import { motion } from 'framer-motion';
import { Kafela } from '@/lib/types';

interface SnowflakeProps {
  id: number;
}

export function Snowflake({ id }: SnowflakeProps) {
  const left = `${(id * 7.3) % 100}%`;
  const delay = (id * 0.45) % 6;
  const duration = 8 + (id * 1.3) % 8;
  const size = 10 + (id * 3) % 12;

  return (
    <motion.div
      className="absolute text-[#93C5FD] pointer-events-none select-none"
      style={{ left, top: -30, fontSize: size, opacity: 0.45 }}
      animate={{ y: '105vh', rotate: 180 * (id % 2 === 0 ? 1 : -1) }}
      transition={{ duration, delay, repeat: Infinity, ease: 'linear' }}
    >
      ❄
    </motion.div>
  );
}

interface KafelaCardProps {
  kafela: Kafela;
  onClick: () => void;
  rank: number;
}

export function KafelaCard({ kafela, onClick, rank }: KafelaCardProps) {
  const rankLabels = ['المركز الأول', 'المركز الثاني', 'المركز الثالث', 'المركز الرابع'];

  return (
    <motion.button
      onClick={onClick}
      className="relative w-full bg-white text-right p-5 cursor-pointer border border-slate-200 border-t-4 shadow-sm hover:shadow-md transition-shadow"
      style={{
        borderTopColor: kafela.color,
      }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      {/* Top row: Rank + Icon */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
        <span
          className="text-xs font-bold px-2 py-0.5 border"
          style={{
            color: kafela.color,
            borderColor: `${kafela.color}40`,
            backgroundColor: `${kafela.color}0D`,
          }}
        >
          #{rank} · {rankLabels[rank - 1]}
        </span>
        <span className="text-2xl">{kafela.icon}</span>
      </div>

      {/* Name & Description */}
      <h2
        className="text-xl font-bold mb-1 font-arabic"
        style={{ color: kafela.textColor }}
      >
        {kafela.nameAr}
      </h2>
      <p className="text-xs text-slate-500 mb-4">
        {kafela.description}
      </p>

      {/* Points Row */}
      <div className="flex items-baseline justify-between pt-3 border-t border-slate-100">
        <span className="text-xs font-semibold text-slate-500">رصيد النقاط</span>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-black" style={{ color: kafela.color }}>
            {kafela.points.toLocaleString()}
          </span>
          <span className="text-xs text-slate-500">نقطة</span>
        </div>
      </div>

      {/* Leaders */}
      {kafela.leaders && kafela.leaders.length > 0 && (
        <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
          <span className="text-xs text-slate-400">القيادة:</span>
          {kafela.leaders.map((leader, i) => (
            <span
              key={i}
              className="text-xs px-2 py-0.5 bg-slate-100 text-slate-700 font-medium"
            >
              {leader}
            </span>
          ))}
        </div>
      )}
    </motion.button>
  );
}

interface LeaderboardProps {
  kafelas: Kafela[];
}

export function Leaderboard({ kafelas }: LeaderboardProps) {
  const sorted = [...kafelas].sort((a, b) => b.points - a.points);
  const max = Math.max(sorted[0]?.points || 1, 1);

  return (
    <div className="space-y-4">
      {sorted.map((k, i) => (
        <div key={k.id} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className="w-6 text-center font-bold text-slate-500">#{i + 1}</span>
              <span>{k.icon}</span>
              <span className="font-bold text-slate-800">{k.nameAr}</span>
            </div>
            <span className="font-black" style={{ color: k.color }}>
              {k.points.toLocaleString()} نقطة
            </span>
          </div>
          <div className="h-2.5 bg-slate-100 border border-slate-200 overflow-hidden">
            <motion.div
              className="h-full"
              style={{ backgroundColor: k.color }}
              initial={{ width: 0 }}
              animate={{ width: `${(k.points / max) * 100}%` }}
              transition={{ duration: 0.6 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
