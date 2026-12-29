import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { ActiveView, CafeSettings } from '../types';
import { toPersianDigits } from '../utils/format';
import { ThemeToggle } from './ThemeToggle';

interface HeaderProps {
  settings: CafeSettings;
  activeView: ActiveView;
  onNavigate: (view: ActiveView, categoryId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({
  settings,
  activeView,
  onNavigate,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; view: ActiveView; categoryId?: string }> = [
    { label: 'صفحه اصلی', view: 'home' },
    { label: 'منوی کافه', view: 'menu', categoryId: 'all' },
    { label: 'قهوه‌ها', view: 'menu', categoryId: 'hot_coffee' },
    { label: 'صبحانه', view: 'menu', categoryId: 'breakfast' },
    { label: 'درباره ما', view: 'about' },
    { label: 'مدیریت', view: 'admin' },
  ];

  const handleNav = (view: ActiveView, categoryId?: string) => {
    setMobileOpen(false);
    onNavigate(view, categoryId);
  };

  return (
    <header
      className="no-print sticky top-0 z-40 backdrop-blur-md border-b border-[var(--border-subtle)] theme-surface"
      style={{ backgroundColor: 'var(--bg-header)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark (single line, clean) */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-[var(--text-heading)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-olive-light)] rounded-md px-1"
        >
          {settings.cafeName?.trim().startsWith('کافه')
            ? settings.cafeName.trim()
            : `کافه ${settings.cafeName?.trim() || 'دورهمی'}`}
        </button>

        {/* Zone 2: Clean single-line typography navigation links */}
        <nav
          aria-label="ناوبری اصلی"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]"
        >
          {navItems.map((item) => {
            const isActive =
              activeView === item.view && (!item.categoryId || item.categoryId === 'all');
            return (
              <button
                key={`${item.view}-${item.label}`}
                type="button"
                onClick={() => handleNav(item.view, item.categoryId)}
                className={`whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors border-b-2 ${
                  isActive
                    ? 'text-[var(--text-heading)] border-[var(--accent-gold)] font-semibold'
                    : 'border-transparent hover:text-[var(--text-heading)] hover:border-[var(--brand-brown)]/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Cart icon + Primary action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <ThemeToggle />

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="مشاهده سبد خرید"
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-[var(--text-heading)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-[11px] font-semibold flex items-center justify-center tabular-nums-fa">
                {toPersianDigits(cartCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNav('pos')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-[var(--brand-olive)] text-[var(--text-on-olive)] rounded-lg hover:bg-[var(--brand-olive-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            ثبت سفارش
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="منوی موبایل"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[var(--text-heading)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-4 theme-surface">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={`m-${item.view}-${item.label}`}
                type="button"
                onClick={() => handleNav(item.view, item.categoryId)}
                className="text-right py-3 px-3 rounded-lg text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-soft)] transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('pos')}
              className="mt-2 py-3 px-4 rounded-lg text-sm font-medium bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-center cursor-pointer"
            >
              ثبت سفارش و صدور فاکتور
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
