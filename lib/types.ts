// Teams are Firestore docs: the 4 defaults use readable ids, admin-added ones get auto ids.
export type KafelaId = string;

export interface Kafela {
  id: KafelaId;
  nameAr: string;
  nameEn: string;
  color: string;
  gradient: string;
  accentColor: string;
  textColor: string;
  borderColor: string;
  glowColor: string;
  icon: string;
  description: string;
  points: number;
  leaders: string[];
  pin?: string;
}

export interface ShopItem {
  id: string;
  nameAr: string;
  nameEn: string;
  description: string;
  pointsCost: number;
  imageUrl?: string;
  placeholderEmoji: string;
  category: string;
  available: boolean;
  order?: number;
  isWildcard?: boolean;
  wildcardDeduction?: number;
}

export interface Purchase {
  id: string;
  kafelaId: KafelaId;
  itemId: string;
  itemName: string;
  pointsCost: number;
  timestamp: number;
  purchasedBy?: string;
  targetKafelaId?: KafelaId;
  targetKafelaName?: string;
  wildcardDeduction?: number;
}

export interface PurchaseRequest {
  id: string;
  kafelaId: KafelaId;
  kafelaName: string;
  itemId: string;
  itemName: string;
  pointsCost: number;
  targetKafelaId?: KafelaId;
  targetKafelaName?: string;
  wildcardDeduction?: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  resolvedAt?: number;
}

export interface PointsEvent {
  id: string;
  kafelaId: KafelaId;
  points: number;
  reason: string;
  timestamp: number;
  adminNote?: string;
}

export interface AppSettings {
  adminPassword: string;
  eventName: string;
  eventDate: string;
  shopEnabled: boolean;
}
