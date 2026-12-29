import type {
  CafeSettings,
  CartDraftItem,
  DiscountType,
  OrderItem,
  ServiceChargeType,
} from '../types/index.ts';

function toSafeInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(n);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface CalculatedLine {
  itemDiscountAmount: number;
  addonsUnitTotal: number;
  unitPrice: number;
  quantity: number;
  rowTotal: number;
}

/**
 * Pure integer-based line item math (Toman). Avoids floating-point rounding drift.
 * Formula:
 *   grossUnit = baseUnitPrice + sizeDelta + addonsUnitTotal
 *   itemDiscountAmount = round((baseUnitPrice + sizeDelta) * itemDiscountPercent / 100)
 *   unitPrice = max(0, grossUnit - itemDiscountAmount)
 *   rowTotal = unitPrice * quantity
 */
export function calculateOrderLine(input: {
  baseUnitPrice: number;
  sizeDelta: number;
  itemDiscountPercent: number;
  addons: Array<{ price: number }>;
  quantity: number;
}): CalculatedLine {
  const baseUnitPrice = Math.max(0, toSafeInt(input.baseUnitPrice));
  const sizeDelta = Math.max(0, toSafeInt(input.sizeDelta));
  const discountPercent = clamp(toSafeInt(input.itemDiscountPercent), 0, 100);
  const quantity = Math.max(1, toSafeInt(input.quantity, 1));
  const addonsUnitTotal = input.addons.reduce(
    (sum, addon) => sum + Math.max(0, toSafeInt(addon.price)),
    0
  );

  const discountableBase = baseUnitPrice + sizeDelta;
  const itemDiscountAmount =
    discountPercent > 0
      ? Math.round((discountableBase * discountPercent) / 100)
      : 0;
  const unitPrice = Math.max(0, discountableBase - itemDiscountAmount + addonsUnitTotal);
  const rowTotal = unitPrice * quantity;

  return {
    itemDiscountAmount,
    addonsUnitTotal,
    unitPrice,
    quantity,
    rowTotal,
  };
}

export function buildOrderItemSnapshot(
  draft: CartDraftItem,
  id: string
): OrderItem {
  const calc = calculateOrderLine({
    baseUnitPrice: draft.baseUnitPrice,
    sizeDelta: draft.sizeDelta,
    itemDiscountPercent: draft.itemDiscountPercent,
    addons: draft.addons,
    quantity: draft.quantity,
  });

  return {
    id,
    productId: draft.productId,
    productName: draft.productName,
    categoryId: draft.categoryId,
    sizeId: draft.sizeId,
    sizeLabel: draft.sizeLabel,
    baseUnitPrice: Math.max(0, toSafeInt(draft.baseUnitPrice)),
    sizeDelta: Math.max(0, toSafeInt(draft.sizeDelta)),
    itemDiscountPercent: clamp(toSafeInt(draft.itemDiscountPercent), 0, 100),
    itemDiscountAmount: calc.itemDiscountAmount,
    addons: draft.addons.map((a) => ({
      id: a.id,
      label: a.label,
      price: Math.max(0, toSafeInt(a.price)),
    })),
    addonsUnitTotal: calc.addonsUnitTotal,
    unitPrice: calc.unitPrice,
    quantity: calc.quantity,
    rowTotal: calc.rowTotal,
    note: draft.note.trim(),
  };
}

export interface InvoiceTotalsInput {
  items: Array<{ rowTotal: number }>;
  discountType: DiscountType;
  discountValue: number;
  settings: Pick<
    CafeSettings,
    'taxEnabled' | 'taxPercent' | 'serviceChargeEnabled' | 'serviceChargeType' | 'serviceChargeValue'
  >;
}

export interface InvoiceTotalsResult {
  subtotal: number;
  discountAmount: number;
  afterDiscount: number;
  taxEnabled: boolean;
  taxPercent: number;
  taxAmount: number;
  serviceChargeEnabled: boolean;
  serviceChargeType: ServiceChargeType;
  serviceChargeValue: number;
  serviceChargeAmount: number;
  totalAmount: number;
}

/**
 * Exact integer invoice calculation:
 *   subtotal = sum(rowTotal)
 *   afterDiscount = max(0, subtotal - discountAmount)
 *   taxAmount = taxEnabled ? round(afterDiscount * taxPercent / 100) : 0
 *   serviceChargeAmount = serviceChargeEnabled ? (percent or fixed) : 0
 *   totalAmount = afterDiscount + taxAmount + serviceChargeAmount
 */
export function calculateInvoiceTotals(input: InvoiceTotalsInput): InvoiceTotalsResult {
  const subtotal = input.items.reduce(
    (sum, item) => sum + Math.max(0, toSafeInt(item.rowTotal)),
    0
  );

  let discountAmount = 0;
  const rawDiscount = Math.max(0, toSafeInt(input.discountValue));
  if (input.discountType === 'percent') {
    const pct = clamp(rawDiscount, 0, 100);
    discountAmount = Math.round((subtotal * pct) / 100);
  } else if (input.discountType === 'fixed') {
    discountAmount = Math.min(subtotal, rawDiscount);
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);

  const taxEnabled = Boolean(input.settings.taxEnabled);
  const taxPercent = clamp(Number(input.settings.taxPercent) || 0, 0, 50);
  const taxAmount =
    taxEnabled && taxPercent > 0
      ? Math.round((afterDiscount * taxPercent) / 100)
      : 0;

  const serviceChargeEnabled = Boolean(input.settings.serviceChargeEnabled);
  const serviceChargeType: ServiceChargeType =
    input.settings.serviceChargeType === 'percent' ? 'percent' : 'fixed';
  const serviceChargeValue = Math.max(0, toSafeInt(input.settings.serviceChargeValue));

  let serviceChargeAmount = 0;
  if (serviceChargeEnabled && serviceChargeValue > 0 && subtotal > 0) {
    serviceChargeAmount =
      serviceChargeType === 'percent'
        ? Math.round((afterDiscount * clamp(serviceChargeValue, 0, 50)) / 100)
        : serviceChargeValue;
  }

  const totalAmount = afterDiscount + taxAmount + serviceChargeAmount;

  return {
    subtotal,
    discountAmount,
    afterDiscount,
    taxEnabled,
    taxPercent,
    taxAmount,
    serviceChargeEnabled,
    serviceChargeType,
    serviceChargeValue,
    serviceChargeAmount,
    totalAmount,
  };
}
