import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
  increment,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { KafelaId, Kafela, ShopItem, Purchase, PointsEvent, AppSettings } from './types';
import { KAFELAS, SHOP_ITEMS } from './constants';

// ─── Collection refs ─────────────────────────────────────────────
const kafelasRef = collection(db, 'kafelas');
const shopRef = collection(db, 'shop');
const purchasesRef = collection(db, 'purchases');
const eventsRef = collection(db, 'pointsEvents');
const settingsRef = doc(db, 'settings', 'app');

// ─── Initialization ───────────────────────────────────────────────
export async function initializeData() {
  // Init kafelas
  for (const id of Object.keys(KAFELAS) as KafelaId[]) {
    const ref = doc(kafelasRef, id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { ...KAFELAS[id], points: 0, leaders: [] });
    }
  }
  // Init shop items
  for (const item of SHOP_ITEMS) {
    const ref = doc(shopRef, item.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, item);
    }
  }
  // Init settings
  const settingsSnap = await getDoc(settingsRef);
  if (!settingsSnap.exists()) {
    await setDoc(settingsRef, {
      adminPassword: 'admin123',
      eventName: 'احتفال عيد الميلاد',
      eventDate: '2026-12-25',
      shopEnabled: true,
    });
  }
}

// ─── Real-time listeners ───────────────────────────────────────────
export function subscribeKafelas(callback: (kafelas: Record<string, Kafela>) => void) {
  return onSnapshot(kafelasRef, (snap) => {
    const data: Record<string, Kafela> = {};
    snap.forEach((d) => {
      data[d.id] = d.data() as Kafela;
    });
    callback(data);
  });
}

export function subscribeShop(callback: (items: ShopItem[]) => void) {
  return onSnapshot(shopRef, (snap) => {
    const items: ShopItem[] = [];
    snap.forEach((d) => items.push(d.data() as ShopItem));
    callback(items);
  });
}

export function subscribePurchases(callback: (purchases: Purchase[]) => void) {
  const q = query(purchasesRef, orderBy('timestamp', 'desc'));
  return onSnapshot(q, (snap) => {
    const purchases: Purchase[] = [];
    snap.forEach((d) => {
      const data = d.data();
      purchases.push({
        ...data,
        id: d.id,
        timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toMillis() : data.timestamp,
      } as Purchase);
    });
    callback(purchases);
  });
}

export function subscribeSettings(callback: (s: AppSettings) => void) {
  return onSnapshot(settingsRef, (snap) => {
    if (snap.exists()) callback(snap.data() as AppSettings);
  });
}

// ─── Admin actions ─────────────────────────────────────────────────
export async function addPoints(kafelaId: KafelaId, points: number, reason: string) {
  const batch = writeBatch(db);
  const kafelaDoc = doc(kafelasRef, kafelaId);
  batch.update(kafelaDoc, { points: increment(points) });
  const eventDoc = doc(eventsRef);
  batch.set(eventDoc, {
    kafelaId,
    points,
    reason,
    timestamp: serverTimestamp(),
  });
  await batch.commit();
}

export async function setLeaders(kafelaId: KafelaId, leaders: string[]) {
  await updateDoc(doc(kafelasRef, kafelaId), { leaders });
}

export async function updateShopItem(itemId: string, data: Partial<ShopItem>) {
  await updateDoc(doc(shopRef, itemId), data);
}

export async function buyItem(kafelaId: KafelaId, item: ShopItem): Promise<boolean> {
  const kafelaSnap = await getDoc(doc(kafelasRef, kafelaId));
  if (!kafelaSnap.exists()) return false;
  const kafela = kafelaSnap.data() as Kafela;
  if (kafela.points < item.pointsCost) return false;

  const batch = writeBatch(db);
  batch.update(doc(kafelasRef, kafelaId), { points: increment(-item.pointsCost) });
  batch.set(doc(purchasesRef), {
    kafelaId,
    itemId: item.id,
    itemName: item.nameAr,
    pointsCost: item.pointsCost,
    timestamp: serverTimestamp(),
  });
  await batch.commit();
  return true;
}

export async function getPointsHistory(kafelaId: KafelaId): Promise<PointsEvent[]> {
  const q = query(eventsRef, orderBy('timestamp', 'desc'));
  const snap = await getDocs(q);
  const events: PointsEvent[] = [];
  snap.forEach((d) => {
    const data = d.data();
    if (data.kafelaId === kafelaId) {
      events.push({
        ...data,
        id: d.id,
        timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toMillis() : Date.now(),
      } as PointsEvent);
    }
  });
  return events;
}

export async function verifyAdmin(password: string): Promise<boolean> {
  const snap = await getDoc(settingsRef);
  if (!snap.exists()) return false;
  const settings = snap.data() as AppSettings;
  return settings.adminPassword === password;
}

export async function resetAllPoints() {
  const batch = writeBatch(db);
  for (const id of ['faris', 'babel', 'sheba', 'arabia']) {
    batch.update(doc(kafelasRef, id), { points: 0 });
  }
  await batch.commit();
}
