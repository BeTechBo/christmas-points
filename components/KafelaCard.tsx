'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KAFELAS } from '@/lib/constants';
import { KafelaId, Kafela } from '@/lib/types';

interface SnowflakeProps {
  id: number;
}

function Snowflake({ id }: SnowflakeProps) {
  const left = `${(id * 7.3) % 100}%`;
  const delay = (id * 0.37) % 5;
  const duration = 6 + (id * 1.1) % 8;
  const size = 8 + (id * 3) % 16;

  return (
    <motion.div
      className="absolute text-white pointer-events-none select-none"
      style={{ left, top: -40, fontSize: size, opacity: 0.7 }}
      animate={{ y: '110vh', rotate: 360 * (id % 2 === 0 ? 1 : -1) }}
      transition={{ duration, delay, repeat: Infinity, ease: 'linear' }}
    >
      ❄️
    </motion.div>
  );
}

interface KafelaCardProps {
  kafela: Kafela;
  onClick: () => void;
  rank: number;
}

function KafelaCard({ kafela, onClick, rank }: KafelaCardProps) {
  const rankColors = ['text-yellow-400', 'text-gray-300', 'text-amber-600', 'text-gray-400'];
  const rankEmojis = ['🥇', '🥈', '🥉', '4️⃣'];

  return (
    <motion.button
      onClick={onClick}
      className={`relative w-full rounded-2xl p-6 text-center cursor-pointer overflow-hidden border-2`}
      style={{
        background: `linear-gradient(135deg, ${kafela.color}22, ${kafela.color}66)`,
        borderColor: kafela.borderColor,
        boxShadow: `0 0 20px ${kafela.glowColor}, inset 0 1px 0 rgba(255,255,255,0.1)`,
      }}
      whileHover={{ scale: 1.03, y: -4 }}
      whileTap={{ scale: 0.97 }}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
    >
      {/* Shimmer overlay */}
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, transparent 40%, ${kafela.accentColor} 50%, transparent 60%)`,
        }}
      />

      {/* Rank badge */}
      <div className="absolute top-3 right-3 text-2xl">{rankEmojis[rank - 1]}</div>

      {/* Icon */}
      <div className="text-5xl mb-3">{kafela.icon}</div>

      {/* Name */}
      <h2
        className="text-2xl font-bold mb-1 font-arabic"
        style={{ color: kafela.textColor, textShadow: `0 0 10px ${kafela.glowColor}` }}
      >
        {kafela.nameAr}
      </h2>
      <p className="text-xs opacity-60 mb-4" style={{ color: kafela.textColor }}>
        {kafela.description}
      </p>

      {/* Points */}
      <div
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border"
        style={{
          borderColor: kafela.borderColor,
          backgroundColor: `${kafela.color}44`,
          color: kafela.textColor,
        }}
      >
        <span className="text-2xl font-bold">{kafela.points.toLocaleString()}</span>
        <span className="text-sm opacity-80">نقطة</span>
      </div>

      {/* Leaders */}
      {kafela.leaders && kafela.leaders.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1 justify-center">
          {kafela.leaders.map((leader, i) => (
            <span
              key={i}
              className="text-xs px-2 py-0.5 rounded-full opacity-80"
              style={{ backgroundColor: `${kafela.accentColor}33`, color: kafela.textColor }}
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
  const max = sorted[0]?.points || 1;

  return (
    <div className="space-y-3">
      {sorted.map((k, i) => (
        <div key={k.id} className="flex items-center gap-3">
          <span className="text-lg w-6">{['🥇','🥈','🥉','4️⃣'][i]}</span>
          <div className="flex-1">
            <div className="flex justify-between mb-1">
              <span className="text-sm font-bold" style={{ color: k.textColor }}>{k.nameAr}</span>
              <span className="text-sm font-bold" style={{ color: k.accentColor }}>{k.points}</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: k.accentColor }}
                initial={{ width: 0 }}
                animate={{ width: `${(k.points / max) * 100}%` }}
                transition={{ duration: 0.8, type: 'spring' }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export { KafelaCard, Snowflake };
