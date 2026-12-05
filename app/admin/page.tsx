'use client';

import { useState, useEffect } from 'react';
import { Kafela, ShopItem, Purchase, PurchaseRequest } from '@/lib/types';
import { KAFELAS, KAFELA_IDS } from '@/lib/constants';
import {
  subscribeKafelas,
  subscribeShop,
  subscribePurchases,
  subscribePurchaseRequests,
} from '@/lib/firestore';
import { AdminPanel, AdminLogin } from '@/components/AdminPanel';

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [kafelas, setKafelas] = useState<Record<string, Kafela>>(
    Object.fromEntries(KAFELA_IDS.map((id) => [id, { ...KAFELAS[id] }]))
  );
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('christmas_admin_auth') === 'true') {
      setIsLoggedIn(true);
    }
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

  if (!isLoggedIn) {
    return (
      <AdminLogin
        onLogin={() => {
          localStorage.setItem('christmas_admin_auth', 'true');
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
        localStorage.removeItem('christmas_admin_auth');
        setIsLoggedIn(false);
      }}
    />
  );
}
