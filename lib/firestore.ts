import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
  increment,
  writeBatch,
  runTransaction,
  where,
  Transaction,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  KafelaId,
  Kafela,
  ShopItem,
  Purchase,
  PurchaseRequest,
  PointsEvent,
  AppSettings,
} from './types';
import {
  KAFELAS,
  SHOP_ITEMS,
  DEFAULT_KAFELA_PINS,
  ONE_TIME_MESSAGES,
  PURCHASE_SEQUENCE,
  APPROVAL_ITEM_ID,
} from './constants';

const ALREADY_OWNED = 'هذا العنصر مملوك لقافلتك بالفعل';
// One-time purchases use a fixed doc id so the approval transaction can detect a duplicate.
const oneTimePurchaseId = (kafelaId: string, itemId: string) => `${kafelaId}_${itemId}`;

// ─── Collection refs ─────────────────────────────────────────────
const kafelasRef = collection(db, 'kafelas');
const shopRef = collection(db, 'shop');
const purchasesRef = collection(db, 'purchases');
const requestsRef = collection(db, 'purchaseRequests');
const eventsRef = collection(db, 'pointsEvents');
const settingsRef = doc(db, 'settings', 'app');

// ─── Initialization & Shop Migration ──────────────────────────────
export async function initializeData() {
  const settingsSnap = await getDoc(settingsRef);
  const freshDb = !settingsSnap.exists();

  // Init kafelas: seed defaults only on a fresh DB, so teams the admin removed stay removed.
  for (const id of Object.keys(KAFELAS)) {
    const ref = doc(kafelasRef, id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      if (freshDb) await setDoc(ref, { ...KAFELAS[id], points: 0, leaders: [], pin: DEFAULT_KAFELA_PINS[id] });
    } else if (!snap.data().pin) {
      await updateDoc(ref, { pin: DEFAULT_KAFELA_PINS[id] });
    }
  }

  // Migrate old item1..item8 if present & ensure new 10 items exist
  const letter1Snap = await getDoc(doc(shopRef, 'letter1'));
  if (!letter1Snap.exists()) {
    for (let i = 1; i <= 8; i++) {
      await deleteDoc(doc(shopRef, `item${i}`)).catch(() => {});
    }
    for (const item of SHOP_ITEMS) {
      await setDoc(doc(shopRef, item.id), item);
    }
  } else {
    for (const item of SHOP_ITEMS) {
      const ref = doc(shopRef, item.id);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, item);
      }
    }
  }

  // Init settings
  if (freshDb) {
    await setDoc(settingsRef, {
      adminPassword: 'Admin1234',
      eventName: 'احتفال عيد الميلاد',
      eventDate: '2026-12-25',
      shopEnabled: true,
    });
  } else if (settingsSnap.data().adminPassword === 'admin123') {
    // Existing DBs were seeded with the old default password.
    await updateDoc(settingsRef, { adminPassword: 'Admin1234' });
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
    items.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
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
        timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toMillis() : data.timestamp || Date.now(),
      } as Purchase);
    });
    callback(purchases);
  });
}

export function subscribePurchaseRequests(callback: (reqs: PurchaseRequest[]) => void) {
  const q = query(requestsRef, orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    const reqs: PurchaseRequest[] = [];
    snap.forEach((d) => {
      const data = d.data();
      reqs.push({
        ...data,
        id: d.id,
        createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : data.createdAt || Date.now(),
        resolvedAt: data.resolvedAt instanceof Timestamp ? data.resolvedAt.toMillis() : data.resolvedAt,
      } as PurchaseRequest);
    });
    callback(reqs);
  });
}

export function subscribePurchaseRequest(
  requestId: string,
  callback: (req: PurchaseRequest | null) => void
) {
  return onSnapshot(doc(requestsRef, requestId), (snap) => {
    if (!snap.exists()) {
      callback(null);
      return;
    }
    const data = snap.data();
    callback({
      ...data,
      id: snap.id,
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : data.createdAt || Date.now(),
      resolvedAt: data.resolvedAt instanceof Timestamp ? data.resolvedAt.toMillis() : data.resolvedAt,
    } as PurchaseRequest);
  });
}

export function subscribeSettings(callback: (s: AppSettings) => void) {
  return onSnapshot(settingsRef, (snap) => {
    if (snap.exists()) callback(snap.data() as AppSettings);
  });
}

// ─── QR Purchase Request Flow ─────────────────────────────────────
export async function createPurchaseRequest(
  kafela: Kafela,
  item: ShopItem,
  targetKafela?: Kafela
): Promise<string> {
  if (kafela.points < item.pointsCost) {
    throw new Error('نقاطك غير كافية');
  }
  if (item.isWildcard && !targetKafela) {
    throw new Error('اختر القافلة المستهدفة');
  }
  if (item.id in ONE_TIME_MESSAGES) {
    const owned = await getDocs(
      query(purchasesRef, where('kafelaId', '==', kafela.id), where('itemId', '==', item.id))
    );
    if (!owned.empty) throw new Error(ALREADY_OWNED);
  }

  const payload: Record<string, unknown> = {
    kafelaId: kafela.id,
    kafelaName: kafela.nameAr,
    itemId: item.id,
    itemName: item.nameAr,
    pointsCost: item.pointsCost,
    status: 'pending',
    createdAt: serverTimestamp(),
  };

  if (item.isWildcard && targetKafela) {
    payload.targetKafelaId = targetKafela.id;
    payload.targetKafelaName = targetKafela.nameAr;
    payload.wildcardDeduction = item.wildcardDeduction ?? 50;
  }

  const docRef = await addDoc(requestsRef, payload);
  return docRef.id;
}

export async function approvePurchaseRequest(
  requestId: string
): Promise<{ ok: boolean; message: string; request?: PurchaseRequest }> {
  return await runTransaction(db, async (tx) => {
    const reqRef = doc(requestsRef, requestId);
    const reqSnap = await tx.get(reqRef);

    if (!reqSnap.exists()) {
      return { ok: false, message: 'طلب الشراء غير موجود' };
    }

    const reqData = reqSnap.data() as Omit<PurchaseRequest, 'id'>;
    if (reqData.status === 'approved') {
      return {
        ok: false,
        message: 'تم تفعيل هذا الرمز مسبقاً',
        request: { ...reqData, id: reqSnap.id },
      };
    }
    if (reqData.status === 'rejected') {
      return {
        ok: false,
        message: 'تم رفض هذا الطلب مسبقاً',
        request: { ...reqData, id: reqSnap.id },
      };
    }

    const error = await purchaseInTx(tx, reqData);
    if (error) return { ok: false, message: error };

    tx.update(reqRef, {
      status: 'approved',
      resolvedAt: serverTimestamp(),
    });

    return {
      ok: true,
      message: 'تم تأكيد الشراء وخصم النقاط بنجاح',
      request: { ...reqData, id: reqSnap.id, status: 'approved' },
    };
  });
}

// Buy any item except the hint immediately, without admin approval.
export async function buyItem(
  kafela: Kafela,
  item: ShopItem,
  targetKafela?: Kafela
): Promise<{ ok: boolean; message: string }> {
  if (item.id === APPROVAL_ITEM_ID) {
    return { ok: false, message: 'التلميح يحتاج موافقة المشرف' };
  }
  if (item.isWildcard && !targetKafela) {
    return { ok: false, message: 'اختر القافلة المستهدفة' };
  }
  return await runTransaction(db, async (tx) => {
    const error = await purchaseInTx(tx, {
      kafelaId: kafela.id,
      itemId: item.id,
      itemName: item.nameAr,
      pointsCost: item.pointsCost,
      ...(item.isWildcard && targetKafela
        ? {
            targetKafelaId: targetKafela.id,
            targetKafelaName: targetKafela.nameAr,
            wildcardDeduction: item.wildcardDeduction ?? 50,
          }
        : {}),
    });
    return error ? { ok: false, message: error } : { ok: true, message: 'تم الشراء وخصم النقاط بنجاح' };
  });
}

type PurchaseInput = Pick<
  PurchaseRequest,
  'kafelaId' | 'itemId' | 'itemName' | 'pointsCost' | 'targetKafelaId' | 'targetKafelaName' | 'wildcardDeduction'
>;

// Checks points, ownership and the sequence, then deducts points and records the purchase.
// Returns an error message, or null on success. Shared by direct buys and approved requests.
async function purchaseInTx(tx: Transaction, p: PurchaseInput): Promise<string | null> {
  const buyerRef = doc(kafelasRef, p.kafelaId);
  const buyerSnap = await tx.get(buyerRef);
  if (!buyerSnap.exists()) return 'القافلة غير موجودة';

  const buyerPoints = (buyerSnap.data() as Kafela).points || 0;
  if (buyerPoints < p.pointsCost) return 'نقاط القافلة غير كافية';

  const oneTime = p.itemId in ONE_TIME_MESSAGES;
  const purchaseDoc = oneTime ? doc(purchasesRef, oneTimePurchaseId(p.kafelaId, p.itemId)) : doc(purchasesRef);
  if (oneTime && (await tx.get(purchaseDoc)).exists()) return ALREADY_OWNED;

  const step = PURCHASE_SEQUENCE.indexOf(p.itemId);
  if (step > 0) {
    const prevId = PURCHASE_SEQUENCE[step - 1];
    if (!(await tx.get(doc(purchasesRef, oneTimePurchaseId(p.kafelaId, prevId)))).exists()) {
      const prevName = SHOP_ITEMS.find((i) => i.id === prevId)?.nameAr ?? prevId;
      return `يجب شراء ${prevName} أولاً`;
    }
  }

  // Read target kafela before writes if wildcard
  let targetRef = null;
  let targetNewPoints = 0;
  if (p.targetKafelaId) {
    targetRef = doc(kafelasRef, p.targetKafelaId);
    const targetSnap = await tx.get(targetRef);
    if (targetSnap.exists()) {
      const currentTargetPts = (targetSnap.data() as Kafela).points || 0;
      targetNewPoints = Math.max(0, currentTargetPts - (p.wildcardDeduction ?? 50));
    } else {
      targetRef = null;
    }
  }

  // Perform writes
  tx.update(buyerRef, { points: buyerPoints - p.pointsCost });
  if (targetRef) tx.update(targetRef, { points: targetNewPoints });

  const purchasePayload: Record<string, unknown> = {
    kafelaId: p.kafelaId,
    itemId: p.itemId,
    itemName: p.itemName,
    pointsCost: p.pointsCost,
    timestamp: serverTimestamp(),
  };
  if (p.targetKafelaId) {
    purchasePayload.targetKafelaId = p.targetKafelaId;
    purchasePayload.targetKafelaName = p.targetKafelaName;
    purchasePayload.wildcardDeduction = p.wildcardDeduction ?? 50;
  }
  tx.set(purchaseDoc, purchasePayload);
  return null;
}

export async function rejectPurchaseRequest(requestId: string) {
  await updateDoc(doc(requestsRef, requestId), {
    status: 'rejected',
    resolvedAt: serverTimestamp(),
  });
}

export async function cancelPurchase(
  purchaseId: string
): Promise<{ ok: boolean; message: string }> {
  return await runTransaction(db, async (tx) => {
    const purchaseRef = doc(purchasesRef, purchaseId);
    const purchaseSnap = await tx.get(purchaseRef);

    if (!purchaseSnap.exists()) {
      return { ok: false, message: 'عملية الشراء غير موجودة أو تم إلغاؤها مسبقاً' };
    }

    const purchase = purchaseSnap.data() as Omit<Purchase, 'id'>;
    const buyerRef = doc(kafelasRef, purchase.kafelaId);
    const buyerSnap = await tx.get(buyerRef);

    let targetRef = null;
    let targetNewPoints = 0;
    if (purchase.targetKafelaId) {
      targetRef = doc(kafelasRef, purchase.targetKafelaId);
      const targetSnap = await tx.get(targetRef);
      if (targetSnap.exists()) {
        const currentTargetPts = (targetSnap.data() as Kafela).points || 0;
        targetNewPoints = currentTargetPts + (purchase.wildcardDeduction ?? 50);
      } else {
        targetRef = null;
      }
    }

    if (buyerSnap.exists()) {
      const currentBuyerPts = (buyerSnap.data() as Kafela).points || 0;
      tx.update(buyerRef, { points: currentBuyerPts + purchase.pointsCost });
    }

    if (targetRef) {
      tx.update(targetRef, { points: targetNewPoints });
    }

    tx.delete(purchaseRef);

    return { ok: true, message: 'تم إلغاء الشراء واسترداد النقاط بنجاح' };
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

export async function addKafela(data: { nameAr: string; icon: string; color: string; pin: string }) {
  const ref = doc(kafelasRef);
  // Reuse a default team's static fields (gradient etc.), then override the team-specific ones.
  const kafela: Kafela = {
    ...KAFELAS.faris,
    ...data,
    id: ref.id,
    nameEn: data.nameAr,
    textColor: data.color,
    borderColor: data.color,
    glowColor: `${data.color}14`,
    description: '',
    points: 0,
    leaders: [],
  };
  await setDoc(ref, kafela);
}

export async function deleteKafela(kafelaId: KafelaId) {
  await deleteDoc(doc(kafelasRef, kafelaId));
}

export async function setLeaders(kafelaId: KafelaId, leaders: string[]) {
  await updateDoc(doc(kafelasRef, kafelaId), { leaders });
}

export async function setKafelaPin(kafelaId: KafelaId, pin: string) {
  await updateDoc(doc(kafelasRef, kafelaId), { pin });
}

export async function updateShopItem(itemId: string, data: Partial<ShopItem>) {
  await updateDoc(doc(shopRef, itemId), data);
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
  let snap = await getDoc(settingsRef);
  // Fresh DB (emulator restarts wipe data): seed it so /admin works without visiting home first.
  if (!snap.exists()) {
    await initializeData();
    snap = await getDoc(settingsRef);
  }
  return (snap.data() as AppSettings | undefined)?.adminPassword === password;
}

export async function resetAllPoints() {
  const batch = writeBatch(db);
  (await getDocs(kafelasRef)).forEach((d) => batch.update(d.ref, { points: 0 }));
  await batch.commit();
}
