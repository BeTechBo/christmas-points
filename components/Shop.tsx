'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { ShopItem, Kafela, Purchase, PurchaseRequest, KafelaId } from '@/lib/types';
import { buyItem, createPurchaseRequest, subscribePurchaseRequest } from '@/lib/firestore';
import Image from 'next/image';
import { ONE_TIME_MESSAGES, ONE_TIME_IMAGES, PURCHASE_SEQUENCE, APPROVAL_ITEM_ID } from '@/lib/constants';

interface ShopProps {
  items: ShopItem[];
  kafela: Kafela;
  allKafelas: Record<string, Kafela>;
  purchases: Purchase[];
}

export function Shop({ items, kafela, allKafelas, purchases }: ShopProps) {
  const [creating, setCreating] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [activeTab, setActiveTab] = useState<'shop' | 'purchases'>('shop');

  // Wildcard target picker
  const [wildcardItem, setWildcardItem] = useState<ShopItem | null>(null);
  const [targetKafelaId, setTargetKafelaId] = useState<KafelaId | ''>('');

  // Active QR Ticket
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [activeRequest, setActiveRequest] = useState<PurchaseRequest | null>(null);

  const myPurchases = purchases.filter((p) => p.kafelaId === kafela.id);
  const ownedIds = new Set(myPurchases.map((p) => p.itemId));
  const [messageItemId, setMessageItemId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeRequestId) {
      setActiveRequest(null);
      return;
    }
    const unsub = subscribePurchaseRequest(activeRequestId, (req) => {
      setActiveRequest(req);
    });
    return () => unsub();
  }, [activeRequestId]);

  const startPurchase = async (item: ShopItem, targetId?: KafelaId) => {
    if (ownedIds.has(item.id) && item.id in ONE_TIME_MESSAGES) {
      setMessageItemId(item.id);
      return;
    }
    if (kafela.points < item.pointsCost) {
      setMessage({ text: 'نقاطك غير كافية!', type: 'error' });
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    if (item.isWildcard && !targetId) {
      setTargetKafelaId('');
      setWildcardItem(item);
      return;
    }

    setCreating(item.id);
    try {
      const target = targetId ? allKafelas[targetId] : undefined;
      if (item.id === APPROVAL_ITEM_ID) {
        setActiveRequestId(await createPurchaseRequest(kafela, item, target));
        return;
      }
      const res = await buyItem(kafela, item, target);
      setWildcardItem(null);
      if (res.ok && item.id in ONE_TIME_MESSAGES) {
        setMessageItemId(item.id);
      } else {
        setMessage({ text: res.message, type: res.ok ? 'success' : 'error' });
        setTimeout(() => setMessage(null), 3000);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ، حاول مجدداً';
      setMessage({ text: msg, type: 'error' });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setCreating(null);
    }
  };

  const categoryLabels: Record<string, string> = {
    letters: 'الحروف (Letters 1–6)',
    tools: 'الأدوات والمساعدات',
    special: 'بطاقات خاصة',
  };

  const categories = Array.from(new Set(items.map((i) => i.category)));
  const otherKafelas = Object.keys(allKafelas).filter((id) => id !== kafela.id);

  const qrUrl =
    typeof window !== 'undefined' && activeRequestId
      ? `${window.location.origin}/admin/redeem?id=${activeRequestId}`
      : '';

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

      {/* Wildcard Target Selection Modal */}
      <AnimatePresence>
        {wildcardItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm bg-white border border-slate-300 border-t-4 border-t-[#9E1B1B] p-5 shadow-lg">
              <h3 className="text-lg font-bold text-slate-900 mb-1">
                🃏 {wildcardItem.nameAr}
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                اختر القافلة التي تريد خصم {wildcardItem.wildcardDeduction ?? 50} نقطة منها:
              </p>

              <div className="space-y-2 mb-5">
                {otherKafelas.map((id) => {
                  const target = allKafelas[id];
                  const selected = targetKafelaId === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setTargetKafelaId(id)}
                      className={`w-full p-3 border text-right flex items-center justify-between cursor-pointer transition-colors ${
                        selected
                          ? 'text-white font-bold'
                          : 'bg-[#F8FAFC] text-slate-800 border-slate-200 hover:bg-slate-100'
                      }`}
                      style={selected ? { backgroundColor: target.color, borderColor: target.color } : undefined}
                    >
                      <span>
                        {target.icon} {target.nameAr}
                      </span>
                      <span className="text-xs font-bold">
                        {target.points.toLocaleString()} نقطة
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => targetKafelaId && startPurchase(wildcardItem, targetKafelaId)}
                  disabled={!targetKafelaId || creating === wildcardItem.id}
                  className="py-2.5 bg-[#9E1B1B] hover:bg-[#7F1D1D] text-white text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {creating ? '...' : 'تأكيد الشراء'}
                </button>
                <button
                  onClick={() => setWildcardItem(null)}
                  className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer border border-slate-300"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* QR Ticket Modal */}
      <AnimatePresence>
        {activeRequestId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm bg-white border border-slate-300 border-t-4 border-t-[#9E1B1B] p-6 text-center shadow-lg">
              {(!activeRequest || activeRequest.status === 'pending') && (
                <>
                  <p className="text-xs font-bold text-[#9E1B1B] mb-1">رمز تأكيد الشراء</p>
                  <h3 className="text-lg font-black text-slate-900 mb-1">
                    {activeRequest?.itemName || 'جاري التحميل...'}
                  </h3>
                  {activeRequest?.targetKafelaName && (
                    <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-1 inline-block mb-3">
                      خصم {activeRequest.wildcardDeduction ?? 50} نقطة من: {activeRequest.targetKafelaName}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 mb-4">
                    اعرض هذا الرمز للمشرف لمسحه بالموبايل وخصم {activeRequest?.pointsCost ?? ''} نقطة
                  </p>

                  <div className="inline-block p-4 bg-white border-2 border-slate-900 mb-4">
                    {qrUrl && <QRCodeSVG value={qrUrl} size={190} />}
                  </div>

                  <p className="text-xs font-semibold text-slate-500 mb-4">
                    ⏳ في انتظار مسح المشرف...
                  </p>
                </>
              )}

              {activeRequest?.status === 'approved' && (
                <div className="py-4">
                  <div className="text-5xl mb-3">✅</div>
                  <h3 className="text-xl font-black text-emerald-800 mb-1">
                    تم تأكيد الشراء!
                  </h3>
                  <p className="text-sm text-slate-600 mb-2">
                    {activeRequest.itemName} (-{activeRequest.pointsCost} نقطة)
                  </p>
                  {activeRequest.targetKafelaName && (
                    <p className="text-xs text-red-700 font-bold mb-3">
                      تم خصم {activeRequest.wildcardDeduction ?? 50} نقطة من {activeRequest.targetKafelaName}
                    </p>
                  )}
                  {ONE_TIME_MESSAGES[activeRequest.itemId] && (
                    <p dir="auto" className="mt-3 p-4 bg-[#F2F6FA] border border-slate-300 text-base font-bold text-slate-900 whitespace-pre-line">
                      {ONE_TIME_MESSAGES[activeRequest.itemId]}
                    </p>
                  )}
                  {ONE_TIME_IMAGES[activeRequest.itemId] && (
                    <Image src={ONE_TIME_IMAGES[activeRequest.itemId]} alt="" width={240} height={240} className="mx-auto mt-3" />
                  )}
                </div>
              )}

              {activeRequest?.status === 'rejected' && (
                <div className="py-4">
                  <div className="text-5xl mb-3">❌</div>
                  <h3 className="text-xl font-black text-red-800 mb-1">
                    تم رفض الطلب
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">لم يتم خصم أي نقاط</p>
                </div>
              )}

              <button
                onClick={() => setActiveRequestId(null)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unlocked Message Modal */}
      <AnimatePresence>
        {messageItemId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            onClick={() => setMessageItemId(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-sm bg-white border border-slate-300 border-t-4 border-t-[#9E1B1B] p-6 text-center shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-xs font-bold text-[#9E1B1B] mb-1">🔓 رسالة مفتوحة</p>
              <h3 className="text-lg font-black text-slate-900 mb-3">
                {items.find((i) => i.id === messageItemId)?.nameAr}
              </h3>
              <p dir="auto" className="p-4 mb-4 bg-[#F2F6FA] border border-slate-300 text-base font-bold text-slate-900 whitespace-pre-line">
                {ONE_TIME_MESSAGES[messageItemId]}
              </p>
              {ONE_TIME_IMAGES[messageItemId] && (
                <Image src={ONE_TIME_IMAGES[messageItemId]} alt="" width={240} height={240} className="mx-auto mb-4" />
              )}
              <button
                onClick={() => setMessageItemId(null)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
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
                    const owned = ownedIds.has(item.id) && item.id in ONE_TIME_MESSAGES;
                    const step = PURCHASE_SEQUENCE.indexOf(item.id);
                    const locked = !owned && step > 0 && !ownedIds.has(PURCHASE_SEQUENCE[step - 1]);
                    const canAfford = owned || (!locked && kafela.points >= item.pointsCost);
                    return (
                      <div
                        key={item.id}
                        className={`bg-white border border-slate-200 p-4 flex flex-col justify-between ${
                          canAfford ? '' : 'opacity-65'
                        }`}
                      >
                        <div>
                          <div className="w-full h-20 bg-[#F2F6FA] border border-slate-200 mb-3 flex items-center justify-center text-4xl">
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
                            {owned ? '✅ مملوك' : `${item.pointsCost} نقطة`}
                          </span>
                          <button
                            onClick={() => startPurchase(item)}
                            disabled={!canAfford || creating === item.id}
                            className="px-4 py-1.5 text-xs font-bold text-white cursor-pointer disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
                            style={canAfford ? { backgroundColor: kafela.color } : undefined}
                          >
                            {creating === item.id
                              ? '...'
                              : owned
                                ? '🔓 عرض الرسالة'
                                : locked
                                  ? '🔒 اشترِ السابق أولاً'
                                  : !canAfford
                                    ? 'غير كافٍ'
                                    : item.id === APPROVAL_ITEM_ID
                                      ? 'شراء (QR)'
                                      : 'شراء'}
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
                  {ONE_TIME_MESSAGES[p.itemId] && (
                    <button
                      onClick={() => setMessageItemId(p.itemId)}
                      className="text-xs font-bold text-[#9E1B1B] underline cursor-pointer"
                    >
                      🔓 عرض الرسالة
                    </button>
                  )}
                  {p.targetKafelaName && (
                    <p className="text-xs text-amber-800 font-semibold">
                      ضد: {p.targetKafelaName}
                    </p>
                  )}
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
