import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartDraftItem } from '../types';
import { CafeImage } from './CafeImage';
import { formatToman, toPersianDigits } from '../utils/format';
import { calculateOrderLine } from '../utils/pricing';
import type { ImageKey } from '../data/images';

interface CartDrawerProps {
  open: boolean;
  items: CartDraftItem[];
  onClose: () => void;
  onUpdateQty: (draftId: string, delta: number) => void;
  onRemove: (draftId: string) => void;
  onProceedToPos: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onProceedToPos,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => {
    const calc = calculateOrderLine({
      baseUnitPrice: item.baseUnitPrice,
      sizeDelta: item.sizeDelta,
      itemDiscountPercent: item.itemDiscountPercent,
      addons: item.addons,
      quantity: item.quantity,
    });
    return sum + calc.rowTotal;
  }, 0);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md bg-[var(--bg-card)] border-r border-[var(--border-subtle)] h-full shadow-2xl flex flex-col theme-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[var(--text-heading)]">
            <ShoppingBag className="w-5 h-5" strokeWidth={1.75} />
            <h2 className="text-lg font-bold">سبد سفارش</h2>
            <span className="text-xs text-[var(--text-muted)] tabular-nums-fa">
              ({toPersianDigits(items.reduce((s, i) => s + i.quantity, 0))} قلم)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن سبد خرید"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 text-[var(--text-muted)]">
              <ShoppingBag className="w-12 h-12 mb-4 opacity-30" strokeWidth={1.25} />
              <p className="text-base font-medium text-[var(--text-heading)]">سبد سفارش شما خالی است</p>
              <p className="text-sm mt-1.5 leading-6">
                محصولات دلخواهتان را از منوی کافه انتخاب کنید.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {items.map((item) => {
                const calc = calculateOrderLine({
                  baseUnitPrice: item.baseUnitPrice,
                  sizeDelta: item.sizeDelta,
                  itemDiscountPercent: item.itemDiscountPercent,
                  addons: item.addons,
                  quantity: item.quantity,
                });
                return (
                  <li key={item.draftId} className="py-4 flex gap-3.5">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[var(--bg-surface)] shrink-0">
                      <CafeImage
                        src={item.imageUrl}
                        fallbackKey={item.categoryId as ImageKey}
                        alt={item.productName}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[var(--text-heading)] truncate">
                          {item.productName}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemove(item.draftId)}
                          aria-label={`حذف ${item.productName}`}
                          className="text-[var(--text-subtle)] hover:text-[var(--status-err-text)] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {(item.sizeLabel || item.addons.length > 0 || item.note) && (
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-5">
                          {[
                            item.sizeLabel,
                            item.addons.map((a) => a.label).join('، '),
                            item.note,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 bg-[var(--bg-surface-soft)] rounded-lg p-0.5 border border-[var(--border-subtle)]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.draftId, -1)}
                            aria-label="کاهش"
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--bg-surface)] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums-fa">
                            {toPersianDigits(item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.draftId, 1)}
                            aria-label="افزایش"
                            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--bg-surface)] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[var(--price-text)] tabular-nums-fa">
                          {formatToman(calc.rowTotal)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="p-6 bg-[var(--bg-secondary)] border-t border-[var(--border-subtle)] space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[var(--text-secondary)]">جمع کل محصولات</span>
            <span className="text-lg font-bold text-[var(--price-text)] tabular-nums-fa">
              {formatToman(subtotal)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onProceedToPos();
            }}
            className="w-full py-3.5 px-5 rounded-xl bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-sm font-semibold hover:bg-[var(--brand-olive-hover)] transition-colors cursor-pointer"
          >
            {items.length > 0 ? 'ادامه و صدور فاکتور' : 'ورود به سیستم سفارش‌گیری'}
          </button>
        </div>
      </aside>
    </div>
  );
}
