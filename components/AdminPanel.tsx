'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Kafela, ShopItem, Purchase } from '@/lib/types';
import { addPoints, setLeaders, updateShopItem, resetAllPoints, verifyAdmin } from '@/lib/firestore';
import { KAFELAS, KAFELA_IDS } from '@/lib/constants';

interface AdminPanelProps {
  kafelas: Record<string, Kafela>;
  shopItems: ShopItem[];
  onLogout: () => void;
}

export function AdminPanel({ kafelas, shopItems, onLogout }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'points' | 'leaders' | 'shop'>('points');
  const [selectedKafela, setSelectedKafela] = useState<string>('faris');
  const [pointsAmount, setPointsAmount] = useState<string>('10');
  const [reason, setReason] = useState<string>('');
  const [leadersInput, setLeadersInput] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleAddPoints = async (sign: 1 | -1) => {
    const pts = parseInt(pointsAmount) * sign;
    if (isNaN(pts) || pts === 0) return showMessage('أدخل عدد صحيح', 'error');
    setLoading(true);
    try {
      await addPoints(selectedKafela as any, pts, reason || (sign > 0 ? 'منح نقاط' : 'خصم نقاط'));
      showMessage(`تم ${sign > 0 ? 'إضافة' : 'خصم'} ${Math.abs(pts)} نقطة ✅`, 'success');
      setReason('');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSetLeaders = async (kafelaId: string) => {
    const val = leadersInput[kafelaId] || '';
    const leaders = val.split(',').map((s) => s.trim()).filter(Boolean);
    setLoading(true);
    try {
      await setLeaders(kafelaId as any, leaders);
      showMessage('تم تحديث القيادة ✅', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetAll = async () => {
    if (!confirm('هل أنت متأكد من إعادة تعيين كل النقاط؟')) return;
    setLoading(true);
    try {
      await resetAllPoints();
      showMessage('تم إعادة تعيين كل النقاط ✅', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleItemAvailability = async (itemId: string, current: boolean) => {
    try {
      await updateShopItem(itemId, { available: !current });
      showMessage('تم التحديث ✅', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    }
  };

  const kafela = kafelas[selectedKafela];
  const quickAmounts = [10, 25, 50, 100, 200];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a1a] via-[#1a0a2a] to-[#0a1a0a] p-4" dir="rtl">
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

      {/* Header */}
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">🎄 لوحة الإدارة</h1>
            <p className="text-xs text-gray-400">احتفال عيد الميلاد - نظام النقاط</p>
          </div>
          <button
            onClick={onLogout}
            className="px-3 py-1.5 rounded-lg bg-red-900/40 text-red-300 text-sm border border-red-800/50 hover:bg-red-900/60 transition-colors"
          >
            خروج
          </button>
        </div>

        {/* Score summary */}
        <div className="grid grid-cols-2 gap-2 mb-6">
          {KAFELA_IDS.map((id) => {
            const k = kafelas[id] || KAFELAS[id];
            return (
              <div
                key={id}
                className="p-3 rounded-xl border text-center cursor-pointer"
                style={{
                  borderColor: selectedKafela === id ? k.borderColor : `${k.borderColor}44`,
                  background: `${k.color}${selectedKafela === id ? '55' : '22'}`,
                }}
                onClick={() => setSelectedKafela(id)}
              >
                <span className="text-lg">{k.icon}</span>
                <p className="text-xs font-bold mt-1" style={{ color: k.textColor }}>{k.nameAr}</p>
                <p className="text-xl font-bold" style={{ color: k.accentColor }}>
                  {(kafelas[id]?.points || 0).toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {(['points', 'leaders', 'shop'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === tab
                  ? 'bg-green-700 text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              {tab === 'points' ? '⭐ النقاط' : tab === 'leaders' ? '👤 القيادة' : '🏪 المتجر'}
            </button>
          ))}
        </div>

        {/* Points Tab */}
        {activeTab === 'points' && kafela && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Kafela selector */}
            <div>
              <label className="text-xs text-gray-400 mb-2 block">اختر القافلة</label>
              <div className="grid grid-cols-2 gap-2">
                {KAFELA_IDS.map((id) => {
                  const k = kafelas[id] || KAFELAS[id];
                  return (
                    <button
                      key={id}
                      onClick={() => setSelectedKafela(id)}
                      className="p-2 rounded-xl border text-sm font-bold transition-all"
                      style={{
                        borderColor: selectedKafela === id ? k.borderColor : `${k.borderColor}44`,
                        background: `${k.color}${selectedKafela === id ? '55' : '22'}`,
                        color: k.textColor,
                      }}
                    >
                      {k.icon} {k.nameAr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Amount input */}
            <div>
              <label className="text-xs text-gray-400 mb-2 block">عدد النقاط</label>
              <div className="flex gap-2 flex-wrap mb-2">
                {quickAmounts.map((a) => (
                  <button
                    key={a}
                    onClick={() => setPointsAmount(String(a))}
                    className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                      pointsAmount === String(a)
                        ? 'bg-green-600 text-white'
                        : 'bg-white/10 text-gray-300'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <input
                type="number"
                value={pointsAmount}
                onChange={(e) => setPointsAmount(e.target.value)}
                className="w-full bg-white/10 rounded-xl px-4 py-3 text-white text-lg font-bold outline-none border border-white/20 focus:border-green-500"
                placeholder="أدخل العدد..."
                min="1"
              />
            </div>

            {/* Reason */}
            <div>
              <label className="text-xs text-gray-400 mb-2 block">السبب (اختياري)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-white/10 rounded-xl px-4 py-3 text-white outline-none border border-white/20 focus:border-green-500"
                placeholder="سبب إضافة/خصم النقاط..."
              />
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-3">
              <motion.button
                onClick={() => handleAddPoints(1)}
                disabled={loading}
                className="py-4 rounded-xl bg-green-700 hover:bg-green-600 text-white font-bold text-lg disabled:opacity-50 transition-colors"
                whileTap={{ scale: 0.97 }}
              >
                ➕ إضافة نقاط
              </motion.button>
              <motion.button
                onClick={() => handleAddPoints(-1)}
                disabled={loading}
                className="py-4 rounded-xl bg-red-900 hover:bg-red-800 text-white font-bold text-lg disabled:opacity-50 transition-colors"
                whileTap={{ scale: 0.97 }}
              >
                ➖ خصم نقاط
              </motion.button>
            </div>

            {/* Reset */}
            <button
              onClick={handleResetAll}
              className="w-full py-2 rounded-xl border border-red-800/50 text-red-400 text-sm hover:bg-red-900/20 transition-colors mt-4"
            >
              🔄 إعادة تعيين كل النقاط
            </button>
          </motion.div>
        )}

        {/* Leaders Tab */}
        {activeTab === 'leaders' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <p className="text-xs text-gray-400">أدخل أسماء القيادة مفصولة بفاصلة</p>
            {KAFELA_IDS.map((id) => {
              const k = kafelas[id] || KAFELAS[id];
              const currentLeaders = (kafelas[id]?.leaders || []).join(', ');
              return (
                <div
                  key={id}
                  className="p-4 rounded-xl border"
                  style={{ borderColor: `${k.borderColor}44`, background: `${k.color}22` }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">{k.icon}</span>
                    <span className="font-bold" style={{ color: k.textColor }}>{k.nameAr}</span>
                  </div>
                  <input
                    type="text"
                    defaultValue={currentLeaders}
                    onChange={(e) => setLeadersInput((prev) => ({ ...prev, [id]: e.target.value }))}
                    className="w-full bg-white/10 rounded-lg px-3 py-2 text-white text-sm outline-none border border-white/20 mb-3"
                    placeholder="اسم القائد 1، اسم القائد 2..."
                  />
                  <button
                    onClick={() => handleSetLeaders(id)}
                    className="px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                    style={{ backgroundColor: k.accentColor, color: '#000' }}
                  >
                    حفظ
                  </button>
                </div>
              );
            })}
          </motion.div>
        )}

        {/* Shop Tab */}
        {activeTab === 'shop' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
            <p className="text-xs text-gray-400">تحكم في توفر عناصر المتجر</p>
            {shopItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 rounded-xl border border-white/10 bg-white/5"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{item.placeholderEmoji}</span>
                  <div>
                    <p className="font-bold text-sm text-white">{item.nameAr}</p>
                    <p className="text-xs text-gray-400">{item.pointsCost} نقطة</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleItemAvailability(item.id, item.available)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold ${
                    item.available
                      ? 'bg-green-700/50 text-green-300'
                      : 'bg-red-900/50 text-red-300'
                  }`}
                >
                  {item.available ? 'متاح ✓' : 'غير متاح'}
                </button>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}

export function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const ok = await verifyAdmin(password);
      if (ok) {
        onLogin();
      } else {
        setError('كلمة المرور غير صحيحة');
      }
    } catch {
      setError('حدث خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a1a] via-[#1a0a2a] to-[#0a1a0a] flex items-center justify-center p-4" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🔐</div>
          <h1 className="text-2xl font-bold text-white mb-2">لوحة الإدارة</h1>
          <p className="text-gray-400 text-sm">أدخل كلمة مرور المشرف للدخول</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-white/10 rounded-xl px-4 py-4 text-white text-center text-xl outline-none border border-white/20 focus:border-green-500 tracking-widest"
            placeholder="••••••••"
            dir="ltr"
          />
          {error && <p className="text-red-400 text-sm text-center">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl bg-green-700 hover:bg-green-600 text-white font-bold text-lg disabled:opacity-50 transition-colors"
          >
            {loading ? '...' : '🎄 دخول'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
