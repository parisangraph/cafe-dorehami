import { useMemo, useState } from 'react';
import {
  FileText,
  History,
  Minus,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  type CafeSettings,
  type CartDraftItem,
  type Category,
  type DiscountType,
  type Order,
  type OrderType,
  type Product,
} from '../types';
import { CafeImage } from '../components/CafeImage';
import { OrganicPattern } from '../components/OrganicPattern';
import {
  formatJalaliDateTime,
  formatToman,
  normalizeSearchText,
  toPersianDigits,
} from '../utils/format';
import { calculateInvoiceTotals, calculateOrderLine } from '../utils/pricing';
import { api } from '../services/api';
import type { ImageKey } from '../data/images';

interface PosPageProps {
  settings: CafeSettings;
  categories: Category[];
  products: Product[];
  orders: Order[];
  cart: CartDraftItem[];
  onQuickAdd: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onUpdateQty: (draftId: string, delta: number) => void;
  onUpdateNote: (draftId: string, note: string) => void;
  onRemoveItem: (draftId: string) => void;
  onClearCart: () => void;
  onLoadOrderIntoCart: (order: Order) => void;
  onOrderSaved: (order: Order) => void;
  onViewInvoice: (order: Order) => void;
  editingOrderId: string | null;
  onCancelEdit: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function PosPage({
  settings,
  categories,
  products,
  orders,
  cart,
  onQuickAdd,
  onSelectProduct,
  onUpdateQty,
  onUpdateNote,
  onRemoveItem,
  onClearCart,
  onLoadOrderIntoCart,
  onOrderSaved,
  onViewInvoice,
  editingOrderId,
  onCancelEdit,
  onNotify,
}: PosPageProps) {
  const [subTab, setSubTab] = useState<'builder' | 'history'>('builder');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [tableNumber, setTableNumber] = useState('۱');
  const [discountType, setDiscountType] = useState<DiscountType>(
    settings.defaultDiscountEnabled ? settings.defaultDiscountType : 'none'
  );
  const [discountValue, setDiscountValue] = useState<string>(
    settings.defaultDiscountEnabled && settings.defaultDiscountValue > 0
      ? String(settings.defaultDiscountValue)
      : ''
  );
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search);
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return normalizeSearchText(p.name).includes(q);
    });
  }, [products, selectedCategory, search]);

  const filteredOrders = useMemo(() => {
    const q = normalizeSearchText(historySearch);
    if (!q) return orders;
    return orders.filter(
      (o) =>
        normalizeSearchText(o.invoiceNumber).includes(q) ||
        normalizeSearchText(o.customerName).includes(q) ||
        normalizeSearchText(o.tableNumber).includes(q)
    );
  }, [orders, historySearch]);

  const lineCalculations = useMemo(
    () =>
      cart.map((item) => ({
        item,
        calc: calculateOrderLine({
          baseUnitPrice: item.baseUnitPrice,
          sizeDelta: item.sizeDelta,
          itemDiscountPercent: item.itemDiscountPercent,
          addons: item.addons,
          quantity: item.quantity,
        }),
      })),
    [cart]
  );

  const numericDiscount = Math.max(0, Math.round(Number(discountValue) || 0));

  const totals = useMemo(
    () =>
      calculateInvoiceTotals({
        items: lineCalculations.map((l) => ({ rowTotal: l.calc.rowTotal })),
        discountType,
        discountValue: numericDiscount,
        settings,
      }),
    [lineCalculations, discountType, numericDiscount, settings]
  );

  const handleEditOrder = (order: Order) => {
    setCustomerName(order.customerName);
    setOrderType(order.orderType);
    setTableNumber(order.tableNumber || '۱');
    setDiscountType(order.discountType);
    setDiscountValue(order.discountValue > 0 ? String(order.discountValue) : '');
    setOrderNotes(order.notes);
    onLoadOrderIntoCart(order);
    setSubTab('builder');
  };

  const resetForm = () => {
    setCustomerName('');
    setOrderType('dine_in');
    setTableNumber('۱');
    setDiscountType(
      settings.defaultDiscountEnabled ? settings.defaultDiscountType : 'none'
    );
    setDiscountValue(
      settings.defaultDiscountEnabled && settings.defaultDiscountValue > 0
        ? String(settings.defaultDiscountValue)
        : ''
    );
    setOrderNotes('');
    onCancelEdit();
    onClearCart();
  };

  const handleSubmitOrder = async () => {
    if (cart.length === 0) {
      onNotify('لطفاً ابتدا حداقل یک محصول به فاکتور اضافه کنید.', 'error');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      onNotify('لطفاً شماره میز را مشخص کنید.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim() || 'مهمان گرامی',
        orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber.trim() : '',
        discountType,
        discountValue: discountType === 'none' ? 0 : numericDiscount,
        notes: orderNotes.trim(),
        items: cart.map((item) => ({
          productId: item.productId,
          sizeId: item.sizeId,
          addonIds: item.addons.map((a) => a.id),
          quantity: item.quantity,
          note: item.note,
        })),
      };

      const saved = editingOrderId
        ? await api.updateOrder(editingOrderId, payload)
        : await api.createOrder(payload);

      onOrderSaved(saved);
      onNotify(
        editingOrderId
          ? `فاکتور ${toPersianDigits(saved.invoiceNumber)} با موفقیت ویرایش شد.`
          : `فاکتور ${toPersianDigits(saved.invoiceNumber)} با موفقیت ثبت شد.`,
        'success'
      );
      resetForm();
      onViewInvoice(saved);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'ثبت سفارش انجام نشد. دوباره تلاش کنید.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const tableOptions = Array.from({ length: settings.tableCount || 16 }, (_, idx) =>
    toPersianDigits(idx + 1)
  );

  return (
    <main className="relative isolate max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <OrganicPattern
        variant="drift"
        flipX
        className="absolute -inset-x-12 -top-6 h-[320px] w-[calc(100%+6rem)] -z-10 opacity-60 hidden sm:block"
      />

      {/* Page Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[var(--text-heading)]">
            سفارش‌گیری و صدور فاکتور
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            انتخاب سریع محصولات، محاسبه دقیق و صدور فاکتور رسمی A4 یا حرارتی
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[var(--bg-surface)] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('builder')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'builder'
                ? 'bg-[var(--bg-card)] text-[var(--text-heading)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <FileText className="w-4 h-4" />
            {editingOrderId ? 'ویرایش فاکتور' : 'فاکتور جدید'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'history'
                ? 'bg-[var(--bg-card)] text-[var(--text-heading)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <History className="w-4 h-4" />
            فاکتورهای قبلی ({toPersianDigits(orders.length)})
          </button>
        </div>
      </div>

      {subTab === 'history' ? (
        <section
          className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl overflow-hidden theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-base font-bold text-[var(--text-heading)]">تاریخچه سفارش‌ها و فاکتورها</h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[var(--text-subtle)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="جستجوی شماره فاکتور یا مشتری..."
                className="w-full pr-10 pl-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-brown)]"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--text-muted)]">
              فاکتوری با این مشخصات پیدا نشد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-muted)]">
                  <tr>
                    <th className="py-3 px-4 font-medium">شماره فاکتور</th>
                    <th className="py-3 px-4 font-medium">مشتری</th>
                    <th className="py-3 px-4 font-medium">نوع / میز</th>
                    <th className="py-3 px-4 font-medium">تاریخ ثبت</th>
                    <th className="py-3 px-4 font-medium">وضعیت</th>
                    <th className="py-3 px-4 font-medium">مبلغ نهایی</th>
                    <th className="py-3 px-4 font-medium text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredOrders.map((ord) => {
                    const editable = ord.status !== 'completed' && ord.status !== 'cancelled';
                    return (
                      <tr key={ord.id} className="hover:bg-[var(--bg-secondary)]/60 transition-colors">
                        <td className="py-3.5 px-4 font-semibold tabular-nums-fa" dir="ltr">
                          {toPersianDigits(ord.invoiceNumber)}
                        </td>
                        <td className="py-3.5 px-4">{ord.customerName}</td>
                        <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)]">
                          {ORDER_TYPE_LABELS[ord.orderType]}
                          {ord.orderType === 'dine_in' && ord.tableNumber
                            ? ` · میز ${toPersianDigits(ord.tableNumber)}`
                            : ''}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)] tabular-nums-fa">
                          {formatJalaliDateTime(ord.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-[var(--accent-link)]">
                          {ORDER_STATUS_LABELS[ord.status]}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[var(--price-text)] tabular-nums-fa whitespace-nowrap">
                          {formatToman(ord.totalAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-left whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onViewInvoice(ord)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] text-[var(--text-heading)] text-xs font-medium hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              فاکتور
                            </button>
                            {editable && (
                              <button
                                type="button"
                                onClick={() => handleEditOrder(ord)}
                                className="px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] text-[var(--text-secondary)] text-xs font-medium hover:bg-[var(--bg-surface)] cursor-pointer"
                              >
                                ویرایش
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Right Side (RTL start): Product Selector */}
          <section className="lg:col-span-7 xl:col-span-8 space-y-5">
            <div
              className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-4 space-y-4 theme-surface"
              style={{ boxShadow: 'var(--card-shadow)' }}
            >
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-subtle)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="جستجوی سریع نام محصول (مثلاً لاته، پنکیک، چیزکیک...)"
                  className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-brown)]"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
                      : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  همه ({toPersianDigits(products.filter((p) => p.isActive).length)})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {filteredProducts.map((product) => {
                const discounted =
                  product.discountPercent > 0
                    ? Math.round((product.price * (100 - product.discountPercent)) / 100)
                    : product.price;
                return (
                  <article
                    key={product.id}
                    className={`bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl overflow-hidden flex flex-col theme-surface ${
                      !product.isAvailable ? 'opacity-55' : ''
                    }`}
                    style={{ boxShadow: 'var(--card-shadow)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-surface)] cursor-pointer"
                    >
                      <CafeImage
                        src={product.imageUrl}
                        fallbackKey={product.categoryId as ImageKey}
                        alt={product.name}
                        className="w-full h-full hover:scale-[1.03] transition-transform duration-200"
                      />
                    </button>
                    <div className="p-3.5 flex-1 flex flex-col">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-right cursor-pointer"
                      >
                        <h3 className="text-sm font-semibold text-[var(--text-heading)] line-clamp-1">
                          {product.name}
                        </h3>
                      </button>
                      <p className="text-xs font-bold text-[var(--price-text)] mt-1 tabular-nums-fa">
                        {formatToman(discounted)}
                      </p>
                      <div className="mt-auto pt-3 flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!product.isAvailable}
                          onClick={() => onQuickAdd(product)}
                          className="flex-1 py-2 rounded-lg text-xs font-semibold bg-[var(--brand-olive)] text-[var(--text-on-olive)] hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 cursor-pointer"
                        >
                          {product.isAvailable ? 'افزودن' : 'ناموجود'}
                        </button>
                        {(product.sizes.length > 0 || product.addons.length > 0) && (
                          <button
                            type="button"
                            disabled={!product.isAvailable}
                            onClick={() => onSelectProduct(product)}
                            className="px-2.5 py-2 rounded-lg text-xs bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                          >
                            سایز
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Left Side (RTL end): Active Invoice Builder */}
          <aside
            className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl overflow-hidden flex flex-col max-h-[calc(100vh-7rem)] theme-surface"
            style={{ boxShadow: 'var(--card-shadow-hover)' }}
          >
            <div className="px-5 py-4 bg-[var(--bg-bar-dark)] text-[#FCFAF6] dark:text-[#E9E0D2] border-b border-transparent dark:border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">
                  {editingOrderId ? 'ویرایش فاکتور جاری' : 'فاکتور سفارش'}
                </h2>
                <p className="text-xs text-[#EAE3D5]/80 tabular-nums-fa">
                  {toPersianDigits(cart.reduce((s, i) => s + i.quantity, 0))} قلم انتخاب‌شده
                </p>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-[#EAE3D5] hover:text-[#D4A06E] inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  پاک‌سازی
                </button>
              )}
            </div>

            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              <div className="space-y-3">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="نام مشتری (پیش‌فرض: مهمان گرامی)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-brown)]"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderType('dine_in')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                      orderType === 'dine_in'
                        ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    سرو داخل کافه
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType('takeaway')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                      orderType === 'takeaway'
                        ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    بیرون‌بر
                  </button>
                </div>

                {orderType === 'dine_in' && (
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="pos-table-select"
                      className="text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap"
                    >
                      شماره میز
                    </label>
                    <select
                      id="pos-table-select"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] tabular-nums-fa focus:outline-none"
                    >
                      {tableOptions.map((tbl) => (
                        <option key={tbl} value={tbl}>
                          میز {tbl}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4">
                {lineCalculations.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] text-center py-6 leading-6">
                    هنوز محصولی انتخاب نشده است. روی دکمه «افزودن» در کنار محصولات کلیک کنید.
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {lineCalculations.map(({ item, calc }) => (
                      <li key={item.draftId} className="py-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--text-heading)] truncate">
                              {item.productName}
                            </p>
                            {(item.sizeLabel || item.addons.length > 0) && (
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {[item.sizeLabel, item.addons.map((a) => a.label).join('، ')]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.draftId)}
                            aria-label="حذف"
                            className="text-[var(--text-subtle)] hover:text-[var(--status-err-text)] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.draftId, -1)}
                              aria-label="کاهش"
                              className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--bg-surface)] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold tabular-nums-fa">
                              {toPersianDigits(item.quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.draftId, 1)}
                              aria-label="افزایش"
                              className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--bg-surface)] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="text-xs font-bold text-[var(--price-text)] tabular-nums-fa">
                            {formatToman(calc.rowTotal)}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) => onUpdateNote(item.draftId, e.target.value)}
                          placeholder="توضیحات این ردیف (اختیاری)..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-input)] text-[11px] text-[var(--text-secondary)] placeholder:text-[var(--text-subtle)] focus:outline-none"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2.5">
                <span className="block text-xs font-semibold text-[var(--text-heading)]">تخفیف فاکتور</span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType('none');
                      setDiscountValue('');
                    }}
                    className={`py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                      discountType === 'none'
                        ? 'bg-[var(--brand-brown)] text-[var(--text-on-olive)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    بدون تخفیف
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('percent')}
                    className={`py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                      discountType === 'percent'
                        ? 'bg-[var(--brand-brown)] text-[var(--text-on-olive)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    درصدی (٪)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType('fixed')}
                    className={`py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                      discountType === 'fixed'
                        ? 'bg-[var(--brand-brown)] text-[var(--text-on-olive)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    مبلغ ثابت
                  </button>
                </div>
                {discountType !== 'none' && (
                  <input
                    type="number"
                    min={0}
                    max={discountType === 'percent' ? 100 : undefined}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={
                      discountType === 'percent' ? 'درصد تخفیف (مثلاً ۱۰)' : 'مبلغ تخفیف به تومان'
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] tabular-nums-fa focus:outline-none"
                  />
                )}
              </div>

              <textarea
                rows={2}
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="یادداشت کلی سفارش (اختیاری)..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] resize-none focus:outline-none"
              />
            </div>

            <div className="p-5 bg-[var(--bg-secondary)] border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">جمع کل محصولات</span>
                <span className="font-medium tabular-nums-fa">{formatToman(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-[var(--accent-link)]">
                  <span>تخفیف</span>
                  <span className="tabular-nums-fa">− {formatToman(totals.discountAmount)}</span>
                </div>
              )}
              {totals.taxEnabled && totals.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">
                    مالیات ({toPersianDigits(totals.taxPercent)}٪)
                  </span>
                  <span className="tabular-nums-fa">+ {formatToman(totals.taxAmount)}</span>
                </div>
              )}
              {totals.serviceChargeEnabled && totals.serviceChargeAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">هزینه خدمات</span>
                  <span className="tabular-nums-fa">+ {formatToman(totals.serviceChargeAmount)}</span>
                </div>
              )}

              <div className="pt-2.5 mt-2 border-t border-[var(--border-strong)] flex justify-between items-center text-base font-bold text-[var(--text-heading)]">
                <span>مبلغ نهایی</span>
                <span className="tabular-nums-fa text-[var(--price-text)]">
                  {formatToman(totals.totalAmount)}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting || cart.length === 0}
                onClick={handleSubmitOrder}
                className="w-full mt-2 py-3.5 px-4 rounded-xl bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-sm font-semibold hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {submitting
                  ? 'در حال ثبت...'
                  : editingOrderId
                  ? 'ذخیره تغییرات و مشاهده فاکتور'
                  : 'ثبت سفارش و صدور فاکتور'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
