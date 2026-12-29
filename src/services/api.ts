import type {
  AuthStatus,
  CafeSettings,
  Category,
  DiscountType,
  Order,
  OrderStatus,
  OrderType,
  Product,
  SalesSummary,
} from '../types';

// توکن نشست مدیر فقط در حافظه JS نگهداری می‌شود (امن در برابر سرقت از localStorage)
let adminToken: string | null = null;

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      'خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.';
    const error = new Error(message) as Error & { status?: number; setupRequired?: boolean };
    error.status = res.status;
    error.setupRequired = Boolean(data?.setupRequired);
    throw error;
  }

  return data as T;
}

export const api = {
  async bootstrap(): Promise<{
    categories: Category[];
    products: Product[];
    settings: CafeSettings;
  }> {
    return request('/bootstrap');
  },

  async authMe(): Promise<AuthStatus> {
    return request('/auth/me');
  },

  async authSetup(username: string, password: string): Promise<{ token: string; username: string }> {
    const res = await request<{ token: string; username: string }>('/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setAdminToken(res.token);
    return res;
  },

  async authLogin(username: string, password: string): Promise<{ token: string; username: string }> {
    const res = await request<{ token: string; username: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setAdminToken(res.token);
    return res;
  },

  async authLogout(): Promise<void> {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      setAdminToken(null);
    }
  },

  async getProducts(all = false): Promise<Product[]> {
    return request(`/products${all ? '?all=true' : ''}`);
  },

  async createProduct(payload: Partial<Product>): Promise<Product> {
    return request('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateProduct(id: string, payload: Partial<Product>): Promise<Product> {
    return request(`/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteProduct(id: string): Promise<void> {
    await request(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async getOrders(params?: { status?: string; q?: string }): Promise<Order[]> {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/orders${suffix}`);
  },

  async createOrder(payload: {
    customerName: string;
    orderType: OrderType;
    tableNumber: string;
    discountType: DiscountType;
    discountValue: number;
    notes: string;
    items: Array<{
      productId: string;
      sizeId: string | null;
      addonIds: string[];
      quantity: number;
      note: string;
    }>;
  }): Promise<Order> {
    return request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateOrder(
    id: string,
    payload: {
      customerName?: string;
      orderType?: OrderType;
      tableNumber?: string;
      discountType?: DiscountType;
      discountValue?: number;
      notes?: string;
      items?: Array<{
        productId: string;
        sizeId: string | null;
        addonIds: string[];
        quantity: number;
        note: string;
      }>;
    }
  ): Promise<Order> {
    return request(`/orders/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    return request(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async deleteOrder(id: string): Promise<void> {
    await request(`/orders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async updateSettings(payload: Partial<CafeSettings>): Promise<CafeSettings> {
    return request('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async getSalesSummary(params: {
    range: string;
    from?: string;
    to?: string;
  }): Promise<SalesSummary> {
    const qs = new URLSearchParams({ range: params.range });
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    return request(`/reports/sales?${qs.toString()}`);
  },
};
