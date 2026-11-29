'use client';

import { useState, useEffect } from 'react';
import { Kafela, ShopItem } from '@/lib/types';
import { KAFELAS, KAFELA_IDS } from '@/lib/constants';
import { subscribeKafelas, subscribeShop } from '@/lib/firestore';
import { AdminPanel, AdminLogin } from '@/components/AdminPanel';

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [kafelas, setKafelas] = useState<Record<string, Kafela>>(
    Object.fromEntries(KAFELA_IDS.map((id) => [id, { ...KAFELAS[id] }]))
  );
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const unsubs = [
      subscribeKafelas(setKafelas),
      subscribeShop(setShopItems),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isLoggedIn]);

  if (!isLoggedIn) {
    return <AdminLogin onLogin={() => setIsLoggedIn(true)} />;
  }

  return (
    <AdminPanel
      kafelas={kafelas}
      shopItems={shopItems}
      onLogout={() => setIsLoggedIn(false)}
    />
  );
}
