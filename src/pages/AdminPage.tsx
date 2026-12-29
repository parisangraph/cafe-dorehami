import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Edit2,
  LogOut,
  Package,
  Plus,
  Printer,
  Receipt,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  type AuthStatus,
  type CafeSettings,
  type Category,
  type Order,
  type OrderStatus,
  type Product,
  type SalesSummary,
} from '../types';
import { api } from '../services/api';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { ProductFormModal } from '../components/admin/ProductFormModal';
import { OrganicPattern } from '../components/OrganicPattern';
import {
  formatJalaliDateTime,
  formatToman,
  normalizeSearchText,
  toPersianDigits,
} from '../utils/format';

interface AdminPageProps {
  categories: Category[];
  products: Product[];
  orders: Order[];
  settings: CafeSettings;
  onProductsChanged: (products: Product[]) => void;
  onOrdersChanged: (orders: Order[]) => void;
  onSettingsChanged: (settings: CafeSettings) => void;
  onViewInvoice: (order: Order) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type AdminTab = 'products' | 'orders' | 'reports' | 'settings';

export function AdminPage({
  categories,
  products,
  orders,
  settings,
  onProductsChanged,
  onOrdersChanged,
  onSettingsChanged,
  onViewInvoice,
  onNotify,
}: AdminPageProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [tab, setTab] = useState<AdminTab>('products');

  const [prodSearch, setProdSearch] = useState('');
  const [prodCategory, setProdCategory] = useState('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [inlinePrices, setInlinePrices] = useState<Record<string, string>>({});

  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');

  const [reportRange, setReportRange] = useState<'today' | 'week' | 'month' | 'all' | 'custom'>('week');
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const [settingsDraft, setSettingsDraft] = useState<CafeSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  useEffect(() => {
    api
      .authMe()
      .then((status) => setAuthStatus(status))
      .catch(() =>
        setAuthStatus({ authenticated: false, setupRequired: false, envManaged: false })
      );
  }, []);

  useEffect(() => {
    if (!authStatus?.authenticated) return;
    api
      .getOrders()
      .then(onOrdersChanged)
      .catch(() => onNotify('دریافت سفارش‌ها ناموفق بود.', 'error'));
  }, [authStatus?.authenticated]);

  const loadSales = async (range: string, from?: string, to?: string) => {
    setLoadingReport(true);
    try {
      const data = await api.getSalesSummary({ range, from, to });
      setSummary(data);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'دریافت گزارش فروش ناموفق بود.',
        'error'
      );
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    if (authStatus?.authenticated && tab === 'reports') {
      void loadSales(reportRange, reportFrom, reportTo);
    }
  }, [authStatus?.authenticated, tab, reportRange]);

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(prodSearch);
    return products.filter((p) => {
      if (prodCategory !== 'all' && p.categoryId !== prodCategory) return false;
      if (!q) return true;
      return normalizeSearchText(p.name).includes(q);
    });
  }, [products, prodCategory, prodSearch]);

  const filteredOrders = useMemo(() => {
    const q = normalizeSearchText(orderSearch);
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        normalizeSearchText(o.invoiceNumber).includes(q) ||
        normalizeSearchText(o.customerName).includes(q)
      );
    });
  }, [orders, orderFilter, orderSearch]);

  const handleLogout = async () => {
    await api.authLogout();
    const fresh = await api.authMe();
    setAuthStatus(fresh);
    onNotify('از پنل مدیریت خارج شدید.', 'success');
  };

  const handleQuickPriceSave = async (product: Product) => {
    const raw = inlinePrices[product.id];
    if (raw === undefined) return;
    const nextPrice = Math.max(0, Math.round(Number(raw) || 0));
    try {
      const updated = await api.updateProduct(product.id, { price: nextPrice });
      onProductsChanged(products.map((p) => (p.id === updated.id ? updated : p)));
      setInlinePrices((prev) => {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      });
      onNotify(`قیمت «${updated.name}» به‌روزرسانی شد.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'به‌روزرسانی قیمت ناموفق بود.', 'error');
    }
  };

  const handleToggleProductField = async (
    product: Product,
    field: 'isAvailable' | 'isActive'
  ) => {
    try {
      const updated = await api.updateProduct(product.id, { [field]: !product[field] });
      onProductsChanged(products.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تغییر وضعیت انجام نشد.', 'error');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      await api.deleteProduct(product.id);
      onProductsChanged(products.filter((p) => p.id !== product.id));
      onNotify(`محصول «${product.name}» حذف شد.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'حذف محصول ناموفق بود.', 'error');
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      const updated = await api.updateOrderStatus(orderId, status);
      onOrdersChanged(orders.map((o) => (o.id === updated.id ? updated : o)));
      onNotify(`وضعیت سفارش به «${ORDER_STATUS_LABELS[status]}» تغییر کرد.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'تغییر وضعیت سفارش ناموفق بود.', 'error');
    }
  };

  const handleDeleteOrder = async (order: Order) => {
    try {
      await api.deleteOrder(order.id);
      onOrdersChanged(orders.filter((o) => o.id !== order.id));
      onNotify(`فاکتور ${toPersianDigits(order.invoiceNumber)} حذف شد.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'حذف سفارش ناموفق بود.', 'error');
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const saved = await api.updateSettings(settingsDraft);
      onSettingsChanged(saved);
      onNotify('تنظیمات کافه با موفقیت ذخیره شد.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'ذخیره تنظیمات ناموفق بود.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authStatus) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-[var(--text-muted)]">
        در حال بررسی دسترسی مدیر...
      </main>
    );
  }

  if (!authStatus.authenticated) {
    return (
      <AdminAuthGate
        authStatus={authStatus}
        onAuthenticated={(username) =>
          setAuthStatus({
            authenticated: true,
            setupRequired: false,
            envManaged: authStatus.envManaged,
            username,
          })
        }
      />
    );
  }

  const maxDailyRevenue = Math.max(
    1,
    ...(summary?.dailySeries.map((d) => d.revenue) ?? [1])
  );
  const maxTopQty = Math.max(1, ...(summary?.topProducts.map((p) => p.quantity) ?? [1]));

  return (
    <main className="relative isolate max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <OrganicPattern
        variant="drift"
        flipY
        className="absolute -inset-x-12 -top-6 h-[300px] w-[calc(100%+6rem)] -z-10 opacity-50 hidden sm:block"
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[var(--text-heading)]">
            پنل مدیریت کافه {settings.cafeName}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            مدیریت منو و قیمت‌ها، وضعیت سفارش‌ها، گزارش فروش و تنظیمات کافه
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--bg-surface)] text-[var(--text-heading)] text-xs font-medium hover:bg-[var(--bg-surface-hover)] cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          خروج از حساب ({authStatus.username ?? 'مدیر'})
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6 border-b border-[var(--border-subtle)]">
        {[
          { id: 'products' as const, label: 'محصولات و قیمت‌ها', icon: Package },
          { id: 'orders' as const, label: 'مدیریت سفارش‌ها', icon: Receipt },
          { id: 'reports' as const, label: 'گزارش فروش', icon: BarChart3 },
          { id: 'settings' as const, label: 'تنظیمات کافه', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRODUCTS */}
      {tab === 'products' && (
        <section
          className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl overflow-hidden theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-[var(--text-subtle)] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="جستجوی محصول..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none"
                />
              </div>
              <select
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none"
              >
                <option value="all">همه دسته‌ها</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowNewProduct(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-xs font-semibold hover:bg-[var(--brand-olive-hover)] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              افزودن محصول جدید
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="py-3 px-4 font-medium">نام محصول</th>
                  <th className="py-3 px-4 font-medium">دسته‌بندی</th>
                  <th className="py-3 px-4 font-medium">قیمت سریع (تومان)</th>
                  <th className="py-3 px-4 font-medium">موجودی</th>
                  <th className="py-3 px-4 font-medium">نمایش در منو</th>
                  <th className="py-3 px-4 font-medium text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredProducts.map((p) => {
                  const catName = categories.find((c) => c.id === p.categoryId)?.name ?? '';
                  const draftPrice = inlinePrices[p.id] ?? String(p.price);
                  const dirty =
                    inlinePrices[p.id] !== undefined && Number(inlinePrices[p.id]) !== p.price;
                  return (
                    <tr key={p.id} className="hover:bg-[var(--bg-secondary)]/55 transition-colors">
                      <td className="py-3 px-4 font-semibold text-[var(--text-heading)]">
                        {p.name}
                        {p.discountPercent > 0 && (
                          <span className="mr-2 text-[11px] font-normal text-[var(--accent-link)]">
                            ({toPersianDigits(p.discountPercent)}٪ تخفیف)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">{catName}</td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            value={draftPrice}
                            onChange={(e) =>
                              setInlinePrices((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            className="w-28 px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs text-[var(--price-text)] tabular-nums-fa focus:outline-none"
                          />
                          {dirty && (
                            <button
                              type="button"
                              onClick={() => handleQuickPriceSave(p)}
                              aria-label="ذخیره قیمت"
                              className="p-1.5 rounded-lg bg-[var(--brand-olive)] text-[var(--text-on-olive)] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleProductField(p, 'isAvailable')}
                          className="text-xs font-medium px-2.5 py-1 rounded-lg cursor-pointer"
                          style={{
                            backgroundColor: p.isAvailable
                              ? 'var(--status-ok-bg)'
                              : 'var(--status-err-bg)',
                            color: p.isAvailable
                              ? 'var(--status-ok-text)'
                              : 'var(--status-err-text)',
                          }}
                        >
                          {p.isAvailable ? 'موجود' : 'ناموجود'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleProductField(p, 'isActive')}
                          className={`text-xs font-medium px-2.5 py-1 rounded-lg cursor-pointer ${
                            p.isActive
                              ? 'bg-[var(--bg-surface)] text-[var(--text-heading)]'
                              : 'bg-[var(--bg-secondary)] text-[var(--text-subtle)]'
                          }`}
                        >
                          {p.isActive ? 'فعال' : 'غیرفعال'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                            aria-label="ویرایش محصول"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="p-2 rounded-lg text-[var(--text-subtle)] hover:text-[var(--status-err-text)] hover:bg-[var(--status-err-bg)] cursor-pointer"
                            aria-label="حذف محصول"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: ORDERS */}
      {tab === 'orders' && (
        <section
          className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl overflow-hidden theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(['all', 'registered', 'preparing', 'ready', 'completed', 'cancelled'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                      orderFilter === st
                        ? 'bg-[var(--brand-brown)] text-[var(--text-on-olive)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {st === 'all' ? 'همه سفارش‌ها' : ORDER_STATUS_LABELS[st]}
                  </button>
                )
              )}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-[var(--text-subtle)] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="شماره فاکتور یا مشتری..."
                className="w-full pr-9 pl-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="py-3 px-4 font-medium">شماره فاکتور</th>
                  <th className="py-3 px-4 font-medium">مشتری / میز</th>
                  <th className="py-3 px-4 font-medium">زمان ثبت</th>
                  <th className="py-3 px-4 font-medium">مبلغ نهایی</th>
                  <th className="py-3 px-4 font-medium">وضعیت سفارش</th>
                  <th className="py-3 px-4 font-medium text-left">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[var(--bg-secondary)]/55 transition-colors">
                    <td className="py-3.5 px-4 font-semibold tabular-nums-fa" dir="ltr">
                      {toPersianDigits(ord.invoiceNumber)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[var(--text-heading)]">{ord.customerName}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {ORDER_TYPE_LABELS[ord.orderType]}
                        {ord.orderType === 'dine_in' && ord.tableNumber
                          ? ` · میز ${toPersianDigits(ord.tableNumber)}`
                          : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)] tabular-nums-fa">
                      {formatJalaliDateTime(ord.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[var(--price-text)] tabular-nums-fa whitespace-nowrap">
                      {formatToman(ord.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={ord.status}
                        onChange={(e) =>
                          handleOrderStatusChange(ord.id, e.target.value as OrderStatus)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-heading)] focus:outline-none"
                      >
                        {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-left whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onViewInvoice(ord)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] text-xs text-[var(--text-heading)] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          فاکتور
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(ord)}
                          className="p-1.5 rounded-lg text-[var(--text-subtle)] hover:text-[var(--status-err-text)] cursor-pointer"
                          aria-label="حذف سفارش"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: SALES REPORTS */}
      {tab === 'reports' && (
        <section className="space-y-6">
          <div
            className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 theme-surface"
            style={{ boxShadow: 'var(--card-shadow)' }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'today' as const, label: 'امروز' },
                { id: 'week' as const, label: 'هفتگی (۷ روز)' },
                { id: 'month' as const, label: 'ماهانه (۳۰ روز)' },
                { id: 'all' as const, label: 'کل دوره' },
                { id: 'custom' as const, label: 'بازه دلخواه' },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setReportRange(r.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    reportRange === r.id
                      ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {reportRange === 'custom' && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="date"
                  value={reportFrom}
                  onChange={(e) => setReportFrom(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
                <span>تا</span>
                <input
                  type="date"
                  value={reportTo}
                  onChange={(e) => setReportTo(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => void loadSales('custom', reportFrom, reportTo)}
                  className="px-3.5 py-1.5 rounded-lg bg-[var(--brand-brown)] text-[var(--text-on-olive)] cursor-pointer"
                >
                  اعمال
                </button>
              </div>
            )}
          </div>

          {loadingReport || !summary ? (
            <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-12 text-center text-sm text-[var(--text-muted)]">
              در حال محاسبه گزارش فروش...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-5 theme-surface"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <span className="text-xs text-[var(--text-muted)]">مجموع درآمد ({summary.rangeLabel})</span>
                  <p className="text-xl sm:text-2xl font-bold text-[var(--price-text)] mt-2 tabular-nums-fa">
                    {formatToman(summary.totalRevenue)}
                  </p>
                </div>
                <div
                  className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-5 theme-surface"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <span className="text-xs text-[var(--text-muted)]">تعداد سفارش‌ها</span>
                  <p className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] mt-2 tabular-nums-fa">
                    {toPersianDigits(summary.totalOrders)} سفارش
                  </p>
                </div>
                <div
                  className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-5 theme-surface"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <span className="text-xs text-[var(--text-muted)]">مجموع تخفیف‌ها</span>
                  <p className="text-xl sm:text-2xl font-bold text-[var(--brand-brown)] mt-2 tabular-nums-fa">
                    {formatToman(summary.totalDiscounts)}
                  </p>
                </div>
                <div
                  className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-5 theme-surface"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <span className="text-xs text-[var(--text-muted)]">میانگین هر فاکتور</span>
                  <p className="text-xl sm:text-2xl font-bold text-[var(--text-heading)] mt-2 tabular-nums-fa">
                    {formatToman(summary.averageOrderValue)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div
                  className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-6 theme-surface"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <h3 className="text-base font-bold text-[var(--text-heading)] mb-6">
                    روند فروش روزانه
                  </h3>
                  {summary.dailySeries.length === 0 ? (
                    <p className="text-sm text-[var(--text-muted)] py-8 text-center">
                      سفارشی در این بازه زمانی ثبت نشده است.
                    </p>
                  ) : (
                    <div className="flex items-end gap-3 h-52 pt-4">
                      {summary.dailySeries.map((day) => {
                        const heightPct = Math.max(
                          8,
                          Math.round((day.revenue / maxDailyRevenue) * 100)
                        );
                        return (
                          <div
                            key={day.dateKey}
                            className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                            title={`${day.label}: ${formatToman(day.revenue)}`}
                          >
                            <span className="text-[10px] text-[var(--text-muted)] tabular-nums-fa whitespace-nowrap">
                              {toPersianDigits(Math.round(day.revenue / 1000))} هزار
                            </span>
                            <div
                              style={{
                                height: `${heightPct}%`,
                                backgroundColor: 'var(--chart-bar-primary)',
                              }}
                              className="w-full max-w-[44px] rounded-t-xl transition-all"
                            />
                            <span className="text-[11px] text-[var(--text-secondary)] tabular-nums-fa whitespace-nowrap">
                              {day.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div
                  className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-6 theme-surface"
                  style={{ boxShadow: 'var(--card-shadow)' }}
                >
                  <h3 className="text-base font-bold text-[var(--text-heading)] mb-6">
                    پرفروش‌ترین محصولات
                  </h3>
                  {summary.topProducts.length === 0 ? (
                    <p className="text-sm text-[var(--text-muted)] py-8 text-center">
                      داده‌ای برای نمایش وجود ندارد.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {summary.topProducts.map((item) => {
                        const pct = Math.round((item.quantity / maxTopQty) * 100);
                        return (
                          <div key={item.productId} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[var(--text-heading)]">
                                {item.productName}
                              </span>
                              <span className="text-[var(--text-secondary)] tabular-nums-fa">
                                {toPersianDigits(item.quantity)} عدد · {formatToman(item.revenue)}
                              </span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                              <div
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: 'var(--chart-bar-secondary)',
                                }}
                                className="h-full rounded-full transition-all"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 4: CAFE SETTINGS */}
      {tab === 'settings' && (
        <section
          className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-8 max-w-4xl theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <div>
            <h2 className="text-lg font-bold text-[var(--text-heading)] mb-4">اطلاعات پایه کافه</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">نام کافه</label>
                <input
                  type="text"
                  value={settingsDraft.cafeName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, cafeName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">شماره تماس</label>
                <input
                  type="text"
                  dir="ltr"
                  value={settingsDraft.phone}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-left tabular-nums-fa"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">شعار برند</label>
                <input
                  type="text"
                  value={settingsDraft.tagline}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">آدرس کافه</label>
                <input
                  type="text"
                  value={settingsDraft.address}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">ساعات کاری</label>
                <input
                  type="text"
                  value={settingsDraft.workingHours}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, workingHours: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">تعداد میزها</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={settingsDraft.tableCount}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      tableCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums-fa"
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[var(--border-subtle)]">
            <h2 className="text-lg font-bold text-[var(--text-heading)] mb-2">تنظیمات مالیات، هزینه خدمات و تخفیف</h2>
            <p className="text-xs text-[var(--text-muted)] mb-4">
              مالیات و هزینه خدمات به‌صورت پیش‌فرض غیرفعال هستند و در صورت فعال‌سازی در فاکتورهای جدید اعمال می‌شوند.
            </p>
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-[var(--bg-secondary)]">
                <label className="inline-flex items-center gap-2 font-medium cursor-pointer min-w-[160px] text-[var(--text-heading)]">
                  <input
                    type="checkbox"
                    checked={settingsDraft.taxEnabled}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, taxEnabled: e.target.checked })
                    }
                    className="accent-[#334536] dark:accent-[#C28558]"
                  />
                  فعال‌سازی مالیات
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--text-secondary)]">درصد مالیات:</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={settingsDraft.taxPercent}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        taxPercent: Number(e.target.value) || 0,
                      })
                    }
                    className="w-24 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums-fa"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-[var(--bg-secondary)]">
                <label className="inline-flex items-center gap-2 font-medium cursor-pointer min-w-[160px] text-[var(--text-heading)]">
                  <input
                    type="checkbox"
                    checked={settingsDraft.serviceChargeEnabled}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        serviceChargeEnabled: e.target.checked,
                      })
                    }
                    className="accent-[#334536] dark:accent-[#C28558]"
                  />
                  فعال‌سازی هزینه خدمات
                </label>
                <select
                  value={settingsDraft.serviceChargeType}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      serviceChargeType: e.target.value as 'percent' | 'fixed',
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs"
                >
                  <option value="percent">درصدی (٪)</option>
                  <option value="fixed">مبلغ ثابت (تومان)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.serviceChargeValue}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      serviceChargeValue: Number(e.target.value) || 0,
                    })
                  }
                  className="w-28 px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums-fa"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  متن پاورقی فاکتور چاپی
                </label>
                <input
                  type="text"
                  value={settingsDraft.invoiceFooterNote}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, invoiceFooterNote: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              disabled={savingSettings}
              onClick={handleSaveSettings}
              className="px-6 py-3 rounded-xl bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-sm font-semibold hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 cursor-pointer"
            >
              {savingSettings ? 'در حال ذخیره...' : 'ذخیره تنظیمات کافه'}
            </button>
          </div>
        </section>
      )}

      {(showNewProduct || editingProduct) && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          onClose={() => {
            setShowNewProduct(false);
            setEditingProduct(null);
          }}
          onSaved={(saved) => {
            const exists = products.some((p) => p.id === saved.id);
            onProductsChanged(
              exists
                ? products.map((p) => (p.id === saved.id ? saved : p))
                : [...products, saved]
            );
          }}
          onNotify={onNotify}
        />
      )}
    </main>
  );
}
