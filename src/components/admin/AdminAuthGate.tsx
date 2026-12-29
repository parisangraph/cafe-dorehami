import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import type { AuthStatus } from '../../types';
import { api } from '../../services/api';

interface AdminAuthGateProps {
  authStatus: AuthStatus;
  onAuthenticated: (username: string) => void;
}

export function AdminAuthGate({ authStatus, onAuthenticated }: AdminAuthGateProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isSetup = authStatus.setupRequired && !authStatus.envManaged;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (isSetup) {
      if (password.length < 6) {
        setError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
        return;
      }
      if (password !== confirmPassword) {
        setError('تکرار رمز عبور مطابقت ندارد.');
        return;
      }
    } else if (!password) {
      setError('لطفاً رمز عبور را وارد کنید.');
      return;
    }

    setLoading(true);
    try {
      const res = isSetup
        ? await api.authSetup(username.trim() || 'admin', password)
        : await api.authLogin(username.trim() || 'admin', password);
      onAuthenticated(res.username);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-16 md:py-24">
      <div
        className="bg-[var(--bg-card)] border border-transparent dark:border-[var(--border-subtle)] rounded-3xl p-8 theme-surface"
        style={{ boxShadow: 'var(--card-shadow-hover)' }}
      >
        <div className="w-12 h-12 rounded-2xl bg-[var(--bg-surface)] text-[var(--text-heading)] flex items-center justify-center mx-auto mb-5">
          <Lock className="w-5 h-5" />
        </div>

        <h1 className="text-xl font-bold text-[var(--text-heading)] text-center">
          {isSetup ? 'راه‌اندازی اولیه حساب مدیر' : 'ورود به پنل مدیریت'}
        </h1>
        <p className="text-xs text-[var(--text-muted)] text-center mt-2 leading-6">
          {isSetup
            ? 'یک رمز عبور امن برای مدیر کافه دورهمی انتخاب کنید. این فرم پس از ثبت قفل می‌شود.'
            : 'برای مدیریت منو، قیمت‌ها، سفارش‌ها و گزارش فروش وارد شوید.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-user" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              نام کاربری
            </label>
            <input
              id="admin-user"
              type="text"
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] text-left focus:outline-none focus:border-[var(--brand-brown)]"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              رمز عبور
            </label>
            <input
              id="admin-pass"
              type="password"
              dir="ltr"
              autoComplete={isSetup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSetup ? 'حداقل ۶ کاراکتر' : '••••••••'}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] text-left focus:outline-none focus:border-[var(--brand-brown)]"
            />
          </div>

          {isSetup && (
            <div>
              <label
                htmlFor="admin-pass-confirm"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                تکرار رمز عبور
              </label>
              <input
                id="admin-pass-confirm"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="تکرار رمز عبور"
                className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] text-left focus:outline-none focus:border-[var(--brand-brown)]"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-[var(--status-err-text)] bg-[var(--status-err-bg)] rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[var(--brand-olive)] text-[var(--text-on-olive)] text-sm font-semibold hover:bg-[var(--brand-olive-hover)] disabled:opacity-45 cursor-pointer transition-colors"
          >
            {loading
              ? 'در حال بررسی...'
              : isSetup
              ? 'ثبت رمز و ورود به پنل'
              : 'ورود به پنل مدیریت'}
          </button>
        </form>
      </div>
    </main>
  );
}
