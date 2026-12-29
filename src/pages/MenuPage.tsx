import { useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import type { CafeSettings, Category, Product } from '../types';
import { CafeImage } from '../components/CafeImage';
import { OrganicPattern } from '../components/OrganicPattern';
import { formatToman, normalizeSearchText, toPersianDigits } from '../utils/format';
import type { ImageKey } from '../data/images';

interface MenuPageProps {
  settings: CafeSettings;
  categories: Category[];
  products: Product[];
  initialCategory: string;
  onQuickAdd: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export function MenuPage({
  settings,
  categories,
  products,
  initialCategory,
  onQuickAdd,
  onSelectProduct,
}: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSelectedCategory(initialCategory || 'all');
  }, [initialCategory]);

  const filteredProducts = useMemo(() => {
    const q = normalizeSearchText(search);
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        normalizeSearchText(p.name).includes(q) ||
        normalizeSearchText(p.description).includes(q)
      );
    });
  }, [products, selectedCategory, search]);

  return (
    <main className="relative isolate max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
      <OrganicPattern
        variant="drift"
        className="absolute -inset-x-16 -top-8 h-[360px] w-[calc(100%+8rem)] -z-10"
      />
      <OrganicPattern
        variant="steam"
        flipX
        className="absolute -left-24 bottom-8 w-[460px] h-[460px] -z-10 hidden md:block"
      />

      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-[var(--text-heading)]">
            منوی کافه {settings.cafeName}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-2">
            {toPersianDigits(filteredProducts.length)} محصول · {settings.priceNotice}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[var(--text-subtle)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در منو..."
            className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:border-[var(--brand-brown)] theme-surface"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          همه دسته‌ها
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-[var(--brand-olive)] text-[var(--text-on-olive)]'
                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-12 text-center text-[var(--text-muted)] theme-surface">
          <p className="text-base font-medium text-[var(--text-heading)]">
            محصولی با این جستجو پیدا نشد.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-[var(--bg-surface)] text-[var(--text-heading)] text-sm cursor-pointer"
          >
            نمایش همه محصولات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const catName =
              categories.find((c) => c.id === product.categoryId)?.name ?? '';
            const discountedPrice =
              product.discountPercent > 0
                ? Math.round((product.price * (100 - product.discountPercent)) / 100)
                : product.price;

            return (
              <article
                key={product.id}
                className="group bg-[var(--bg-card)] rounded-2xl overflow-hidden border border-transparent hover:border-[#8C7058]/40 dark:border-[var(--border-subtle)] dark:hover:border-[#C28558]/55 hover:-translate-y-0.5 transition-all flex flex-col theme-surface"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="w-full aspect-[4/3] overflow-hidden bg-[var(--bg-surface)] cursor-pointer block"
                >
                  <CafeImage
                    src={product.imageUrl}
                    fallbackKey={product.categoryId as ImageKey}
                    alt={product.name}
                    className={`w-full h-full group-hover:scale-[1.03] transition-transform duration-300 ${
                      !product.isAvailable ? 'opacity-55 grayscale-[30%]' : ''
                    }`}
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-[var(--text-muted)] mb-1 flex items-center gap-2">
                    <span>{catName}</span>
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
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="text-right cursor-pointer"
                  >
                    <h2 className="text-lg font-bold text-[#334536] group-hover:text-[#9A5F35] hover:text-[#9A5F35] dark:text-[#DFB07B] dark:group-hover:text-[#B5CC9E] dark:hover:text-[#B5CC9E] transition-colors duration-200">
                      {product.name}
                    </h2>
                  </button>
                  <p className="text-sm text-[var(--text-muted)] mt-1.5 leading-6 line-clamp-2 flex-1">
                    {product.description}
                  </p>
                  <div className="pt-4 mt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <div className="tabular-nums-fa">
                      <span className="text-base font-bold text-[var(--price-text)]">
                        {formatToman(discountedPrice)}
                      </span>
                      {product.discountPercent > 0 && (
                        <span className="block text-xs text-[var(--text-subtle)] line-through">
                          {formatToman(product.price)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-soft)] cursor-pointer"
                      >
                        جزئیات
                      </button>
                      <button
                        type="button"
                        disabled={!product.isAvailable}
                        onClick={() => onQuickAdd(product)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--brand-olive)] text-[var(--text-on-olive)] hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        افزودن
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
