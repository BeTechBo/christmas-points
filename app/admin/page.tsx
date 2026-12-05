'use client';

import { useState, useEffect } from 'react';
import { Kafela, ShopItem, Purchase, PurchaseRequest } from '@/lib/types';
import { KAFELAS, KAFELA_IDS } from '@/lib/constants';
import {
  subscribeKafelas,
  subscribeShop,
  subscribePurchases,
  subscribePurchaseRequests,
  verifyAdmin,
} from '@/lib/firestore';
import { AdminPanel, AdminLogin } from '@/components/AdminPanel';

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [kafelas, setKafelas] = useState<Record<string, Kafela>>(
    Object.fromEntries(KAFELA_IDS.map((id) => [id, { ...KAFELAS[id] }]))
  );
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);

  useEffect(() => {
    const savedSecret =
      typeof window !== 'undefined' ? localStorage.getItem('christmas_admin_secret') : null;
    if (!savedSecret) {
      setChecking(false);
      return;
    }
    verifyAdmin(savedSecret)
      .then((ok) => {
        if (ok) {
          setIsLoggedIn(true);
        } else {
          localStorage.removeItem('christmas_admin_secret');
        }
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    const unsubs = [
      subscribeKafelas(setKafelas),
      subscribeShop(setShopItems),
      subscribePurchases(setPurchases),
      subscribePurchaseRequests(setRequests),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isLoggedIn]);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center" dir="rtl">
        <p className="text-sm font-bold text-slate-600">جاري التحقق...</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <AdminLogin
        onLogin={(pwd) => {
          localStorage.setItem('christmas_admin_secret', pwd);
          setIsLoggedIn(true);
        }}
      />
    );
  }

  return (
    <AdminPanel
      kafelas={kafelas}
      shopItems={shopItems}
      purchases={purchases}
      requests={requests}
      onLogout={() => {
        localStorage.removeItem('christmas_admin_secret');
        setIsLoggedIn(false);
      }}
    />
  );
}
