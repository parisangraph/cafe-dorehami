import { useCallback, useEffect, useState } from 'react';
import type {
  ActiveView,
  CafeSettings,
  CartDraftItem,
  Category,
  Order,
  Product,
} from './types';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_PRODUCTS } from './data/seed';
import { api } from './services/api';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { InvoiceModal } from './components/InvoiceModal';
import { OrganicPattern } from './components/OrganicPattern';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { PosPage } from './pages/PosPage';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error';
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [menuCategory, setMenuCategory] = useState('all');

  const [categories, setCategories] = useState<Category[]>(SEED_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [settings, setSettings] = useState<CafeSettings>(DEFAULT_SETTINGS);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Active draft cart/invoice items
  const [cart, setCart] = useState<CartDraftItem[]>([]);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Active modals
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<Order | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  // Load persisted data from server API (Express in preview, Cloudflare D1 in production)
  useEffect(() => {
    let active = true;
    Promise.all([api.bootstrap(), api.getOrders()])
      .then(([boot, orderList]) => {
        if (!active) return;
        setCategories(boot.categories);
        setProducts(boot.products);
        setSettings(boot.settings);
        setOrders(orderList);
      })
      .catch(() => {
        if (!active) return;
        notify('اتصال اولیه به سرور برقرار نشد؛ لطفاً صفحه را تازه کنید.', 'error');
      })
      .finally(() => {
        if (active) setLoadingInitial(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const handleNavigate = (view: ActiveView, categoryId?: string) => {
    setActiveView(view);
    if (categoryId) {
      setMenuCategory(categoryId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addDraftToCart = (draft: CartDraftItem) => {
    setCart((prev) => {
      const addonsKey = draft.addons
        .map((a) => a.id)
        .sort()
        .join(',');
      const matchIdx = prev.findIndex((item) => {
        const prevAddons = item.addons
          .map((a) => a.id)
          .sort()
          .join(',');
        return (
          item.productId === draft.productId &&
          item.sizeId === draft.sizeId &&
          prevAddons === addonsKey &&
          item.note === draft.note
        );
      });

      if (matchIdx !== -1) {
        return prev.map((item, i) =>
          i === matchIdx ? { ...item, quantity: item.quantity + draft.quantity } : item
        );
      }
      return [...prev, draft];
    });
    notify(`«${draft.productName}» به سفارش اضافه شد.`, 'success');
  };

  const handleQuickAdd = (product: Product) => {
    if (!product.isAvailable) return;
    const defaultSize = product.sizes[0] ?? null;
    addDraftToCart({
      draftId: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      productName: product.name,
      categoryId: product.categoryId,
      imageUrl: product.imageUrl,
      baseUnitPrice: product.price,
      sizeId: defaultSize?.id ?? null,
      sizeLabel: defaultSize?.label ?? null,
      sizeDelta: defaultSize?.priceDelta ?? 0,
      itemDiscountPercent: product.discountPercent,
      addons: [],
      quantity: 1,
      note: '',
    });
  };

  const handleUpdateQty = (draftId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.draftId === draftId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleUpdateNote = (draftId: string, note: string) => {
    setCart((prev) =>
      prev.map((item) => (item.draftId === draftId ? { ...item, note } : item))
    );
  };

  const handleRemoveItem = (draftId: string) => {
    setCart((prev) => prev.filter((item) => item.draftId !== draftId));
  };

  const handleLoadOrderIntoCart = (order: Order) => {
    setEditingOrderId(order.id);
    setCart(
      order.items.map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        return {
          draftId: `edit-${item.id}`,
          productId: item.productId,
          productName: item.productName,
          categoryId: item.categoryId,
          imageUrl: prod?.imageUrl ?? item.categoryId,
          baseUnitPrice: item.baseUnitPrice,
          sizeId: item.sizeId,
          sizeLabel: item.sizeLabel,
          sizeDelta: item.sizeDelta,
          itemDiscountPercent: item.itemDiscountPercent,
          addons: item.addons,
          quantity: item.quantity,
          note: item.note,
        };
      })
    );
  };

  const handleOrderSaved = (saved: Order) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === saved.id);
      return exists
        ? prev.map((o) => (o.id === saved.id ? saved : o))
        : [saved, ...prev];
    });
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div dir="rtl" className="relative isolate min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-clip theme-surface">
      {/* لایه سراسری بسیار ظریف خطوط ارگانیک (فقط روی بوم پس‌زمینه، پشت تمام کارت‌ها و مخفی در چاپ) */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 -z-20 overflow-hidden"
      >
        <OrganicPattern
          variant="ambient"
          className="w-full h-full opacity-80 sm:opacity-100"
        />
      </div>

      <Header
        settings={settings}
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <div className="flex-1 no-print">
        {loadingInitial ? (
          <div className="max-w-7xl mx-auto px-4 py-24 text-center text-sm text-[var(--text-muted)]">
            در حال بارگذاری منوی کافه دورهمی...
          </div>
        ) : activeView === 'home' ? (
          <HomePage
            settings={settings}
            categories={categories}
            products={products}
            onNavigate={handleNavigate}
            onQuickAdd={handleQuickAdd}
            onSelectProduct={setSelectedProduct}
          />
        ) : activeView === 'menu' ? (
          <MenuPage
            settings={settings}
            categories={categories}
            products={products}
            initialCategory={menuCategory}
            onQuickAdd={handleQuickAdd}
            onSelectProduct={setSelectedProduct}
          />
        ) : activeView === 'pos' ? (
          <PosPage
            settings={settings}
            categories={categories}
            products={products}
            orders={orders}
            cart={cart}
            onQuickAdd={handleQuickAdd}
            onSelectProduct={setSelectedProduct}
            onUpdateQty={handleUpdateQty}
            onUpdateNote={handleUpdateNote}
            onRemoveItem={handleRemoveItem}
            onClearCart={() => setCart([])}
            onLoadOrderIntoCart={handleLoadOrderIntoCart}
            onOrderSaved={handleOrderSaved}
            onViewInvoice={setActiveInvoice}
            editingOrderId={editingOrderId}
            onCancelEdit={() => setEditingOrderId(null)}
            onNotify={notify}
          />
        ) : activeView === 'about' ? (
          <AboutPage settings={settings} onNavigate={handleNavigate} />
        ) : (
          <AdminPage
            categories={categories}
            products={products}
            orders={orders}
            settings={settings}
            onProductsChanged={setProducts}
            onOrdersChanged={setOrders}
            onSettingsChanged={setSettings}
            onViewInvoice={setActiveInvoice}
            onNotify={notify}
          />
        )}
      </div>

      <Footer settings={settings} onNavigate={handleNavigate} />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onProceedToPos={() => handleNavigate('pos')}
      />

      {selectedProduct && (
        <ProductDetailModal
          key={selectedProduct.id}
          product={selectedProduct}
          categories={categories}
          onClose={() => setSelectedProduct(null)}
          onAdd={addDraftToCart}
        />
      )}

      {activeInvoice && (
        <InvoiceModal
          order={activeInvoice}
          onClose={() => setActiveInvoice(null)}
          onNewInvoice={() => {
            setActiveInvoice(null);
            setCart([]);
            setEditingOrderId(null);
            handleNavigate('pos');
          }}
        />
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl text-sm font-medium shadow-lg transition-all ${
            toast.type === 'error'
              ? 'bg-[#8B3A2B] text-[#FCFAF6]'
              : 'bg-[#3D3027] dark:bg-[#2C382A] text-[#FCFAF6] dark:text-[#F2E8D8] dark:border dark:border-[#C28558]/40'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
