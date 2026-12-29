import { ArrowLeft, Plus } from 'lucide-react';
import type { ActiveView, CafeSettings, Category, Product } from '../types';
import { CafeImage } from '../components/CafeImage';
import { OrganicPattern } from '../components/OrganicPattern';
import { CAFE_IMAGES, type ImageKey } from '../data/images';
import { formatToman, toPersianDigits } from '../utils/format';

interface HomePageProps {
  settings: CafeSettings;
  categories: Category[];
  products: Product[];
  onNavigate: (view: ActiveView, categoryId?: string) => void;
  onQuickAdd: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export function HomePage({
  settings,
  categories,
  products,
  onNavigate,
  onQuickAdd,
  onSelectProduct,
}: HomePageProps) {
  const popularProducts = products
    .filter((p) => p.isActive && p.isPopular)
    .slice(0, 6);

  const fallbackPopular =
    popularProducts.length > 0
      ? popularProducts
      : products.filter((p) => p.isActive).slice(0, 6);

  return (
    <main className="relative isolate overflow-x-clip">
      {/* Hero Section with large sparse organic flow pattern */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 md:pt-8 md:pb-24">
        <OrganicPattern
          variant="hero"
          className="absolute -inset-x-12 -top-12 -bottom-6 w-[calc(100%+6rem)] h-[calc(100%+4.5rem)] -z-10"
        />
        <div className="relative z-10 rounded-3xl overflow-hidden bg-[#201712] dark:bg-[#1E1612] border border-[#3D3027]/12 dark:border-[#3C2F26] shadow-[0_18px_45px_-28px_rgba(32,23,18,0.45)] dark:shadow-none theme-surface">
          {/* Upper photo zone: frames the full table spread above the text across mobile, tablet, and desktop */}
          <div className="relative w-full h-[230px] sm:h-[330px] md:h-[390px] lg:h-[440px] xl:h-[480px] overflow-hidden">
            <CafeImage
              src={CAFE_IMAGES.hero}
              fallbackKey="hero"
              alt="میز قهوه و صبحانه کافه دورهمی"
              className="w-full h-full object-[center_52%] md:object-[center_58%] lg:object-[center_64%]"
            />
            {/* Soft top edge polish + seamless dissolve along the bottom walnut wood edge into the quiet text band */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#17110D]/18 via-transparent via-62% to-[#201712] dark:to-[#1E1612]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 sm:h-20 md:h-24 bg-gradient-to-t from-[#201712] via-[#201712]/72 dark:from-[#1E1612] dark:via-[#1E1612]/75 to-transparent"
            />
          </div>

          {/* Calm low-detail lower content band for maximum text readability in all viewports */}
          <div className="relative z-10 -mt-3 sm:-mt-5 md:-mt-6 px-6 pb-7 pt-2 sm:px-9 sm:pb-9 md:px-12 md:pb-11 lg:px-14 lg:pb-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 lg:gap-10">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm text-[#DFD2C0] mb-2.5">
                {settings.tagline}
              </p>
              <h1 className="headline-balance text-2xl sm:text-3xl md:text-4xl lg:text-[2.65rem] font-bold leading-[1.32] mb-3 text-[#FCFAF6] dark:text-[#F2E8D8]">
                یه فنجون قهوه، یه عالمه حال خوب
              </h1>
              <p className="text-sm sm:text-base text-[#EDE3D6]/90 leading-7 max-w-xl">
                از قهوه تازه تا صبحانه‌های خوشمزه، انتخاب کن و از لحظه‌هات لذت ببر.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('menu', 'all')}
                className="px-6 py-3 rounded-xl bg-[#FCFAF6] text-[#3D3027] dark:bg-[#C28558] dark:text-[#1A1411] text-sm font-semibold hover:bg-[#F5F1E9] dark:hover:bg-[#D19568] transition-colors cursor-pointer whitespace-nowrap"
              >
                مشاهده منو
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="px-6 py-3 rounded-xl bg-[#334536] dark:bg-[#2C382A] text-[#FCFAF6] dark:text-[#F2E8D8] dark:border dark:border-[#C28558]/55 text-sm font-semibold hover:bg-[#28372b] dark:hover:bg-[#364633] transition-colors cursor-pointer whitespace-nowrap"
              >
                ثبت سفارش
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section with subtle shifted drift pattern */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <OrganicPattern
          variant="drift"
          flipX
          className="absolute -inset-x-16 top-4 h-[420px] w-[calc(100%+8rem)] -z-10"
        />
        <div className="flex items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-heading)]">
              دسته‌بندی منو
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-2">
              انتخاب سریع از بین قهوه‌ها، نوشیدنی‌ها، صبحانه و دسرهای روز
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('menu', 'all')}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-link)] hover:text-[var(--text-heading)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            همه محصولات
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          {categories.map((cat) => {
            const count = products.filter(
              (p) => p.isActive && p.categoryId === cat.id
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate('menu', cat.id)}
                className="group text-right bg-[var(--bg-card)] rounded-2xl overflow-hidden border border-transparent hover:border-[#8C7058]/40 dark:border-[var(--border-subtle)] dark:hover:border-[#C28558]/55 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col theme-surface"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <div className="w-full aspect-[4/3] overflow-hidden bg-[var(--bg-surface)]">
                  <CafeImage
                    src={cat.imageUrl}
                    fallbackKey={cat.id as ImageKey}
                    alt={cat.name}
                    objectPosition={
                      cat.id === 'hot_drinks'
                        ? '80% center'
                        : cat.id === 'cold_drinks'
                        ? '85% center'
                        : 'center'
                    }
                    className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-4 sm:p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base sm:text-lg font-bold text-[#334536] group-hover:text-[#9A5F35] hover:text-[#9A5F35] dark:text-[#DFB07B] dark:group-hover:text-[#B5CC9E] dark:hover:text-[#B5CC9E] transition-colors duration-200 leading-snug">
                      {cat.name}
                    </h3>
                    <span className="shrink-0 px-2 py-0.5 rounded-md text-[11px] sm:text-xs font-semibold tabular-nums-fa whitespace-nowrap bg-[#EAE3D5] text-[#5C432E] border border-[#DDD3C1] group-hover:bg-[#334536] group-hover:text-[#FCFAF6] group-hover:border-[#334536] dark:bg-[#332720] dark:text-[#E2B582] dark:border-[#4A392E] dark:group-hover:bg-[#C28558] dark:group-hover:text-[#1A1411] dark:group-hover:border-[#C28558] transition-colors duration-200">
                      {toPersianDigits(count)} مورد
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 leading-6 line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Products Section with whisper-soft edge steam curves */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <OrganicPattern
          variant="steam"
          className="absolute -right-24 -top-10 w-[560px] h-[520px] -z-10"
        />
        <OrganicPattern
          variant="drift"
          flipY
          className="absolute -left-24 bottom-0 w-[680px] h-[340px] -z-10 hidden md:block"
        />
        <div className="flex items-end justify-between gap-4 mb-9">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-heading)]">
              محبوب‌ترین انتخاب‌ها
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-2">
              {settings.priceNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-link)] hover:text-[var(--text-heading)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            شروع ثبت سفارش
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {fallbackPopular.map((product) => {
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
                    className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-[var(--text-muted)] mb-1 flex items-center gap-2">
                    <span>{catName}</span>
                    {!product.isAvailable && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--status-err-text)]">ناموجود</span>
                      </>
                    )}
                    {product.discountPercent > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--accent-link)]">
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
                    <h3 className="text-lg font-bold text-[#334536] group-hover:text-[#9A5F35] hover:text-[#9A5F35] dark:text-[#DFB07B] dark:group-hover:text-[#B5CC9E] dark:hover:text-[#B5CC9E] transition-colors duration-200">
                      {product.name}
                    </h3>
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
                        className="px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-soft)] transition-colors cursor-pointer"
                      >
                        جزئیات
                      </button>
                      <button
                        type="button"
                        disabled={!product.isAvailable}
                        onClick={() => onQuickAdd(product)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--brand-olive)] text-[var(--text-on-olive)] hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
      </section>

      {/* About Dorehami Section with calm layered steam contour */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <OrganicPattern
          variant="steam"
          flipX
          className="absolute -left-20 -bottom-12 w-[520px] h-[480px] -z-10 opacity-80"
        />
        <div
          className="relative z-10 bg-[var(--bg-card)] rounded-3xl overflow-hidden border border-transparent dark:border-[var(--border-subtle)] grid grid-cols-1 lg:grid-cols-2 items-stretch theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <div className="aspect-[4/3] lg:aspect-auto lg:h-full bg-[var(--bg-surface)] overflow-hidden">
            <CafeImage
              src={CAFE_IMAGES.about}
              fallbackKey="about"
              alt="فضای داخلی کافه دورهمی"
              className="w-full h-full"
            />
          </div>
          <div className="p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
            <p className="text-xs text-[var(--brand-brown)] font-medium mb-3">درباره {settings.cafeName}</p>
            <h2 className="headline-balance text-2xl sm:text-3xl font-bold text-[var(--text-heading)] leading-[1.4] mb-5">
              {settings.aboutTitle}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-8 mb-8">
              {settings.aboutBody}
            </p>
            <div className="flex flex-wrap items-center gap-6 text-sm text-[var(--text-heading)] mb-8 pt-6 border-t border-[var(--border-subtle)]">
              <div>
                <span className="block text-xs text-[var(--text-muted)] mb-1">ساعات کاری</span>
                <span className="font-medium">{settings.workingHours}</span>
              </div>
              <div>
                <span className="block text-xs text-[var(--text-muted)] mb-1">تماس</span>
                <span dir="ltr" className="font-medium tabular-nums-fa">
                  {settings.phone}
                </span>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--bg-surface)] text-[var(--text-heading)] text-sm font-medium hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                بیشتر درباره ما بخوانید
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
