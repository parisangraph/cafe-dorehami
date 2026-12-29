export type CategoryId =
  | 'hot_coffee'
  | 'cold_coffee'
  | 'hot_drinks'
  | 'cold_drinks'
  | 'breakfast'
  | 'desserts';

export interface ProductSize {
  id: string;
  label: string;
  priceDelta: number; // Integer Toman added to basePrice
}

export interface ProductAddon {
  id: string;
  label: string;
  price: number; // Integer Toman
}

export interface Category {
  id: CategoryId | string;
  name: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  imageUrl: string;
  price: number; // Integer Toman (base sample price, editable in admin)
  discountPercent: number; // 0..100 integer
  isAvailable: boolean;
  isActive: boolean;
  isPopular: boolean;
  sizes: ProductSize[];
  addons: ProductAddon[];
  sortOrder: number;
  updatedAt: string;
}

export type OrderType = 'dine_in' | 'takeaway';

export type OrderStatus =
  | 'registered'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type DiscountType = 'none' | 'percent' | 'fixed';

export type ServiceChargeType = 'percent' | 'fixed';

export interface SelectedAddonSnapshot {
  id: string;
  label: string;
  price: number;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  categoryId: string;
  sizeId: string | null;
  sizeLabel: string | null;
  baseUnitPrice: number;
  sizeDelta: number;
  itemDiscountPercent: number;
  itemDiscountAmount: number;
  addons: SelectedAddonSnapshot[];
  addonsUnitTotal: number;
  unitPrice: number; // Effective unit price after discount + size + addons (integer Toman)
  quantity: number;
  rowTotal: number; // unitPrice * quantity (integer Toman)
  note: string;
}

export interface CafeSettings {
  cafeName: string;
  tagline: string;
  logoUrl: string;
  phone: string;
  address: string;
  workingHours: string;
  instagramHandle: string;
  telegramHandle: string;
  whatsappPhone: string;
  aboutTitle: string;
  aboutBody: string;
  taxEnabled: boolean;
  taxPercent: number;
  serviceChargeEnabled: boolean;
  serviceChargeType: ServiceChargeType;
  serviceChargeValue: number;
  defaultDiscountEnabled: boolean;
  defaultDiscountType: Exclude<DiscountType, 'none'>;
  defaultDiscountValue: number;
  invoiceFooterNote: string;
  currencyLabel: string;
  priceNotice: string;
  tableCount: number;
}

export interface Order {
  id: string;
  invoiceNumber: string;
  customerName: string;
  orderType: OrderType;
  tableNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxEnabled: boolean;
  taxPercent: number;
  taxAmount: number;
  serviceChargeEnabled: boolean;
  serviceChargeType: ServiceChargeType;
  serviceChargeValue: number;
  serviceChargeAmount: number;
  totalAmount: number;
  notes: string;
  cafeSnapshot: {
    cafeName: string;
    phone: string;
    address: string;
    workingHours: string;
    invoiceFooterNote: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CartDraftItem {
  draftId: string;
  productId: string;
  productName: string;
  categoryId: string;
  imageUrl: string;
  baseUnitPrice: number;
  sizeId: string | null;
  sizeLabel: string | null;
  sizeDelta: number;
  itemDiscountPercent: number;
  addons: SelectedAddonSnapshot[];
  quantity: number;
  note: string;
}

export interface SalesSummary {
  rangeLabel: string;
  totalOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  totalDiscounts: number;
  totalTax: number;
  totalServiceCharge: number;
  averageOrderValue: number;
  topProducts: Array<{
    productId: string;
    productName: string;
    categoryId: string;
    quantity: number;
    revenue: number;
  }>;
  categoryBreakdown: Array<{
    categoryId: string;
    categoryName: string;
    quantity: number;
    revenue: number;
  }>;
  dailySeries: Array<{
    dateKey: string;
    label: string;
    orders: number;
    revenue: number;
  }>;
}

export interface AuthStatus {
  authenticated: boolean;
  setupRequired: boolean;
  envManaged: boolean;
  username?: string;
}

export type ActiveView = 'home' | 'menu' | 'pos' | 'about' | 'admin';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  registered: 'ثبت شده',
  preparing: 'در حال آماده‌سازی',
  ready: 'آماده تحویل',
  completed: 'تکمیل شده',
  cancelled: 'لغو شده',
};

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  dine_in: 'سرو داخل کافه',
  takeaway: 'بیرون‌بر',
};
