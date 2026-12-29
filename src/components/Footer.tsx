import { Clock, MapPin, Phone } from 'lucide-react';
import type { ActiveView, CafeSettings } from '../types';

interface FooterProps {
  settings: CafeSettings;
  onNavigate: (view: ActiveView, categoryId?: string) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="no-print bg-[var(--bg-footer)] text-[var(--text-on-footer)] border-t border-[var(--border-subtle)]/20 mt-20 theme-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-[var(--text-on-footer)]/15">
          {/* Brand Column */}
          <div>
            <h2 className="text-2xl font-bold text-[#FCFAF6] dark:text-[#E9E0D2] mb-3">
              {settings.cafeName || 'دورهمی'}
            </h2>
            <p className="text-sm text-[#EAE3D5]/80 leading-7 max-w-sm">
              {settings.tagline}
            </p>
          </div>

          {/* Contact Column */}
          <div className="space-y-3 text-sm text-[#EAE3D5]/85">
            <h3 className="text-base font-semibold text-[#FCFAF6] dark:text-[#E9E0D2] mb-4">اطلاعات تماس</h3>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 mt-1 shrink-0 text-[#D4A06E]" />
              <span className="leading-6">{settings.address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 shrink-0 text-[#D4A06E]" />
              <span dir="ltr" className="tabular-nums-fa">
                {settings.phone}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 shrink-0 text-[#D4A06E]" />
              <span>{settings.workingHours}</span>
            </div>
          </div>

          {/* Quick Links & Social */}
          <div>
            <h3 className="text-base font-semibold text-[#FCFAF6] dark:text-[#E9E0D2] mb-4">دسترسی سریع</h3>
            <div className="grid grid-cols-2 gap-y-2.5 text-sm text-[#EAE3D5]/85 mb-6">
              <button
                type="button"
                onClick={() => onNavigate('menu', 'all')}
                className="text-right hover:text-[#D4A06E] transition-colors cursor-pointer"
              >
                منوی کامل کافه
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pos')}
                className="text-right hover:text-[#D4A06E] transition-colors cursor-pointer"
              >
                ثبت سفارش و فاکتور
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="text-right hover:text-[#D4A06E] transition-colors cursor-pointer"
              >
                درباره دورهمی
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="text-right hover:text-[#D4A06E] transition-colors cursor-pointer"
              >
                پنل مدیریت
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#EAE3D5]/75">
              {settings.instagramHandle && (
                <span>اینستاگرام: {settings.instagramHandle}@</span>
              )}
              {settings.telegramHandle && (
                <span>تلگرام: {settings.telegramHandle}@</span>
              )}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#EAE3D5]/65">
          <span>تمامی حقوق برای کافه {settings.cafeName || 'دورهمی'} محفوظ است.</span>
          <span>{settings.priceNotice}</span>
        </div>
      </div>
    </footer>
  );
}
