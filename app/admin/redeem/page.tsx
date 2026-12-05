'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { approvePurchaseRequest, verifyAdmin } from '@/lib/firestore';
import { PurchaseRequest } from '@/lib/types';

function RedeemContent() {
  const searchParams = useSearchParams();
  const requestId = searchParams.get('id');

  const [isAdmin, setIsAdmin] = useState(false);
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
    request?: PurchaseRequest;
  } | null>(null);

  useEffect(() => {
    const savedSecret =
      typeof window !== 'undefined' ? localStorage.getItem('christmas_admin_secret') : null;
    if (!savedSecret) {
      setCheckedAuth(true);
      return;
    }
    verifyAdmin(savedSecret)
      .then((ok) => {
        if (ok) {
          setIsAdmin(true);
        } else {
          localStorage.removeItem('christmas_admin_secret');
        }
      })
      .finally(() => setCheckedAuth(true));
  }, []);

  useEffect(() => {
    if (!checkedAuth || !isAdmin || !requestId || result || processing) return;

    setProcessing(true);
    approvePurchaseRequest(requestId)
      .then((res) => setResult(res))
      .catch(() => setResult({ ok: false, message: 'حدث خطأ أثناء تنفيذ الطلب' }))
      .finally(() => setProcessing(false));
  }, [checkedAuth, isAdmin, requestId, result, processing]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const ok = await verifyAdmin(password);
      if (ok) {
        localStorage.setItem('christmas_admin_secret', password);
        setIsAdmin(true);
      } else {
        setAuthError('كلمة المرور غير صحيحة');
      }
    } catch {
      setAuthError('حدث خطأ في الاتصال');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!requestId) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-sm bg-white border border-slate-200 border-t-4 border-t-[#9E1B1B] p-6 text-center">
          <p className="text-red-700 font-bold mb-4">رابط غير صالح (لا يوجد رقم طلب)</p>
          <Link href="/admin" className="inline-block px-5 py-2 bg-[#9E1B1B] text-white text-sm font-bold">
            الذهاب للوحة الإدارة
          </Link>
        </div>
      </div>
    );
  }

  if (!checkedAuth) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-4" dir="rtl">
        <p className="text-sm font-bold text-slate-600">جاري التحقق من صلاحية المشرف...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-sm bg-white border border-slate-200 border-t-4 border-t-[#9E1B1B] p-6">
          <h1 className="text-lg font-bold text-slate-900 text-center mb-1">تأكيد دخول المشرف</h1>
          <p className="text-xs text-slate-500 text-center mb-4">
            هذا الرمز مخصص للمشرف فقط. أدخل كلمة مرور المشرف للمتابعة
          </p>
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#F8FAFC] px-4 py-3 text-slate-900 text-center text-lg outline-none border border-slate-300 focus:border-[#9E1B1B]"
              placeholder="••••••••"
              dir="ltr"
            />
            {authError && <p className="text-red-700 text-xs text-center font-bold">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 bg-[#9E1B1B] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {authLoading ? '...' : 'دخول وتأكيد الشراء'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-sm bg-white border border-slate-200 border-t-4 border-t-[#9E1B1B] p-6 text-center shadow-sm">
        {processing && !result && (
          <div className="py-8">
            <p className="text-base font-bold text-slate-700">جاري تأكيد الشراء وخصم النقاط...</p>
          </div>
        )}

        {result && (
          <div className="py-2">
            <div className="text-5xl mb-3">{result.ok ? '✅' : '⚠️'}</div>
            <h1 className={`text-xl font-black mb-2 ${result.ok ? 'text-emerald-800' : 'text-red-800'}`}>
              {result.message}
            </h1>

            {result.request && (
              <div className="bg-[#F8FAFC] border border-slate-200 p-4 text-right space-y-1.5 my-4 text-sm">
                <p><span className="text-slate-500">القافلة:</span> <strong>{result.request.kafelaName}</strong></p>
                <p><span className="text-slate-500">العنصر:</span> <strong>{result.request.itemName}</strong></p>
                <p><span className="text-slate-500">النقاط المخصومة:</span> <strong className="text-red-700">{result.request.pointsCost} نقطة</strong></p>
                {result.request.targetKafelaName && (
                  <p>
                    <span className="text-slate-500">خصم Wildcard من:</span>{' '}
                    <strong className="text-amber-800">
                      {result.request.targetKafelaName} (-{result.request.wildcardDeduction ?? 50})
                    </strong>
                  </p>
                )}
              </div>
            )}

            <Link
              href="/admin"
              className="block w-full py-3 bg-[#9E1B1B] hover:bg-[#7F1D1D] text-white font-bold text-sm"
            >
              فتح لوحة الإدارة
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function RedeemPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F2F6FA]" />}>
      <RedeemContent />
    </Suspense>
  );
}
