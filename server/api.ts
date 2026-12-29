import crypto from 'crypto';
import { Router } from 'express';
import { getDb, nextInvoiceNumber, saveDb } from './db.ts';
import {
  createSession,
  extractBearerToken,
  getEnvAdminPassword,
  hashPassword,
  isSetupRequired,
  requireAdmin,
  revokeToken,
  validateToken,
  verifyEnvPassword,
  verifyPasswordScrypt,
} from './auth.ts';
import {
  ORDER_STATUS_LABELS,
  type CafeSettings,
  type DiscountType,
  type Order,
  type OrderItem,
  type OrderStatus,
  type OrderType,
  type Product,
  type ProductAddon,
  type ProductSize,
  type SalesSummary,
} from '../src/types/index.ts';
import {
  calculateInvoiceTotals,
  calculateOrderLine,
} from '../src/utils/pricing.ts';
import {
  formatShortJalaliDay,
  sanitizeImageUrl,
} from '../src/utils/format.ts';

const router = Router();

const VALID_STATUSES: OrderStatus[] = [
  'registered',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

function toPositiveInt(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}

function sanitizeSizes(raw: unknown): ProductSize[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry, idx) => {
      const obj = entry as Record<string, unknown>;
      const label = String(obj?.label ?? '').trim();
      if (!label) return null;
      return {
        id: String(obj?.id ?? `sz-${idx + 1}`).trim() || `sz-${idx + 1}`,
        label: label.slice(0, 60),
        priceDelta: toPositiveInt(obj?.priceDelta, 0),
      };
    })
    .filter((v): v is ProductSize => v !== null);
}

function sanitizeAddons(raw: unknown): ProductAddon[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry, idx) => {
      const obj = entry as Record<string, unknown>;
      const label = String(obj?.label ?? '').trim();
      if (!label) return null;
      return {
        id: String(obj?.id ?? `ad-${idx + 1}`).trim() || `ad-${idx + 1}`,
        label: label.slice(0, 60),
        price: toPositiveInt(obj?.price, 0),
      };
    })
    .filter((v): v is ProductAddon => v !== null);
}

// ==========================================
// Health
// ==========================================
router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'dorehami-cafe-api' });
});

// ==========================================
// Auth Routes
// ==========================================
router.get('/auth/me', (req, res) => {
  const token = extractBearerToken(req);
  const check = validateToken(token);
  res.json({
    authenticated: check.valid,
    setupRequired: isSetupRequired(),
    envManaged: getEnvAdminPassword().length > 0,
    username: check.valid ? check.username : undefined,
  });
});

router.post('/auth/setup', (req, res) => {
  if (getEnvAdminPassword().length > 0) {
    res.status(403).json({
      error: 'رمز مدیر از طریق متغیر محیطی تنظیم شده است.',
    });
    return;
  }
  const db = getDb();
  if (db.admin !== null) {
    res.status(403).json({
      error: 'حساب مدیر قبلاً راه‌اندازی شده است. لطفاً وارد شوید.',
    });
    return;
  }
  const username = String(req.body?.username ?? 'admin').trim() || 'admin';
  const password = String(req.body?.password ?? '');
  if (password.length < 6) {
    res.status(400).json({
      error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.',
    });
    return;
  }
  const { hash, salt } = hashPassword(password);
  db.admin = {
    username: username.slice(0, 40),
    passwordHash: hash,
    salt,
    createdAt: new Date().toISOString(),
  };
  saveDb(db);
  const token = createSession(db.admin.username);
  res.status(201).json({
    token,
    username: db.admin.username,
    setupRequired: false,
  });
});

router.post('/auth/login', (req, res) => {
  const password = String(req.body?.password ?? '');
  const usernameInput = String(req.body?.username ?? 'admin').trim() || 'admin';

  if (!password) {
    res.status(400).json({ error: 'لطفاً رمز عبور را وارد کنید.' });
    return;
  }

  const envPassword = getEnvAdminPassword();
  if (envPassword.length > 0) {
    if (!verifyEnvPassword(password, envPassword)) {
      res.status(401).json({ error: 'رمز عبور نادرست است.' });
      return;
    }
    const token = createSession(usernameInput);
    res.json({ token, username: usernameInput });
    return;
  }

  const db = getDb();
  if (!db.admin) {
    res.status(409).json({
      error: 'هنوز رمز مدیر تنظیم نشده است. لطفاً ابتدا راه‌اندازی اولیه را انجام دهید.',
      setupRequired: true,
    });
    return;
  }

  const ok = verifyPasswordScrypt(password, db.admin.salt, db.admin.passwordHash);
  if (!ok) {
    res.status(401).json({ error: 'نام کاربری یا رمز عبور نادرست است.' });
    return;
  }

  const token = createSession(db.admin.username);
  res.json({ token, username: db.admin.username });
});

router.post('/auth/logout', (req, res) => {
  revokeToken(extractBearerToken(req));
  res.json({ ok: true });
});

// ==========================================
// Public Bootstrap / Catalog / Settings
// ==========================================
router.get('/bootstrap', (_req, res) => {
  const db = getDb();
  res.json({
    categories: [...db.categories].sort((a, b) => a.sortOrder - b.sortOrder),
    products: [...db.products].sort((a, b) => a.sortOrder - b.sortOrder),
    settings: db.settings,
  });
});

router.get('/categories', (_req, res) => {
  const db = getDb();
  res.json([...db.categories].sort((a, b) => a.sortOrder - b.sortOrder));
});

router.get('/products', (req, res) => {
  const db = getDb();
  const category = String(req.query.category ?? '').trim();
  const includeInactive = req.query.all === 'true';
  let list = [...db.products];
  if (!includeInactive) {
    list = list.filter((p) => p.isActive);
  }
  if (category && category !== 'all') {
    list = list.filter((p) => p.categoryId === category);
  }
  list.sort((a, b) => a.sortOrder - b.sortOrder);
  res.json(list);
});

router.get('/settings', (_req, res) => {
  const db = getDb();
  res.json(db.settings);
});

// ==========================================
// Admin Settings Update
// ==========================================
router.put('/settings', requireAdmin, (req, res) => {
  const db = getDb();
  const body = req.body as Partial<CafeSettings>;
  const safeLogo = body.logoUrl !== undefined ? sanitizeImageUrl(body.logoUrl) : db.settings.logoUrl;

  const updated: CafeSettings = {
    ...db.settings,
    cafeName: String(body.cafeName ?? db.settings.cafeName).trim().slice(0, 80) || 'دورهمی',
    tagline: String(body.tagline ?? db.settings.tagline).trim().slice(0, 140),
    logoUrl: safeLogo,
    phone: String(body.phone ?? db.settings.phone).trim().slice(0, 40),
    address: String(body.address ?? db.settings.address).trim().slice(0, 240),
    workingHours: String(body.workingHours ?? db.settings.workingHours).trim().slice(0, 100),
    instagramHandle: String(body.instagramHandle ?? db.settings.instagramHandle).trim().slice(0, 60),
    telegramHandle: String(body.telegramHandle ?? db.settings.telegramHandle).trim().slice(0, 60),
    whatsappPhone: String(body.whatsappPhone ?? db.settings.whatsappPhone).trim().slice(0, 40),
    aboutTitle: String(body.aboutTitle ?? db.settings.aboutTitle).trim().slice(0, 120),
    aboutBody: String(body.aboutBody ?? db.settings.aboutBody).trim().slice(0, 1000),
    taxEnabled: Boolean(body.taxEnabled ?? db.settings.taxEnabled),
    taxPercent: Math.min(50, Math.max(0, Number(body.taxPercent ?? db.settings.taxPercent) || 0)),
    serviceChargeEnabled: Boolean(body.serviceChargeEnabled ?? db.settings.serviceChargeEnabled),
    serviceChargeType:
      body.serviceChargeType === 'fixed' || body.serviceChargeType === 'percent'
        ? body.serviceChargeType
        : db.settings.serviceChargeType,
    serviceChargeValue: toPositiveInt(body.serviceChargeValue ?? db.settings.serviceChargeValue, 0),
    defaultDiscountEnabled: Boolean(
      body.defaultDiscountEnabled ?? db.settings.defaultDiscountEnabled
    ),
    defaultDiscountType:
      body.defaultDiscountType === 'fixed' || body.defaultDiscountType === 'percent'
        ? body.defaultDiscountType
        : db.settings.defaultDiscountType,
    defaultDiscountValue: toPositiveInt(
      body.defaultDiscountValue ?? db.settings.defaultDiscountValue,
      0
    ),
    invoiceFooterNote: String(body.invoiceFooterNote ?? db.settings.invoiceFooterNote)
      .trim()
      .slice(0, 240),
    priceNotice: String(body.priceNotice ?? db.settings.priceNotice).trim().slice(0, 200),
    tableCount: Math.min(100, Math.max(1, toPositiveInt(body.tableCount ?? db.settings.tableCount, 16))),
  };

  db.settings = updated;
  saveDb(db);
  res.json(updated);
});

// ==========================================
// Admin Product CRUD
// ==========================================
router.post('/products', requireAdmin, (req, res) => {
  const db = getDb();
  const body = req.body as Partial<Product>;
  const name = String(body.name ?? '').trim();
  const categoryId = String(body.categoryId ?? '').trim();
  const price = toPositiveInt(body.price, -1);

  if (!name) {
    res.status(400).json({ error: 'نام محصول الزامی است.' });
    return;
  }
  if (!db.categories.some((c) => c.id === categoryId)) {
    res.status(400).json({ error: 'دسته‌بندی انتخاب‌شده معتبر نیست.' });
    return;
  }
  if (price < 0) {
    res.status(400).json({ error: 'قیمت محصول باید عدد معتبر باشد.' });
    return;
  }

  const rawImage = String(body.imageUrl ?? '').trim();
  const imageUrl =
    db.categories.some((c) => c.id === rawImage) || rawImage === 'hero' || rawImage === 'about'
      ? rawImage
      : sanitizeImageUrl(rawImage) || categoryId;

  const newProduct: Product = {
    id: `prd-${crypto.randomUUID().slice(0, 8)}`,
    categoryId,
    name: name.slice(0, 80),
    description: String(body.description ?? '').trim().slice(0, 300),
    imageUrl,
    price,
    discountPercent: Math.min(100, toPositiveInt(body.discountPercent, 0)),
    isAvailable: body.isAvailable !== false,
    isActive: body.isActive !== false,
    isPopular: Boolean(body.isPopular),
    sizes: sanitizeSizes(body.sizes),
    addons: sanitizeAddons(body.addons),
    sortOrder: db.products.length + 1,
    updatedAt: new Date().toISOString(),
  };

  db.products.push(newProduct);
  saveDb(db);
  res.status(201).json(newProduct);
});

router.put('/products/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'محصول مورد نظر پیدا نشد.' });
    return;
  }

  const existing = db.products[idx];
  const body = req.body as Partial<Product>;
  const categoryId =
    body.categoryId && db.categories.some((c) => c.id === body.categoryId)
      ? body.categoryId
      : existing.categoryId;

  let imageUrl = existing.imageUrl;
  if (body.imageUrl !== undefined) {
    const raw = String(body.imageUrl).trim();
    if (!raw) {
      imageUrl = categoryId;
    } else if (
      db.categories.some((c) => c.id === raw) ||
      raw === 'hero' ||
      raw === 'about'
    ) {
      imageUrl = raw;
    } else {
      imageUrl = sanitizeImageUrl(raw) || categoryId;
    }
  }

  const updated: Product = {
    ...existing,
    categoryId,
    name: body.name !== undefined ? String(body.name).trim().slice(0, 80) || existing.name : existing.name,
    description:
      body.description !== undefined
        ? String(body.description).trim().slice(0, 300)
        : existing.description,
    imageUrl,
    price: body.price !== undefined ? toPositiveInt(body.price, existing.price) : existing.price,
    discountPercent:
      body.discountPercent !== undefined
        ? Math.min(100, toPositiveInt(body.discountPercent, 0))
        : existing.discountPercent,
    isAvailable: body.isAvailable !== undefined ? Boolean(body.isAvailable) : existing.isAvailable,
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
    isPopular: body.isPopular !== undefined ? Boolean(body.isPopular) : existing.isPopular,
    sizes: body.sizes !== undefined ? sanitizeSizes(body.sizes) : existing.sizes,
    addons: body.addons !== undefined ? sanitizeAddons(body.addons) : existing.addons,
    updatedAt: new Date().toISOString(),
  };

  db.products[idx] = updated;
  saveDb(db);
  res.json(updated);
});

router.delete('/products/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const exists = db.products.some((p) => p.id === req.params.id);
  if (!exists) {
    res.status(404).json({ error: 'محصول مورد نظر پیدا نشد.' });
    return;
  }
  db.products = db.products.filter((p) => p.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// ==========================================
// Orders & Invoices (Server-Authoritative Math!)
// ==========================================
interface OrderItemInput {
  productId: string;
  sizeId?: string | null;
  addonIds?: string[];
  quantity: number;
  note?: string;
}

function buildAuthoritativeOrderItems(
  rawItems: unknown,
  products: Product[],
  orderId: string
): { items?: OrderItem[]; error?: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: 'حداقل یک محصول باید در سفارش انتخاب شود.' };
  }

  const built: OrderItem[] = [];
  for (let i = 0; i < rawItems.length; i += 1) {
    const input = rawItems[i] as OrderItemInput;
    const product = products.find((p) => p.id === input?.productId);
    if (!product) {
      return { error: 'یکی از محصولات انتخاب‌شده در منو پیدا نشد.' };
    }
    const quantity = Math.max(1, Math.min(999, toPositiveInt(input.quantity, 1)));
    const size = input.sizeId
      ? product.sizes.find((s) => s.id === input.sizeId) ?? null
      : null;
    const addonIds = Array.isArray(input.addonIds) ? input.addonIds : [];
    const selectedAddons = product.addons
      .filter((a) => addonIds.includes(a.id))
      .map((a) => ({ id: a.id, label: a.label, price: a.price }));

    const calc = calculateOrderLine({
      baseUnitPrice: product.price,
      sizeDelta: size?.priceDelta ?? 0,
      itemDiscountPercent: product.discountPercent,
      addons: selectedAddons,
      quantity,
    });

    built.push({
      id: `${orderId}-item-${i + 1}`,
      productId: product.id,
      productName: product.name,
      categoryId: product.categoryId,
      sizeId: size?.id ?? null,
      sizeLabel: size?.label ?? null,
      baseUnitPrice: product.price,
      sizeDelta: size?.priceDelta ?? 0,
      itemDiscountPercent: product.discountPercent,
      itemDiscountAmount: calc.itemDiscountAmount,
      addons: selectedAddons,
      addonsUnitTotal: calc.addonsUnitTotal,
      unitPrice: calc.unitPrice,
      quantity: calc.quantity,
      rowTotal: calc.rowTotal,
      note: String(input.note ?? '').trim().slice(0, 200),
    });
  }

  return { items: built };
}

router.get('/orders', (req, res) => {
  const db = getDb();
  const statusFilter = String(req.query.status ?? '').trim();
  const search = String(req.query.q ?? '').trim().toLowerCase();
  let list = [...db.orders];

  if (statusFilter && statusFilter !== 'all') {
    list = list.filter((o) => o.status === statusFilter);
  }
  if (search) {
    list = list.filter(
      (o) =>
        o.invoiceNumber.toLowerCase().includes(search) ||
        o.customerName.toLowerCase().includes(search) ||
        o.tableNumber.toLowerCase().includes(search)
    );
  }
  list.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json(list);
});

router.get('/orders/:id', (req, res) => {
  const db = getDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'فاکتور مورد نظر پیدا نشد.' });
    return;
  }
  res.json(order);
});

router.post('/orders', (req, res) => {
  const db = getDb();
  const body = req.body as Record<string, unknown>;
  const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;

  const built = buildAuthoritativeOrderItems(body.items, db.products, orderId);
  if (built.error || !built.items) {
    res.status(400).json({ error: built.error ?? 'اقلام سفارش نامعتبر هستند.' });
    return;
  }

  const orderType: OrderType = body.orderType === 'takeaway' ? 'takeaway' : 'dine_in';
  const customerName = String(body.customerName ?? '').trim().slice(0, 80) || 'مهمان گرامی';
  const tableNumber =
    orderType === 'dine_in' ? String(body.tableNumber ?? '').trim().slice(0, 20) : '';
  const notes = String(body.notes ?? '').trim().slice(0, 400);

  const discountType: DiscountType =
    body.discountType === 'percent' || body.discountType === 'fixed'
      ? body.discountType
      : 'none';
  const discountValue = toPositiveInt(body.discountValue, 0);

  const totals = calculateInvoiceTotals({
    items: built.items,
    discountType,
    discountValue,
    settings: db.settings,
  });

  const now = new Date().toISOString();
  const invoiceNumber = nextInvoiceNumber(db);

  const order: Order = {
    id: orderId,
    invoiceNumber,
    customerName,
    orderType,
    tableNumber,
    status: 'registered',
    items: built.items,
    subtotal: totals.subtotal,
    discountType,
    discountValue,
    discountAmount: totals.discountAmount,
    taxEnabled: totals.taxEnabled,
    taxPercent: totals.taxPercent,
    taxAmount: totals.taxAmount,
    serviceChargeEnabled: totals.serviceChargeEnabled,
    serviceChargeType: totals.serviceChargeType,
    serviceChargeValue: totals.serviceChargeValue,
    serviceChargeAmount: totals.serviceChargeAmount,
    totalAmount: totals.totalAmount,
    notes,
    cafeSnapshot: {
      cafeName: db.settings.cafeName,
      phone: db.settings.phone,
      address: db.settings.address,
      workingHours: db.settings.workingHours,
      invoiceFooterNote: db.settings.invoiceFooterNote,
    },
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(order);
  saveDb(db);
  res.status(201).json(order);
});

router.put('/orders/:id', (req, res) => {
  const db = getDb();
  const idx = db.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'فاکتور مورد نظر پیدا نشد.' });
    return;
  }

  const existing = db.orders[idx];
  const body = req.body as Record<string, unknown>;

  if (existing.status === 'completed' || existing.status === 'cancelled') {
    res.status(400).json({
      error: `سفارش «${ORDER_STATUS_LABELS[existing.status]}» قابل ویرایش نیست.`,
    });
    return;
  }

  let items = existing.items;
  if (body.items !== undefined) {
    const built = buildAuthoritativeOrderItems(body.items, db.products, existing.id);
    if (built.error || !built.items) {
      res.status(400).json({ error: built.error ?? 'اقلام سفارش نامعتبر هستند.' });
      return;
    }
    items = built.items;
  }

  const orderType: OrderType =
    body.orderType === 'takeaway'
      ? 'takeaway'
      : body.orderType === 'dine_in'
      ? 'dine_in'
      : existing.orderType;

  const discountType: DiscountType =
    body.discountType === 'percent' || body.discountType === 'fixed' || body.discountType === 'none'
      ? body.discountType
      : existing.discountType;

  const discountValue =
    body.discountValue !== undefined
      ? toPositiveInt(body.discountValue, 0)
      : existing.discountValue;

  const totals = calculateInvoiceTotals({
    items,
    discountType,
    discountValue,
    settings: {
      taxEnabled: existing.taxEnabled,
      taxPercent: existing.taxPercent,
      serviceChargeEnabled: existing.serviceChargeEnabled,
      serviceChargeType: existing.serviceChargeType,
      serviceChargeValue: existing.serviceChargeValue,
    },
  });

  const updated: Order = {
    ...existing,
    customerName:
      body.customerName !== undefined
        ? String(body.customerName).trim().slice(0, 80) || 'مهمان گرامی'
        : existing.customerName,
    orderType,
    tableNumber:
      orderType === 'dine_in'
        ? body.tableNumber !== undefined
          ? String(body.tableNumber).trim().slice(0, 20)
          : existing.tableNumber
        : '',
    notes: body.notes !== undefined ? String(body.notes).trim().slice(0, 400) : existing.notes,
    items,
    subtotal: totals.subtotal,
    discountType,
    discountValue,
    discountAmount: totals.discountAmount,
    taxAmount: totals.taxAmount,
    serviceChargeAmount: totals.serviceChargeAmount,
    totalAmount: totals.totalAmount,
    updatedAt: new Date().toISOString(),
  };

  db.orders[idx] = updated;
  saveDb(db);
  res.json(updated);
});

router.patch('/orders/:id/status', requireAdmin, (req, res) => {
  const db = getDb();
  const idx = db.orders.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'فاکتور مورد نظر پیدا نشد.' });
    return;
  }
  const nextStatus = String(req.body?.status ?? '') as OrderStatus;
  if (!VALID_STATUSES.includes(nextStatus)) {
    res.status(400).json({ error: 'وضعیت انتخاب‌شده معتبر نیست.' });
    return;
  }
  db.orders[idx] = {
    ...db.orders[idx],
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };
  saveDb(db);
  res.json(db.orders[idx]);
});

router.delete('/orders/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const exists = db.orders.some((o) => o.id === req.params.id);
  if (!exists) {
    res.status(404).json({ error: 'فاکتور مورد نظر پیدا نشد.' });
    return;
  }
  db.orders = db.orders.filter((o) => o.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// ==========================================
// Admin Sales Reports
// ==========================================
router.get('/reports/sales', requireAdmin, (req, res) => {
  const db = getDb();
  const range = String(req.query.range ?? 'week');
  const fromParam = String(req.query.from ?? '').trim();
  const toParam = String(req.query.to ?? '').trim();

  const now = new Date();
  let startDate = new Date(now);
  let endDate = new Date(now);
  endDate.setHours(23, 59, 59, 999);
  let rangeLabel = '۷ روز گذشته';

  if (range === 'today') {
    startDate.setHours(0, 0, 0, 0);
    rangeLabel = 'امروز';
  } else if (range === 'week') {
    startDate.setDate(now.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
    rangeLabel = '۷ روز گذشته';
  } else if (range === 'month') {
    startDate.setDate(now.getDate() - 29);
    startDate.setHours(0, 0, 0, 0);
    rangeLabel = '۳۰ روز گذشته';
  } else if (range === 'custom' && fromParam && toParam) {
    const parsedFrom = new Date(`${fromParam}T00:00:00`);
    const parsedTo = new Date(`${toParam}T23:59:59.999`);
    if (!Number.isNaN(parsedFrom.getTime()) && !Number.isNaN(parsedTo.getTime())) {
      startDate = parsedFrom;
      endDate = parsedTo;
      rangeLabel = 'بازه انتخابی';
    }
  } else if (range === 'all') {
    startDate = new Date(0);
    rangeLabel = 'کل دوره';
  }

  const startMs = startDate.getTime();
  const endMs = endDate.getTime();

  const filtered = db.orders.filter((o) => {
    const ms = new Date(o.createdAt).getTime();
    return ms >= startMs && ms <= endMs;
  });

  const activeOrders = filtered.filter((o) => o.status !== 'cancelled');
  const completedOrders = filtered.filter((o) => o.status === 'completed').length;
  const cancelledOrders = filtered.filter((o) => o.status === 'cancelled').length;

  const totalRevenue = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
  const totalDiscounts = activeOrders.reduce((s, o) => s + o.discountAmount, 0);
  const totalTax = activeOrders.reduce((s, o) => s + o.taxAmount, 0);
  const totalServiceCharge = activeOrders.reduce((s, o) => s + o.serviceChargeAmount, 0);
  const averageOrderValue =
    activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;

  const productMap = new Map<
    string,
    { productId: string; productName: string; categoryId: string; quantity: number; revenue: number }
  >();
  const categoryMap = new Map<
    string,
    { categoryId: string; categoryName: string; quantity: number; revenue: number }
  >();
  const dailyMap = new Map<string, { dateKey: string; label: string; orders: number; revenue: number }>();

  for (const order of activeOrders) {
    const dateKey = order.createdAt.slice(0, 10);
    const prevDay = dailyMap.get(dateKey) ?? {
      dateKey,
      label: formatShortJalaliDay(dateKey),
      orders: 0,
      revenue: 0,
    };
    prevDay.orders += 1;
    prevDay.revenue += order.totalAmount;
    dailyMap.set(dateKey, prevDay);

    for (const item of order.items) {
      const prevProd = productMap.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        categoryId: item.categoryId,
        quantity: 0,
        revenue: 0,
      };
      prevProd.quantity += item.quantity;
      prevProd.revenue += item.rowTotal;
      productMap.set(item.productId, prevProd);

      const catName =
        db.categories.find((c) => c.id === item.categoryId)?.name ?? 'سایر';
      const prevCat = categoryMap.get(item.categoryId) ?? {
        categoryId: item.categoryId,
        categoryName: catName,
        quantity: 0,
        revenue: 0,
      };
      prevCat.quantity += item.quantity;
      prevCat.revenue += item.rowTotal;
      categoryMap.set(item.categoryId, prevCat);
    }
  }

  const summary: SalesSummary = {
    rangeLabel,
    totalOrders: filtered.length,
    completedOrders,
    cancelledOrders,
    totalRevenue,
    totalDiscounts,
    totalTax,
    totalServiceCharge,
    averageOrderValue,
    topProducts: Array.from(productMap.values())
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 8),
    categoryBreakdown: Array.from(categoryMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    ),
    dailySeries: Array.from(dailyMap.values()).sort((a, b) =>
      a.dateKey.localeCompare(b.dateKey)
    ),
  };

  res.json(summary);
});

export default router;
