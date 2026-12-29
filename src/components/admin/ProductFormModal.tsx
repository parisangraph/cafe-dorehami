import { useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Category, Product, ProductAddon, ProductSize } from '../../types';
import { api } from '../../services/api';

interface ProductFormModalProps {
  product: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (product: Product) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const IMAGE_PRESETS = [
  { key: 'hot_coffee', label: 'عکس قهوه گرم' },
  { key: 'cold_coffee', label: 'عکس قهوه سرد' },
  { key: 'hot_drinks', label: 'عکس نوشیدنی گرم' },
  { key: 'cold_drinks', label: 'عکس نوشیدنی سرد' },
  { key: 'breakfast', label: 'عکس صبحانه' },
  { key: 'desserts', label: 'عکس کیک و دسر' },
];

export function ProductFormModal({
  product,
  categories,
  onClose,
  onSaved,
  onNotify,
}: ProductFormModalProps) {
  const [name, setName] = useState(product?.name ?? '');
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? 'hot_coffee'
  );
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(String(product?.price ?? 100000));
  const [discountPercent, setDiscountPercent] = useState(
    String(product?.discountPercent ?? 0)
  );
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? 'hot_coffee');
  const [isAvailable, setIsAvailable] = useState(product?.isAvailable ?? true);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [isPopular, setIsPopular] = useState(product?.isPopular ?? false);
  const [sizes, setSizes] = useState<ProductSize[]>(product?.sizes ?? []);
  const [addons, setAddons] = useState<ProductAddon[]>(product?.addons ?? []);
  const [saving, setSaving] = useState(false);

  const addSize = () => {
    setSizes((prev) => [
      ...prev,
      { id: `sz-${Date.now()}`, label: '', priceDelta: 0 },
    ]);
  };

  const addAddon = () => {
    setAddons((prev) => [
      ...prev,
      { id: `ad-${Date.now()}`, label: '', price: 0 },
    ]);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onNotify('نام محصول الزامی است.', 'error');
      return;
    }
    const parsedPrice = Math.max(0, Math.round(Number(price) || 0));
    const parsedDiscount = Math.min(100, Math.max(0, Math.round(Number(discountPercent) || 0)));

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        categoryId,
        description: description.trim(),
        price: parsedPrice,
        discountPercent: parsedDiscount,
        imageUrl: imageUrl.trim() || categoryId,
        isAvailable,
        isActive,
        isPopular,
        sizes: sizes.filter((s) => s.label.trim()),
        addons: addons.filter((a) => a.label.trim()),
      };
      const saved = product
        ? await api.updateProduct(product.id, payload)
        : await api.createProduct(payload);
      onSaved(saved);
      onNotify(
        product ? 'تغییرات محصول ذخیره شد.' : 'محصول جدید به منو اضافه شد.',
        'success'
      );
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'ذخیره محصول ناموفق بود.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh] theme-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[var(--bg-secondary)] border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--text-heading)]">
            {product ? `ویرایش «${product.name}»` : 'افزودن محصول جدید'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                نام محصول
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-brown)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                دسته‌بندی
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              توضیحات کوتاه
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] resize-none focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                قیمت پایه (تومان)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums-fa focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                درصد تخفیف (۰ تا ۱۰۰)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums-fa focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              تصویر محصول (کلید پیش‌فرض یا آدرس مستقیم URL)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                dir="ltr"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="hot_coffee یا https://..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-left text-xs focus:outline-none"
              />
              <select
                value={IMAGE_PRESETS.some((p) => p.key === imageUrl) ? imageUrl : ''}
                onChange={(e) => {
                  if (e.target.value) setImageUrl(e.target.value);
                }}
                className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] text-[var(--text-heading)] text-xs focus:outline-none"
              >
                <option value="">انتخاب سریع...</option>
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 py-2 text-[var(--text-primary)]">
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="accent-[#334536] dark:accent-[#C28558]"
              />
              موجود است
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#334536] dark:accent-[#C28558]"
              />
              فعال در منو
            </label>
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="accent-[#334536] dark:accent-[#C28558]"
              />
              نمایش در محصولات محبوب
            </label>
          </div>

          {/* Sizes */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-heading)]">تنوع و اندازه</span>
              <button
                type="button"
                onClick={addSize}
                className="inline-flex items-center gap-1 text-xs text-[var(--accent-link)] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                افزودن اندازه
              </button>
            </div>
            {sizes.map((sz, idx) => (
              <div key={sz.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={sz.label}
                  onChange={(e) =>
                    setSizes((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, label: e.target.value } : item
                      )
                    )
                  }
                  placeholder="مثلاً بزرگ"
                  className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs"
                />
                <input
                  type="number"
                  value={sz.priceDelta}
                  onChange={(e) =>
                    setSizes((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, priceDelta: Math.max(0, Number(e.target.value) || 0) }
                          : item
                      )
                    )
                  }
                  placeholder="اختلاف قیمت"
                  className="w-32 px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs tabular-nums-fa"
                />
                <button
                  type="button"
                  onClick={() => setSizes((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 text-[var(--text-subtle)] hover:text-[var(--status-err-text)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Addons */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-heading)]">افزودنی‌ها</span>
              <button
                type="button"
                onClick={addAddon}
                className="inline-flex items-center gap-1 text-xs text-[var(--accent-link)] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                افزودن مورد
              </button>
            </div>
            {addons.map((ad, idx) => (
              <div key={ad.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={ad.label}
                  onChange={(e) =>
                    setAddons((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, label: e.target.value } : item
                      )
                    )
                  }
                  placeholder="مثلاً شیر بادام"
                  className="flex-1 px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs"
                />
                <input
                  type="number"
                  value={ad.price}
                  onChange={(e) =>
                    setAddons((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, price: Math.max(0, Number(e.target.value) || 0) }
                          : item
                      )
                    )
                  }
                  placeholder="قیمت (تومان)"
                  className="w-32 px-3 py-2 rounded-lg bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs tabular-nums-fa"
                />
                <button
                  type="button"
                  onClick={() => setAddons((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 text-[var(--text-subtle)] hover:text-[var(--status-err-text)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[var(--bg-surface)] text-[var(--text-heading)] text-xs font-medium cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-xs font-semibold hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 cursor-pointer"
            >
              {saving ? 'در حال ذخیره...' : 'ذخیره محصول'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
