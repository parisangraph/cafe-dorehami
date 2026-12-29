import { useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { CartDraftItem, Category, Product } from '../types';
import { CafeImage } from './CafeImage';
import { formatToman, toPersianDigits } from '../utils/format';
import { calculateOrderLine } from '../utils/pricing';
import type { ImageKey } from '../data/images';

interface ProductDetailModalProps {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onAdd: (draft: CartDraftItem) => void;
}

export function ProductDetailModal({
  product,
  categories,
  onClose,
  onAdd,
}: ProductDetailModalProps) {
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(
    product?.sizes[0]?.id ?? null
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');

  const categoryName = useMemo(() => {
    if (!product) return '';
    return categories.find((c) => c.id === product.categoryId)?.name ?? '';
  }, [product, categories]);

  if (!product) return null;

  const activeSize =
    product.sizes.find((s) => s.id === selectedSizeId) ?? product.sizes[0] ?? null;
  const activeAddons = product.addons.filter((a) => selectedAddonIds.includes(a.id));

  const calc = calculateOrderLine({
    baseUnitPrice: product.price,
    sizeDelta: activeSize?.priceDelta ?? 0,
    itemDiscountPercent: product.discountPercent,
    addons: activeAddons,
    quantity,
  });

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAdd = () => {
    if (!product.isAvailable) return;
    onAdd({
      draftId: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      productName: product.name,
      categoryId: product.categoryId,
      imageUrl: product.imageUrl,
      baseUnitPrice: product.price,
      sizeId: activeSize?.id ?? null,
      sizeLabel: activeSize?.label ?? null,
      sizeDelta: activeSize?.priceDelta ?? 0,
      itemDiscountPercent: product.discountPercent,
      addons: activeAddons.map((a) => ({ id: a.id, label: a.label, price: a.price })),
      quantity,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col theme-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 sm:h-64 shrink-0 bg-[var(--bg-surface)]">
          <CafeImage
            src={product.imageUrl}
            fallbackKey={product.categoryId as ImageKey}
            alt={product.name}
            className="w-full h-full"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="absolute top-4 left-4 w-9 h-9 rounded-full bg-[var(--bg-card)]/90 text-[var(--text-heading)] flex items-center justify-center hover:bg-[var(--bg-card)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div>
            <div className="text-xs text-[var(--text-muted)] mb-1.5 flex items-center gap-2">
              <span>{categoryName}</span>
              {!product.isAvailable && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--status-err-text)] font-medium">ناموجود</span>
                </>
              )}
              {product.discountPercent > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--accent-link)] font-medium">
                    {toPersianDigits(product.discountPercent)}٪ تخفیف
                  </span>
                </>
              )}
            </div>
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-2xl font-bold text-[var(--text-heading)]">{product.name}</h2>
              <span className="text-lg font-semibold text-[var(--price-text)] whitespace-nowrap tabular-nums-fa">
                {formatToman(calc.unitPrice)}
              </span>
            </div>
            <p className="mt-2 text-sm text-[var(--text-secondary)] leading-7">{product.description}</p>
          </div>

          {product.sizes.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-heading)] mb-2.5">انتخاب اندازه</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {product.sizes.map((size) => {
                  const selected = activeSize?.id === size.id;
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() => setSelectedSizeId(size.id)}
                      className={`px-4 py-2.5 rounded-xl text-sm flex items-center justify-between transition-colors cursor-pointer border ${
                        selected
                          ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)] border-transparent font-medium'
                          : 'bg-[var(--bg-input)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--brand-brown)]/50'
                      }`}
                    >
                      <span>{size.label}</span>
                      <span className="text-xs tabular-nums-fa opacity-85">
                        {size.priceDelta > 0 ? `+ ${formatToman(size.priceDelta)}` : 'پایه'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {product.addons.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-heading)] mb-2.5">افزودنی‌های اختیاری</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`px-3.5 py-2.5 rounded-xl text-sm flex items-center justify-between transition-colors cursor-pointer border ${
                        checked
                          ? 'bg-[var(--bg-surface)] text-[var(--text-heading)] border-[var(--brand-brown)]'
                          : 'bg-[var(--bg-input)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <span>{addon.label}</span>
                      <span className="text-xs tabular-nums-fa">
                        + {formatToman(addon.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="item-note-input"
              className="block text-sm font-semibold text-[var(--text-heading)] mb-2"
            >
              توضیحات اختصاصی (اختیاری)
            </label>
            <input
              id="item-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: کم‌شیرین، بدون یخ، با شیر گرم‌تر..."
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] border border-[var(--border-subtle)] focus:border-[var(--brand-brown)] focus:outline-none"
            />
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-[var(--bg-secondary)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl p-1">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="کاهش تعداد"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums-fa">
              {toPersianDigits(quantity)}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="افزایش تعداد"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={!product.isAvailable}
            onClick={handleAdd}
            className="flex-1 py-3 px-5 rounded-xl text-sm font-semibold bg-[var(--brand-olive)] text-[var(--text-on-olive)] hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer tabular-nums-fa"
          >
            {product.isAvailable
              ? `افزودن به سفارش · ${formatToman(calc.rowTotal)}`
              : 'فعلاً ناموجود است'}
          </button>
        </div>
      </div>
    </div>
  );
}
