'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { Kafela, ShopItem, KafelaId, Purchase, PurchaseRequest } from '@/lib/types';
import {
  addPoints,
  setLeaders,
  setKafelaPin,
  addKafela,
  deleteKafela,
  updateShopItem,
  resetAllPoints,
  verifyAdmin,
  approvePurchaseRequest,
  rejectPurchaseRequest,
  cancelPurchase,
} from '@/lib/firestore';
import { DEFAULT_KAFELA_PINS } from '@/lib/constants';

interface AdminPanelProps {
  kafelas: Record<string, Kafela>;
  shopItems: ShopItem[];
  purchases: Purchase[];
  requests: PurchaseRequest[];
  onLogout: () => void;
}

export function AdminPanel({
  kafelas,
  shopItems,
  purchases,
  requests,
  onLogout,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'points' | 'purchases' | 'leaders' | 'shop'>('points');
  const [selected, setSelectedKafela] = useState<KafelaId>('');
  // Fall back to the first team when nothing is picked yet or the picked team was removed.
  const selectedKafela = kafelas[selected] ? selected : Object.keys(kafelas)[0] ?? '';
  const [newKafela, setNewKafela] = useState({ nameAr: '', icon: '🎄', color: '#0F766E', pin: '' });
  const [pointsAmount, setPointsAmount] = useState<string>('10');
  const [reason, setReason] = useState<string>('');
  const [leadersInput, setLeadersInput] = useState<Record<string, string>>({});
  const [pinEdits, setPinEdits] = useState<Record<string, string>>({});
  const [priceEdits, setPriceEdits] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleAddPoints = async (sign: 1 | -1) => {
    const pts = parseInt(pointsAmount, 10) * sign;
    if (isNaN(pts) || pts === 0) return showMessage('أدخل عدد صحيح', 'error');
    setLoading(true);
    try {
      await addPoints(selectedKafela, pts, reason || (sign > 0 ? 'منح نقاط' : 'خصم نقاط'));
      showMessage(`تم ${sign > 0 ? 'إضافة' : 'خصم'} ${Math.abs(pts)} نقطة`, 'success');
      setReason('');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSetLeaders = async (kafelaId: KafelaId) => {
    const val = leadersInput[kafelaId] ?? (kafelas[kafelaId]?.leaders || []).join('، ');
    const leaders = val.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
    setLoading(true);
    try {
      await setLeaders(kafelaId, leaders);
      showMessage('تم تحديث القيادة', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPin = async (kafelaId: KafelaId) => {
    const current = kafelas[kafelaId]?.pin || DEFAULT_KAFELA_PINS[kafelaId];
    const newPin = (pinEdits[kafelaId] ?? current).trim();
    if (!newPin) return showMessage('أدخل كلمة مرور صالحة', 'error');
    setLoading(true);
    try {
      await setKafelaPin(kafelaId, newPin);
      showMessage('تم تحديث كلمة مرور القافلة', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddKafela = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      nameAr: newKafela.nameAr.trim(),
      icon: newKafela.icon.trim() || '🎄',
      color: newKafela.color,
      pin: newKafela.pin.trim(),
    };
    if (!data.nameAr || !data.pin) return showMessage('أدخل اسم القافلة وكلمة المرور', 'error');
    setLoading(true);
    try {
      await addKafela(data);
      setNewKafela({ nameAr: '', icon: '🎄', color: '#0F766E', pin: '' });
      showMessage('تمت إضافة القافلة', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteKafela = async (k: Kafela) => {
    if (!confirm(`هل أنت متأكد من حذف "${k.nameAr}"؟ ستُحذف القافلة ونقاطها نهائياً.`)) return;
    setLoading(true);
    try {
      await deleteKafela(k.id);
      showMessage('تم حذف القافلة', 'success');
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
      showMessage('تم إعادة تعيين كل النقاط', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleItemAvailability = async (itemId: string, current: boolean) => {
    try {
      await updateShopItem(itemId, { available: !current });
      showMessage('تم التحديث', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    }
  };

  const saveItemPrice = async (itemId: string, fallback: number) => {
    const raw = priceEdits[itemId];
    const parsed = parseInt(raw ?? String(fallback), 10);
    if (isNaN(parsed) || parsed < 0) return showMessage('أدخل سعر صحيح', 'error');
    try {
      await updateShopItem(itemId, { pointsCost: parsed });
      showMessage('تم تحديث السعر', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    }
  };

  const handleApproveRequest = async (reqId: string) => {
    try {
      const res = await approvePurchaseRequest(reqId);
      showMessage(res.message, res.ok ? 'success' : 'error');
    } catch {
      showMessage('حدث خطأ!', 'error');
    }
  };

  const handleRejectRequest = async (reqId: string) => {
    try {
      await rejectPurchaseRequest(reqId);
      showMessage('تم رفض الطلب', 'success');
    } catch {
      showMessage('حدث خطأ!', 'error');
    }
  };

  const handleCancelPurchase = async (purchase: Purchase) => {
    if (!confirm(`هل أنت متأكد من إلغاء شراء "${purchase.itemName}" واسترداد ${purchase.pointsCost} نقطة؟`)) {
      return;
    }
    try {
      const res = await cancelPurchase(purchase.id);
      showMessage(res.message, res.ok ? 'success' : 'error');
    } catch {
      showMessage('حدث خطأ!', 'error');
    }
  };

  const kafela = kafelas[selectedKafela];
  const quickAmounts = [10, 25, 50, 100, 200];

  return (
    <div className="min-h-screen bg-[#F2F6FA] pb-12" dir="rtl">
      {/* Toast */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 text-white font-bold shadow-lg ${
              message.type === 'success' ? 'bg-emerald-700' : 'bg-red-700'
            }`}
          >
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Crimson Bar */}
      <header className="bg-[#9E1B1B] text-white border-b-4 border-[#B45309] px-4 py-4 mb-6">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">لوحة الإدارة</h1>
            <p className="text-xs text-red-100">احتفال عيد الميلاد · نظام النقاط</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/25 transition-colors"
            >
              الرئيسية
            </Link>
            <button
              onClick={onLogout}
              className="px-3 py-1.5 bg-[#7F1D1D] hover:bg-red-950 text-white text-xs font-bold border border-red-300/30 cursor-pointer transition-colors"
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4">
        {/* Score summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
          {Object.keys(kafelas).map((id) => {
            const k = kafelas[id];
            const isSelected = selectedKafela === id;
            return (
              <button
                key={id}
                onClick={() => setSelectedKafela(id)}
                className={`p-3 bg-white border text-center cursor-pointer transition-all ${
                  isSelected ? 'border-2 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                }`}
                style={{
                  // Longhands only: mixing borderColor with borderTopColor breaks React rerenders.
                  borderLeftColor: isSelected ? k.color : undefined,
                  borderRightColor: isSelected ? k.color : undefined,
                  borderBottomColor: isSelected ? k.color : undefined,
                  borderTopWidth: '4px',
                  borderTopColor: k.color,
                }}
              >
                <span className="text-lg">{k.icon}</span>
                <p className="text-xs font-bold mt-1 text-slate-800">{k.nameAr}</p>
                <p className="text-xl font-black mt-0.5" style={{ color: k.color }}>
                  {(kafelas[id]?.points || 0).toLocaleString()}
                </p>
              </button>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 border border-slate-300 bg-white mb-6">
          {([
            { key: 'points', label: 'النقاط' },
            {
              key: 'purchases',
              label: pendingRequests.length > 0 ? `المشتريات (${pendingRequests.length})` : 'المشتريات',
            },
            { key: 'leaders', label: 'القوافل' },
            { key: 'shop', label: 'المتجر' },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`py-2.5 text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                activeTab === tab.key
                  ? 'bg-[#9E1B1B] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Points Tab */}
        {activeTab === 'points' && kafela && (
          <div className="bg-white border border-slate-200 p-5 space-y-5">
            <div>
              <label className="text-xs font-bold text-slate-600 mb-2 block">القافلة المختارة</label>
              <div className="grid grid-cols-2 gap-2">
                {Object.keys(kafelas).map((id) => {
                  const k = kafelas[id];
                  const active = selectedKafela === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setSelectedKafela(id)}
                      className={`p-2.5 border text-sm font-bold cursor-pointer transition-colors ${
                        active ? 'text-white' : 'bg-[#F8FAFC] text-slate-700 border-slate-200'
                      }`}
                      style={active ? { backgroundColor: k.color, borderColor: k.color } : undefined}
                    >
                      {k.icon} {k.nameAr}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 mb-2 block">عدد النقاط</label>
              <div className="flex gap-2 flex-wrap mb-2">
                {quickAmounts.map((a) => (
                  <button
                    key={a}
                    onClick={() => setPointsAmount(String(a))}
                    className={`px-3 py-1.5 text-sm font-bold border cursor-pointer transition-colors ${
                      pointsAmount === String(a)
                        ? 'bg-[#9E1B1B] text-white border-[#9E1B1B]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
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
                className="w-full bg-[#F8FAFC] px-4 py-3 text-slate-900 text-lg font-bold outline-none border border-slate-300 focus:border-[#9E1B1B]"
                placeholder="أدخل العدد..."
                min="1"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 mb-2 block">السبب (اختياري)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-[#F8FAFC] px-4 py-3 text-slate-900 outline-none border border-slate-300 focus:border-[#9E1B1B]"
                placeholder="سبب إضافة/خصم النقاط..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => handleAddPoints(1)}
                disabled={loading}
                className="py-3.5 bg-[#14532D] hover:bg-emerald-900 text-white font-bold text-base cursor-pointer disabled:opacity-50 transition-colors"
              >
                + إضافة نقاط
              </button>
              <button
                onClick={() => handleAddPoints(-1)}
                disabled={loading}
                className="py-3.5 bg-[#9E1B1B] hover:bg-red-900 text-white font-bold text-base cursor-pointer disabled:opacity-50 transition-colors"
              >
                - خصم نقاط
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                onClick={handleResetAll}
                className="w-full py-2.5 border border-red-300 text-red-700 text-sm font-bold hover:bg-red-50 cursor-pointer transition-colors"
              >
                إعادة تعيين كل النقاط
              </button>
            </div>
          </div>
        )}

        {/* Purchases & Live Requests Tab */}
        {activeTab === 'purchases' && (
          <div className="space-y-6">
            {/* Pending QR Requests */}
            <div>
              <h3 className="text-xs font-bold text-slate-600 mb-2">
                طلبات في انتظار المسح أو التأكيد ({pendingRequests.length})
              </h3>
              <div className="bg-white border border-slate-200 divide-y divide-slate-100">
                {pendingRequests.length === 0 ? (
                  <p className="p-4 text-xs text-slate-400 text-center">لا توجد طلبات معلقة حالياً</p>
                ) : (
                  pendingRequests.map((req) => (
                    <div key={req.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm text-slate-900">
                          {req.kafelaName} ← {req.itemName}
                        </p>
                        <p className="text-xs text-slate-500">
                          التكلفة: {req.pointsCost} نقطة
                          {req.targetKafelaName ? ` · خصم من: ${req.targetKafelaName}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleApproveRequest(req.id)}
                          className="px-3 py-1.5 bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          onClick={() => handleRejectRequest(req.id)}
                          className="px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 text-xs font-bold cursor-pointer"
                        >
                          رفض
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Completed Purchases Feed */}
            <div>
              <h3 className="text-xs font-bold text-slate-600 mb-2">
                سجل المشتريات المباشر ({purchases.length})
              </h3>
              <div className="bg-white border border-slate-200 divide-y divide-slate-100">
                {purchases.length === 0 ? (
                  <p className="p-6 text-xs text-slate-400 text-center">لا توجد مشتريات مؤكدة بعد</p>
                ) : (
                  purchases.map((p) => {
                    const buyer = kafelas[p.kafelaId];
                    return (
                      <div key={p.id} className="p-4 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm text-slate-900">
                            {buyer?.icon} {buyer?.nameAr || p.kafelaId} اشترت{' '}
                            <span style={{ color: buyer?.color }}>{p.itemName}</span>
                          </p>
                          {p.targetKafelaName && (
                            <p className="text-xs font-bold text-amber-800">
                              خصم Wildcard من: {p.targetKafelaName}
                            </p>
                          )}
                          <p className="text-xs text-slate-400">
                            {new Date(p.timestamp).toLocaleString('ar')}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-bold text-sm text-red-700">
                            -{p.pointsCost}
                          </span>
                          <button
                            onClick={() => handleCancelPurchase(p)}
                            className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold cursor-pointer transition-colors"
                          >
                            إلغاء واسترداد
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* Leaders & PINs Tab */}
        {activeTab === 'leaders' && (
          <div className="space-y-4">
            <form onSubmit={handleAddKafela} className="p-4 bg-white border border-slate-200 space-y-3">
              <p className="text-sm font-bold text-slate-900">إضافة قافلة جديدة</p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newKafela.icon}
                  onChange={(e) => setNewKafela((v) => ({ ...v, icon: e.target.value }))}
                  className="w-14 bg-[#F8FAFC] px-2 py-2 text-center text-lg outline-none border border-slate-300 focus:border-[#9E1B1B]"
                  aria-label="أيقونة القافلة"
                />
                <input
                  type="text"
                  value={newKafela.nameAr}
                  onChange={(e) => setNewKafela((v) => ({ ...v, nameAr: e.target.value }))}
                  className="flex-1 min-w-40 bg-[#F8FAFC] px-3 py-2 text-slate-900 text-sm outline-none border border-slate-300 focus:border-[#9E1B1B]"
                  placeholder="اسم القافلة..."
                  aria-label="اسم القافلة"
                />
                <input
                  type="text"
                  value={newKafela.pin}
                  onChange={(e) => setNewKafela((v) => ({ ...v, pin: e.target.value }))}
                  className="w-28 bg-[#F8FAFC] px-3 py-2 text-slate-900 text-sm outline-none border border-slate-300 focus:border-[#9E1B1B]"
                  placeholder="كلمة المرور"
                  aria-label="كلمة مرور القافلة"
                  dir="ltr"
                />
                <input
                  type="color"
                  value={newKafela.color}
                  onChange={(e) => setNewKafela((v) => ({ ...v, color: e.target.value }))}
                  className="w-12 h-10 border border-slate-300 cursor-pointer"
                  aria-label="لون القافلة"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 text-sm font-bold bg-[#9E1B1B] hover:bg-[#7F1D1D] text-white cursor-pointer transition-colors disabled:opacity-50"
                >
                  إضافة
                </button>
              </div>
            </form>
            <p className="text-xs text-slate-600">أدخل أسماء القيادة مفصولة بفاصلة، وحدد كلمة مرور دخول كل قافلة</p>
            {Object.keys(kafelas).map((id) => {
              const k = kafelas[id];
              const currentLeaders = (kafelas[id]?.leaders || []).join('، ');
              const currentPin = kafelas[id]?.pin || DEFAULT_KAFELA_PINS[id];
              return (
                <div
                  key={id}
                  className="p-4 bg-white border border-slate-200 border-r-4 space-y-3"
                  style={{ borderRightColor: k.color }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{k.icon}</span>
                      <span className="font-bold text-slate-900">{k.nameAr}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-500">
                        كلمة المرور: <strong className="text-slate-800" dir="ltr">{currentPin}</strong>
                      </span>
                      <button
                        onClick={() => handleDeleteKafela(k)}
                        disabled={loading}
                        className="px-2.5 py-1 text-xs font-bold bg-red-50 text-red-800 border border-red-300 hover:bg-red-100 cursor-pointer disabled:opacity-50"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      defaultValue={currentLeaders}
                      onChange={(e) => setLeadersInput((prev) => ({ ...prev, [id]: e.target.value }))}
                      className="flex-1 bg-[#F8FAFC] px-3 py-2 text-slate-900 text-sm outline-none border border-slate-300 focus:border-[#9E1B1B]"
                      placeholder="اسم القائد 1، اسم القائد 2..."
                    />
                    <button
                      onClick={() => handleSetLeaders(id)}
                      className="px-5 py-2 text-sm font-bold text-white cursor-pointer transition-colors"
                      style={{ backgroundColor: k.color }}
                    >
                      حفظ القيادة
                    </button>
                  </div>
                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      defaultValue={currentPin}
                      onChange={(e) => setPinEdits((prev) => ({ ...prev, [id]: e.target.value }))}
                      className="flex-1 bg-[#F8FAFC] px-3 py-2 text-slate-900 text-sm outline-none border border-slate-300 focus:border-[#9E1B1B]"
                      placeholder="كلمة مرور القافلة..."
                      dir="ltr"
                    />
                    <button
                      onClick={() => handleSetPin(id)}
                      className="px-5 py-2 text-sm font-bold bg-slate-800 hover:bg-slate-900 text-white cursor-pointer transition-colors"
                    >
                      تغيير الرمز
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Shop Tab */}
        {activeTab === 'shop' && (
          <div className="bg-white border border-slate-200 divide-y divide-slate-100">
            {shopItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{item.placeholderEmoji}</span>
                  <div>
                    <p className="font-bold text-sm text-slate-900">{item.nameAr}</p>
                    <p className="text-xs text-slate-500">{item.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    defaultValue={item.pointsCost}
                    onChange={(e) => setPriceEdits((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    className="w-20 bg-[#F8FAFC] px-2 py-1 text-sm font-bold text-slate-900 border border-slate-300 text-center"
                    min="0"
                  />
                  <button
                    onClick={() => saveItemPrice(item.id, item.pointsCost)}
                    className="px-2.5 py-1 bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    حفظ
                  </button>
                  <button
                    onClick={() => toggleItemAvailability(item.id, item.available)}
                    className={`px-3 py-1 text-xs font-bold border cursor-pointer ${
                      item.available
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-red-50 text-red-800 border-red-300'
                    }`}
                  >
                    {item.available ? 'متاح ✓' : 'غير متاح'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminLogin({ onLogin }: { onLogin: (password: string) => void }) {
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
        onLogin(password);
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
    <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-sm bg-white border border-slate-200 border-t-4 border-t-[#9E1B1B] p-6 shadow-sm">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🎄</div>
          <h1 className="text-xl font-bold text-slate-900 mb-1">لوحة الإدارة</h1>
          <p className="text-slate-500 text-xs">أدخل كلمة مرور المشرف للدخول</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-[#F8FAFC] px-4 py-3 text-slate-900 text-center text-lg outline-none border border-slate-300 focus:border-[#9E1B1B] tracking-widest"
            placeholder="••••••••"
            dir="ltr"
          />
          {error && <p className="text-red-700 text-xs text-center font-bold">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#9E1B1B] hover:bg-[#7F1D1D] text-white font-bold text-base cursor-pointer disabled:opacity-50 transition-colors"
          >
            {loading ? '...' : 'دخول'}
          </button>
          <div className="text-center pt-2">
            <Link href="/" className="text-xs text-slate-500 hover:text-slate-800 underline">
              العودة للرئيسية
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
