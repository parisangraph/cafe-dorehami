import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      role="group"
      aria-label="تغییر تم سایت"
      className="relative inline-flex items-center p-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shrink-0 theme-surface"
    >
      <span
        aria-hidden="true"
        className={`absolute top-0.5 bottom-0.5 w-7 rounded-full bg-[var(--bg-card)] shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isDark ? '-translate-x-7' : 'translate-x-0'
        }`}
        style={{ right: '2px' }}
      />

      <button
        type="button"
        title="حالت روز"
        aria-label="حالت روز"
        aria-pressed={!isDark}
        onClick={() => setTheme('light')}
        className={`relative z-10 w-7 h-7 rounded-full inline-flex items-center justify-center transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-olive-light)] ${
          !isDark
            ? 'text-[#8C7058]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Sun className="w-3.5 h-3.5" strokeWidth={2} />
      </button>

      <button
        type="button"
        title="حالت شب"
        aria-label="حالت شب"
        aria-pressed={isDark}
        onClick={() => setTheme('dark')}
        className={`relative z-10 w-7 h-7 rounded-full inline-flex items-center justify-center transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-olive-light)] ${
          isDark
            ? 'text-[#D4A06E]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Moon className="w-3.5 h-3.5" strokeWidth={2} />
      </button>
    </div>
  );
}
