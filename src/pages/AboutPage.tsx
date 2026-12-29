import { Clock, MapPin, Phone } from 'lucide-react';
import type { ActiveView, CafeSettings } from '../types';
import { CafeImage } from '../components/CafeImage';
import { OrganicPattern } from '../components/OrganicPattern';
import { CAFE_IMAGES } from '../data/images';

interface AboutPageProps {
  settings: CafeSettings;
  onNavigate: (view: ActiveView, categoryId?: string) => void;
}

export function AboutPage({ settings, onNavigate }: AboutPageProps) {
  return (
    <main className="relative isolate max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
      <OrganicPattern
        variant="steam"
        className="absolute -right-24 -top-8 w-[540px] h-[540px] -z-10"
      />
      <OrganicPattern
        variant="drift"
        flipY
        className="absolute -left-20 bottom-0 w-[680px] h-[340px] -z-10 hidden md:block"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center mb-16">
        <div>
          <p className="text-sm text-[var(--brand-brown)] font-medium mb-3">داستان ما</p>
          <h1 className="headline-balance text-3xl md:text-4xl font-bold text-[var(--text-heading)] leading-[1.35] mb-6">
            {settings.aboutTitle}
          </h1>
          <p className="text-base text-[var(--text-secondary)] leading-9 mb-6">{settings.aboutBody}</p>
          <p className="text-sm text-[var(--text-muted)] leading-8 mb-8">
            هر روز صبح با برشته‌کاری تازه، آماده‌سازی نان و شیرینی‌های روزانه و چیدمان ساده و
            آرام فضا، میزبان دیدارهای دوستانه، جلسات کاری و لحظات تنهایی با یک فنجان قهوه هستیم.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('menu', 'all')}
              className="px-5 py-3 rounded-xl bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-sm font-semibold hover:bg-[var(--brand-olive-hover)] cursor-pointer transition-colors"
            >
              مشاهده منوی کافه
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pos')}
              className="px-5 py-3 rounded-xl bg-[var(--bg-surface)] text-[var(--text-heading)] text-sm font-semibold hover:bg-[var(--bg-surface-hover)] cursor-pointer transition-colors"
            >
              ثبت سفارش
            </button>
          </div>
        </div>

        <div
          className="rounded-3xl overflow-hidden bg-[var(--bg-surface)] aspect-[4/3]"
          style={{ boxShadow: 'var(--card-shadow-hover)' }}
        >
          <CafeImage
            src={CAFE_IMAGES.about}
            fallbackKey="about"
            alt="فضای داخلی کافه دورهمی"
            className="w-full h-full"
          />
        </div>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-6 theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <MapPin className="w-5 h-5 text-[var(--accent-link)] mb-3" />
          <h2 className="text-base font-bold text-[var(--text-heading)] mb-2">نشانی کافه</h2>
          <p className="text-sm text-[var(--text-secondary)] leading-7">{settings.address}</p>
        </div>
        <div
          className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-6 theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <Clock className="w-5 h-5 text-[var(--accent-link)] mb-3" />
          <h2 className="text-base font-bold text-[var(--text-heading)] mb-2">ساعات کاری</h2>
          <p className="text-sm text-[var(--text-secondary)] leading-7">{settings.workingHours}</p>
        </div>
        <div
          className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-2xl p-6 theme-surface"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <Phone className="w-5 h-5 text-[var(--accent-link)] mb-3" />
          <h2 className="text-base font-bold text-[var(--text-heading)] mb-2">شماره تماس</h2>
          <p dir="ltr" className="text-sm text-[var(--text-secondary)] leading-7 text-right tabular-nums-fa">
            {settings.phone}
          </p>
        </div>
      </section>
    </main>
  );
}
