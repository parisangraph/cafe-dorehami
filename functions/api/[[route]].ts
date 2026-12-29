/**
 * Cloudflare Pages Functions API Router for کافه دورهمی
 * Runs directly on Cloudflare Workers + D1 Database (zero Node.js runtime dependency).
 * Note: Excluded from Vite tsconfig via separate runtime types.
 */

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<unknown[]>;
}

interface Env {
  DB: D1Database;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
}

interface CfContext {
  request: Request;
  env: Env;
  params: { route?: string[] };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(Math.floor(hex.length / 2));
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hashPbkdf2(password: string, saltHex?: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes.buffer as ArrayBuffer, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return { hash: toHex(bits), salt: toHex(saltBytes) };
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function bearerToken(req: Request): string | null {
  const h = req.headers.get('Authorization');
  if (!h || !h.startsWith('Bearer ')) return null;
  const t = h.slice(7).trim();
  return t || null;
}

async function checkSession(env: Env, req: Request): Promise<{ valid: boolean; username?: string }> {
  const token = bearerToken(req);
  if (!token) return { valid: false };
  const row = await env.DB.prepare(
    'SELECT username, expires_at FROM sessions WHERE token = ? LIMIT 1'
  )
    .bind(token)
    .first<{ username: string; expires_at: string }>();
  if (!row) return { valid: false };
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
    return { valid: false };
  }
  return { valid: true, username: row.username };
}

async function createSession(env: Env, username: string): Promise<string> {
  const token = randomToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  await env.DB.prepare(
    'INSERT INTO sessions (token, username, created_at, expires_at) VALUES (?, ?, ?, ?)'
  )
    .bind(token, username, now.toISOString(), expiresAt.toISOString())
    .run();
  return token;
}

function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function mapProduct(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    name: String(row.name),
    description: String(row.description ?? ''),
    imageUrl: String(row.image_url ?? ''),
    price: Number(row.price ?? 0),
    discountPercent: Number(row.discount_percent ?? 0),
    isAvailable: Boolean(row.is_available),
    isActive: Boolean(row.is_active),
    isPopular: Boolean(row.is_popular),
    sizes: JSON.parse(String(row.sizes_json ?? '[]')),
    addons: JSON.parse(String(row.addons_json ?? '[]')),
    sortOrder: Number(row.sort_order ?? 0),
    updatedAt: String(row.updated_at ?? ''),
  };
}

function mapCategory(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ''),
    imageUrl: String(row.image_url ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

async function getSettingsRow(env: Env): Promise<{ settings: Record<string, unknown>; invoiceSeq: number }> {
  const row = await env.DB.prepare('SELECT data_json, invoice_seq FROM settings WHERE id = 1').first<{
    data_json: string;
    invoice_seq: number;
  }>();
  if (!row) {
    return { settings: { cafeName: 'دورهمی', taxEnabled: false, taxPercent: 9, serviceChargeEnabled: false, serviceChargeType: 'percent', serviceChargeValue: 0 }, invoiceSeq: 1001 };
  }
  return { settings: JSON.parse(row.data_json), invoiceSeq: Number(row.invoice_seq ?? 1001) };
}

async function hydrateOrders(env: Env, orderRows: Array<Record<string, unknown>>) {
  const result = [];
  for (const r of orderRows) {
    const itemsRes = await env.DB.prepare(
      'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC'
    )
      .bind(r.id)
      .all<Record<string, unknown>>();
    const items = itemsRes.results.map((it) => ({
      id: String(it.id),
      productId: String(it.product_id),
      productName: String(it.product_name),
      categoryId: String(it.category_id),
      sizeId: it.size_id ? String(it.size_id) : null,
      sizeLabel: it.size_label ? String(it.size_label) : null,
      baseUnitPrice: Number(it.base_unit_price ?? 0),
      sizeDelta: Number(it.size_delta ?? 0),
      itemDiscountPercent: Number(it.item_discount_percent ?? 0),
      itemDiscountAmount: Number(it.item_discount_amount ?? 0),
      addons: JSON.parse(String(it.addons_json ?? '[]')),
      addonsUnitTotal: Number(it.addons_unit_total ?? 0),
      unitPrice: Number(it.unit_price ?? 0),
      quantity: Number(it.quantity ?? 1),
      rowTotal: Number(it.row_total ?? 0),
      note: String(it.note ?? ''),
    }));

    result.push({
      id: String(r.id),
      invoiceNumber: String(r.invoice_number),
      customerName: String(r.customer_name),
      orderType: String(r.order_type),
      tableNumber: String(r.table_number ?? ''),
      status: String(r.status),
      items,
      subtotal: Number(r.subtotal ?? 0),
      discountType: String(r.discount_type),
      discountValue: Number(r.discount_value ?? 0),
      discountAmount: Number(r.discount_amount ?? 0),
      taxEnabled: Boolean(r.tax_enabled),
      taxPercent: Number(r.tax_percent ?? 0),
      taxAmount: Number(r.tax_amount ?? 0),
      serviceChargeEnabled: Boolean(r.service_charge_enabled),
      serviceChargeType: String(r.service_charge_type),
      serviceChargeValue: Number(r.service_charge_value ?? 0),
      serviceChargeAmount: Number(r.service_charge_amount ?? 0),
      totalAmount: Number(r.total_amount ?? 0),
      notes: String(r.notes ?? ''),
      cafeSnapshot: JSON.parse(String(r.cafe_snapshot_json ?? '{}')),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    });
  }
  return result;
}

export async function onRequest(context: CfContext): Promise<Response> {
  const { request, env, params } = context;
  const method = request.method.toUpperCase();
  const route = (params.route ?? []).join('/');

  try {
    if (route === 'health' && method === 'GET') {
      return json({ ok: true, service: 'dorehami-cafe-cloudflare-d1' });
    }

    // ---- Auth ----
    if (route === 'auth/me' && method === 'GET') {
      const check = await checkSession(env, request);
      const envPw = (env.ADMIN_PASSWORD ?? '').trim();
      const adminRow = await env.DB.prepare('SELECT username FROM admin_config WHERE id = 1').first();
      return json({
        authenticated: check.valid,
        setupRequired: !envPw && !adminRow,
        envManaged: envPw.length > 0,
        username: check.valid ? check.username : undefined,
      });
    }

    if (route === 'auth/setup' && method === 'POST') {
      if ((env.ADMIN_PASSWORD ?? '').trim()) {
        return json({ error: 'رمز مدیر از طریق متغیر محیطی تنظیم شده است.' }, 403);
      }
      const existing = await env.DB.prepare('SELECT id FROM admin_config WHERE id = 1').first();
      if (existing) {
        return json({ error: 'حساب مدیر قبلاً راه‌اندازی شده است.' }, 403);
      }
      const body = (await request.json()) as { username?: string; password?: string };
      const password = String(body.password ?? '');
      if (password.length < 6) {
        return json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.' }, 400);
      }
      const username = String(body.username ?? 'admin').trim() || 'admin';
      const { hash, salt } = await hashPbkdf2(password);
      await env.DB.prepare(
        'INSERT INTO admin_config (id, username, password_hash, salt, created_at) VALUES (1, ?, ?, ?, ?)'
      )
        .bind(username, hash, salt, new Date().toISOString())
        .run();
      const token = await createSession(env, username);
      return json({ token, username, setupRequired: false }, 201);
    }

    if (route === 'auth/login' && method === 'POST') {
      const body = (await request.json()) as { username?: string; password?: string };
      const password = String(body.password ?? '');
      const username = String(body.username ?? 'admin').trim() || 'admin';
      const envPw = (env.ADMIN_PASSWORD ?? '').trim();
      if (envPw) {
        if (!safeEqual(password, envPw)) {
          return json({ error: 'رمز عبور نادرست است.' }, 401);
        }
        const token = await createSession(env, username);
        return json({ token, username });
      }
      const adminRow = await env.DB.prepare(
        'SELECT username, password_hash, salt FROM admin_config WHERE id = 1'
      ).first<{ username: string; password_hash: string; salt: string }>();
      if (!adminRow) {
        return json({ error: 'لطفاً ابتدا رمز عبور مدیر را تنظیم کنید.', setupRequired: true }, 409);
      }
      const { hash } = await hashPbkdf2(password, adminRow.salt);
      if (!safeEqual(hash, adminRow.password_hash)) {
        return json({ error: 'رمز عبور نادرست است.' }, 401);
      }
      const token = await createSession(env, adminRow.username);
      return json({ token, username: adminRow.username });
    }

    if (route === 'auth/logout' && method === 'POST') {
      const token = bearerToken(request);
      if (token) {
        await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
      }
      return json({ ok: true });
    }

    // ---- Bootstrap ----
    if (route === 'bootstrap' && method === 'GET') {
      const [cats, prods, st] = await Promise.all([
        env.DB.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all(),
        env.DB.prepare('SELECT * FROM products ORDER BY sort_order ASC').all(),
        getSettingsRow(env),
      ]);
      return json({
        categories: cats.results.map(mapCategory),
        products: prods.results.map(mapProduct),
        settings: st.settings,
      });
    }

    // ---- Settings ----
    if (route === 'settings' && method === 'GET') {
      const st = await getSettingsRow(env);
      return json(st.settings);
    }

    if (route === 'settings' && method === 'PUT') {
      const check = await checkSession(env, request);
      if (!check.valid) return json({ error: 'دسترسی غیرمجاز' }, 401);
      const body = (await request.json()) as Record<string, unknown>;
      const st = await getSettingsRow(env);
      const merged = {
        ...st.settings,
        ...body,
        logoUrl: sanitizeImageUrl(String(body.logoUrl ?? st.settings.logoUrl ?? '')),
      };
      await env.DB.prepare('UPDATE settings SET data_json = ?, updated_at = ? WHERE id = 1')
        .bind(JSON.stringify(merged), new Date().toISOString())
        .run();
      return json(merged);
    }

    // ---- Products ----
    if (route === 'products' && method === 'GET') {
      const prods = await env.DB.prepare('SELECT * FROM products ORDER BY sort_order ASC').all();
      return json(prods.results.map(mapProduct));
    }

    if (route === 'products' && method === 'POST') {
      const check = await checkSession(env, request);
      if (!check.valid) return json({ error: 'دسترسی غیرمجاز' }, 401);
      const body = (await request.json()) as Record<string, unknown>;
      const id = `prd-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO products (id, category_id, name, description, image_url, price, discount_percent, is_available, is_active, is_popular, sizes_json, addons_json, sort_order, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          String(body.categoryId ?? 'hot_coffee'),
          String(body.name ?? '').trim(),
          String(body.description ?? '').trim(),
          String(body.imageUrl ?? body.categoryId ?? 'hot_coffee'),
          Math.max(0, Math.round(Number(body.price ?? 0))),
          Math.min(100, Math.max(0, Math.round(Number(body.discountPercent ?? 0)))),
          body.isAvailable === false ? 0 : 1,
          body.isActive === false ? 0 : 1,
          body.isPopular ? 1 : 0,
          JSON.stringify(body.sizes ?? []),
          JSON.stringify(body.addons ?? []),
          99,
          now
        )
        .run();
      const row = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
      return json(row ? mapProduct(row) : { id }, 201);
    }

    if (route.startsWith('products/') && method === 'PUT') {
      const check = await checkSession(env, request);
      if (!check.valid) return json({ error: 'دسترسی غیرمجاز' }, 401);
      const id = route.slice('products/'.length);
      const existing = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
      if (!existing) return json({ error: 'محصول پیدا نشد.' }, 404);
      const cur = mapProduct(existing);
      const body = (await request.json()) as Record<string, unknown>;
      const now = new Date().toISOString();
      await env.DB.prepare(
        `UPDATE products SET category_id=?, name=?, description=?, image_url=?, price=?, discount_percent=?, is_available=?, is_active=?, is_popular=?, sizes_json=?, addons_json=?, updated_at=? WHERE id=?`
      )
        .bind(
          String(body.categoryId ?? cur.categoryId),
          String(body.name ?? cur.name).trim(),
          String(body.description ?? cur.description).trim(),
          String(body.imageUrl ?? cur.imageUrl),
          Math.max(0, Math.round(Number(body.price ?? cur.price))),
          Math.min(100, Math.max(0, Math.round(Number(body.discountPercent ?? cur.discountPercent)))),
          (body.isAvailable ?? cur.isAvailable) ? 1 : 0,
          (body.isActive ?? cur.isActive) ? 1 : 0,
          (body.isPopular ?? cur.isPopular) ? 1 : 0,
          JSON.stringify(body.sizes ?? cur.sizes),
          JSON.stringify(body.addons ?? cur.addons),
          now,
          id
        )
        .run();
      const updated = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
      return json(updated ? mapProduct(updated) : cur);
    }

    if (route.startsWith('products/') && method === 'DELETE') {
      const check = await checkSession(env, request);
      if (!check.valid) return json({ error: 'دسترسی غیرمجاز' }, 401);
      const id = route.slice('products/'.length);
      await env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    // ---- Orders ----
    if (route === 'orders' && method === 'GET') {
      const res = await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
      return json(await hydrateOrders(env, res.results));
    }

    if (route === 'orders' && method === 'POST') {
      const body = (await request.json()) as {
        items?: Array<{ productId: string; sizeId?: string | null; addonIds?: string[]; quantity: number; note?: string }>;
        customerName?: string;
        orderType?: 'dine_in' | 'takeaway';
        tableNumber?: string;
        discountType?: 'none' | 'percent' | 'fixed';
        discountValue?: number;
        notes?: string;
      };
      if (!Array.isArray(body.items) || body.items.length === 0) {
        return json({ error: 'حداقل یک محصول باید انتخاب شود.' }, 400);
      }

      const st = await getSettingsRow(env);
      const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
      const now = new Date().toISOString();
      const invoiceNumber = `DR-1405-${String(st.invoiceSeq).padStart(4, '0')}`;

      const itemStmts: D1PreparedStatement[] = [];
      let subtotal = 0;

      for (let i = 0; i < body.items.length; i += 1) {
        const input = body.items[i];
        const prodRow = await env.DB.prepare('SELECT * FROM products WHERE id = ?')
          .bind(input.productId)
          .first();
        if (!prodRow) return json({ error: 'محصول انتخاب‌شده معتبر نیست.' }, 400);
        const prod = mapProduct(prodRow);
        const size = (prod.sizes as Array<{ id: string; label: string; priceDelta: number }>).find(
          (s) => s.id === input.sizeId
        );
        const addonIds = Array.isArray(input.addonIds) ? input.addonIds : [];
        const selectedAddons = (prod.addons as Array<{ id: string; label: string; price: number }>).filter((a) =>
          addonIds.includes(a.id)
        );
        const addonsUnitTotal = selectedAddons.reduce((s, a) => s + Math.round(a.price), 0);
        const baseUnitPrice = Math.round(prod.price);
        const sizeDelta = Math.round(size?.priceDelta ?? 0);
        const itemDiscountAmount = Math.round(((baseUnitPrice + sizeDelta) * prod.discountPercent) / 100);
        const unitPrice = Math.max(0, baseUnitPrice + sizeDelta - itemDiscountAmount + addonsUnitTotal);
        const quantity = Math.max(1, Math.round(Number(input.quantity) || 1));
        const rowTotal = unitPrice * quantity;
        subtotal += rowTotal;

        itemStmts.push(
          env.DB.prepare(
            `INSERT INTO order_items (id, order_id, product_id, product_name, category_id, size_id, size_label, base_unit_price, size_delta, item_discount_percent, item_discount_amount, addons_json, addons_unit_total, unit_price, quantity, row_total, note)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            `${orderId}-item-${i + 1}`,
            orderId,
            prod.id,
            prod.name,
            prod.categoryId,
            size?.id ?? null,
            size?.label ?? null,
            baseUnitPrice,
            sizeDelta,
            prod.discountPercent,
            itemDiscountAmount,
            JSON.stringify(selectedAddons),
            addonsUnitTotal,
            unitPrice,
            quantity,
            rowTotal,
            String(input.note ?? '').trim().slice(0, 200)
          )
        );
      }

      const discountType = body.discountType === 'percent' || body.discountType === 'fixed' ? body.discountType : 'none';
      const discountValue = Math.max(0, Math.round(Number(body.discountValue ?? 0)));
      const discountAmount =
        discountType === 'percent'
          ? Math.round((subtotal * Math.min(100, discountValue)) / 100)
          : discountType === 'fixed'
          ? Math.min(subtotal, discountValue)
          : 0;
      const afterDiscount = Math.max(0, subtotal - discountAmount);
      const taxEnabled = Boolean(st.settings.taxEnabled);
      const taxPercent = Number(st.settings.taxPercent ?? 0);
      const taxAmount = taxEnabled ? Math.round((afterDiscount * taxPercent) / 100) : 0;
      const serviceChargeEnabled = Boolean(st.settings.serviceChargeEnabled);
      const serviceChargeType = st.settings.serviceChargeType === 'fixed' ? 'fixed' : 'percent';
      const serviceChargeValue = Math.max(0, Math.round(Number(st.settings.serviceChargeValue ?? 0)));
      const serviceChargeAmount = serviceChargeEnabled
        ? serviceChargeType === 'percent'
          ? Math.round((afterDiscount * Math.min(50, serviceChargeValue)) / 100)
          : serviceChargeValue
        : 0;
      const totalAmount = afterDiscount + taxAmount + serviceChargeAmount;

      const orderType = body.orderType === 'takeaway' ? 'takeaway' : 'dine_in';
      const snapshot = JSON.stringify({
        cafeName: st.settings.cafeName,
        phone: st.settings.phone,
        address: st.settings.address,
        workingHours: st.settings.workingHours,
        invoiceFooterNote: st.settings.invoiceFooterNote,
      });

      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO orders (id, invoice_number, customer_name, order_type, table_number, status, subtotal, discount_type, discount_value, discount_amount, tax_enabled, tax_percent, tax_amount, service_charge_enabled, service_charge_type, service_charge_value, service_charge_amount, total_amount, notes, cafe_snapshot_json, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'registered', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          orderId,
          invoiceNumber,
          String(body.customerName ?? '').trim().slice(0, 80) || 'مهمان گرامی',
          orderType,
          orderType === 'dine_in' ? String(body.tableNumber ?? '').trim().slice(0, 20) : '',
          subtotal,
          discountType,
          discountValue,
          discountAmount,
          taxEnabled ? 1 : 0,
          taxPercent,
          taxAmount,
          serviceChargeEnabled ? 1 : 0,
          serviceChargeType,
          serviceChargeValue,
          serviceChargeAmount,
          totalAmount,
          String(body.notes ?? '').trim().slice(0, 400),
          snapshot,
          now,
          now
        ),
        ...itemStmts,
        env.DB.prepare('UPDATE settings SET invoice_seq = ? WHERE id = 1').bind(st.invoiceSeq + 1),
      ]);

      const created = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
      const [hydrated] = await hydrateOrders(env, created ? [created] : []);
      return json(hydrated, 201);
    }

    if (route.endsWith('/status') && route.startsWith('orders/') && method === 'PATCH') {
      const check = await checkSession(env, request);
      if (!check.valid) return json({ error: 'دسترسی غیرمجاز' }, 401);
      const id = route.slice('orders/'.length, -'/status'.length);
      const body = (await request.json()) as { status?: string };
      await env.DB.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
        .bind(String(body.status ?? 'registered'), new Date().toISOString(), id)
        .run();
      const row = await env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first();
      const [hydrated] = await hydrateOrders(env, row ? [row] : []);
      return json(hydrated);
    }

    if (route.startsWith('orders/') && method === 'DELETE') {
      const check = await checkSession(env, request);
      if (!check.valid) return json({ error: 'دسترسی غیرمجاز' }, 401);
      const id = route.slice('orders/'.length);
      await env.DB.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    if (route === 'reports/sales' && method === 'GET') {
      const check = await checkSession(env, request);
      if (!check.valid) return json({ error: 'دسترسی غیرمجاز' }, 401);
      const allOrders = await hydrateOrders(
        env,
        (await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC').all()).results
      );
      const active = allOrders.filter((o) => o.status !== 'cancelled');
      const totalRevenue = active.reduce((s, o) => s + o.totalAmount, 0);
      return json({
        rangeLabel: 'گزارش فروش D1',
        totalOrders: allOrders.length,
        completedOrders: allOrders.filter((o) => o.status === 'completed').length,
        cancelledOrders: allOrders.filter((o) => o.status === 'cancelled').length,
        totalRevenue,
        totalDiscounts: active.reduce((s, o) => s + o.discountAmount, 0),
        totalTax: active.reduce((s, o) => s + o.taxAmount, 0),
        totalServiceCharge: active.reduce((s, o) => s + o.serviceChargeAmount, 0),
        averageOrderValue: active.length ? Math.round(totalRevenue / active.length) : 0,
        topProducts: [],
        categoryBreakdown: [],
        dailySeries: [],
      });
    }

    return json({ error: 'مسیر API پیدا نشد.' }, 404);
  } catch (err) {
    return json(
      { error: 'خطای داخلی سرور', detail: err instanceof Error ? err.message : 'unknown' },
      500
    );
  }
}
