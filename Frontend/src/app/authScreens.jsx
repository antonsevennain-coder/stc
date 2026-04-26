import React, { useState } from 'react';
import { Activity, Eye, EyeOff, ShieldAlert } from 'lucide-react';

const mobileScrollStyle = {
  WebkitOverflowScrolling: 'touch',
};

const LOGIN_USERNAME_HISTORY_STORAGE_KEY = 'stc-login-username-history';
const MAX_REMEMBERED_USERNAMES = 5;

function readRememberedUsernames() {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(LOGIN_USERNAME_HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((value) => String(value || '').trim())
      .filter(Boolean)
      .slice(0, MAX_REMEMBERED_USERNAMES);
  } catch {
    return [];
  }
}

function rememberUsername(username) {
  if (typeof window === 'undefined') {
    return;
  }

  const normalizedUsername = String(username || '').trim();
  if (!normalizedUsername) {
    return;
  }

  const nextHistory = [
    normalizedUsername,
    ...readRememberedUsernames().filter((item) => item.toLowerCase() !== normalizedUsername.toLowerCase()),
  ].slice(0, MAX_REMEMBERED_USERNAMES);

  window.localStorage.setItem(LOGIN_USERNAME_HISTORY_STORAGE_KEY, JSON.stringify(nextHistory));
}

function scrollFieldIntoView(event) {
  const target = event.currentTarget;

  if (typeof window === 'undefined') {
    return;
  }

  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }, 180);
  });
}

function PasswordField({
  label,
  value,
  onChange,
  onFocus,
  className,
  inputClassName,
  buttonClassName,
  ...inputProps
}) {
  const [isVisible, setIsVisible] = useState(false);
  const ToggleIcon = isVisible ? EyeOff : Eye;

  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
      <div className="relative">
        <input
          type={isVisible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          onFocus={onFocus}
          className={inputClassName}
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setIsVisible((prev) => !prev)}
          className={buttonClassName}
          aria-label={isVisible ? `Sembunyikan ${label}` : `Lihat ${label}`}
          aria-pressed={isVisible}
        >
          <ToggleIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function LoginScreen({ onLogin, isAuthenticating, errorMessage, audienceLabel = 'pengguna', appTitle = 'Subang Transisi Care' }) {
  const [rememberedUsernames, setRememberedUsernames] = useState(() => readRememberedUsernames());
  const [credentials, setCredentials] = useState(() => ({ username: readRememberedUsernames()[0] || '', password: '' }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    rememberUsername(credentials.username);
    setRememberedUsernames(readRememberedUsernames());
    await onLogin(credentials);
  };

  const handleFieldFocus = (event) => {
    scrollFieldIntoView(event);
  };

  return (
    <div
      className="min-h-[100dvh] overflow-y-auto bg-[radial-gradient(circle_at_top_left,_rgba(13,148,136,0.18),_transparent_28%),linear-gradient(180deg,_#f8fafc_0%,_#e2e8f0_100%)] px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-[calc(env(safe-area-inset-top,0px)+1rem)] sm:p-6"
      style={mobileScrollStyle}
    >
      <div className="mx-auto flex w-full max-w-5xl items-stretch rounded-[2rem] border border-white/60 bg-white/80 shadow-2xl backdrop-blur-sm overflow-visible lg:grid lg:min-h-[calc(100dvh-env(safe-area-inset-top,0px)-2rem)] lg:grid-cols-[1.15fr_0.85fr] lg:overflow-hidden">
        <div className="hidden lg:block p-10 lg:p-12 bg-gradient-to-br from-teal-900 via-teal-700 to-cyan-600 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-15 bg-[linear-gradient(120deg,transparent_0%,rgba(255,255,255,0.4)_45%,transparent_100%)]" />
          <div className="relative">
            <div className="inline-flex items-center gap-3 bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
              <div className="bg-white text-teal-700 p-2 rounded-xl"><Activity className="w-6 h-6" /></div>
              <div>
                <p className="text-xs font-bold tracking-[0.2em] uppercase text-teal-100">MS for Health</p>
                <p className="text-lg font-black leading-none">{appTitle}</p>
              </div>
            </div>

            <div className="mt-10 max-w-xl">
              <h1 className="text-4xl lg:text-5xl font-black leading-tight tracking-tight">Koordinasi transisi pasien kini terpusat dalam satu workflow klinis.</h1>
              <p className="mt-4 text-teal-100 leading-relaxed text-sm lg:text-base">
                Masuk untuk mengakses discharge planning RS, dasbor Puskesmas, monitoring kader, manajemen mandiri pasien, dan integrasi CDSS berbasis alert.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 mt-10">
              {[
                ['CDSS Aktif', 'Alert klinis real-time'],
                ['Mesin Workflow', 'Alur antar aktor terhubung'],
                ['Log Integrasi', 'Sinkronisasi data terpantau'],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-2xl bg-white/10 border border-white/10 p-4">
                  <p className="text-xs uppercase tracking-wider text-teal-100 font-bold">{title}</p>
                  <p className="mt-2 text-sm font-medium text-white/90">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex w-full items-start bg-white/92 p-5 sm:p-8 lg:p-10 lg:items-center">
          <form onSubmit={handleSubmit} autoComplete="on" className="flex w-full flex-col space-y-5 lg:min-h-full lg:justify-center lg:space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600">Akses Aman</p>
              <h2 className="text-3xl font-black text-slate-900 mt-2">Masuk ke dasbor Subang Transisi Care</h2>
              <p className="text-sm text-slate-500 mt-2">Gunakan akun {audienceLabel} yang sudah didaftarkan. Username terakhir akan diingat, sedangkan password mengikuti autofill aman dari perangkat.</p>
            </div>

            {errorMessage && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nama pengguna</label>
                <input
                  type="text"
                  name="username"
                  value={credentials.username}
                  onChange={(event) => setCredentials((prev) => ({ ...prev, username: event.target.value }))}
                  onFocus={handleFieldFocus}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  list="stc-login-username-history"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                  placeholder="Masukkan nama pengguna"
                  required
                />
                {rememberedUsernames.length > 0 ? (
                  <datalist id="stc-login-username-history">
                    {rememberedUsernames.map((username) => <option key={username} value={username} />)}
                  </datalist>
                ) : null}
              </div>
              <PasswordField
                label="Password"
                name="password"
                value={credentials.password}
                onChange={(event) => setCredentials((prev) => ({ ...prev, password: event.target.value }))}
                onFocus={handleFieldFocus}
                autoComplete="current-password"
                inputClassName="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                buttonClassName="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none"
                placeholder="Masukkan password"
                required
              />
            </div>

            <div className="pt-2 lg:mt-auto">
              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:bg-teal-300 text-white font-bold py-3.5 px-4 transition-colors shadow-lg shadow-teal-600/20"
              >
                {isAuthenticating ? 'Memverifikasi akun...' : 'Masuk ke Sistem'}
              </button>
              <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
                Dengan melanjutkan, Anda menyatakan telah membaca{' '}
                <a href="/privacy-policy.html" target="_blank" rel="noreferrer" className="font-bold text-teal-700 underline decoration-teal-300 underline-offset-2">
                  Kebijakan Privasi
                </a>
                {' '}STC yang dapat diakses publik.
              </p>
              <div className="mt-3 flex items-center justify-center flex-wrap gap-2">
                <a href="/manual-book.html" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 border border-teal-300 rounded-lg px-3 py-1.5 hover:bg-teal-50 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                  Manual Book
                </a>
                <a href="/sop-stc.html" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 border border-indigo-300 rounded-lg px-3 py-1.5 hover:bg-indigo-50 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  SOP STC
                </a>
                <a href="/konseptual-stc.html" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-violet-700 border border-violet-300 rounded-lg px-3 py-1.5 hover:bg-violet-50 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
                  Konseptual STC
                </a>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function ForcePasswordChangeScreen({ user, onSubmit, isSubmitting, errorMessage }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.newPassword !== form.confirmPassword) {
      setLocalError('Konfirmasi password baru tidak cocok');
      return;
    }

    setLocalError('');
    await onSubmit({ currentPassword: form.currentPassword, newPassword: form.newPassword });
  };

  const handleFieldFocus = (event) => {
    scrollFieldIntoView(event);
  };

  return (
    <div
      className="min-h-[100dvh] overflow-y-auto bg-[radial-gradient(circle_at_top_right,_rgba(245,158,11,0.18),_transparent_28%),linear-gradient(180deg,_#fff7ed_0%,_#fffbeb_100%)] px-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] pt-[calc(env(safe-area-inset-top,0px)+1rem)] sm:p-6"
      style={mobileScrollStyle}
    >
      <div className="mx-auto flex w-full max-w-3xl items-stretch overflow-visible rounded-[2rem] border border-amber-100 bg-white shadow-2xl lg:grid lg:min-h-[calc(100dvh-env(safe-area-inset-top,0px)-2rem)] lg:grid-cols-[1fr_0.95fr] lg:overflow-hidden">
        <div className="hidden lg:block p-10 bg-gradient-to-br from-amber-600 via-orange-500 to-amber-400 text-white">
          <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="mt-8 text-4xl font-black tracking-tight leading-tight">Password sementara terdeteksi.</h1>
          <p className="mt-4 text-amber-50 leading-relaxed text-sm">
            Akun {user?.displayName || user?.username} wajib mengganti password sebelum dapat mengakses modul STC. Ini mencegah akun hasil reset admin tetap memakai kredensial sementara.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full flex-col space-y-5 bg-white/95 p-5 sm:p-8 lg:min-h-full lg:justify-center lg:p-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">Password Update</p>
            <h2 className="text-3xl font-black text-slate-900 mt-2">Buat password baru</h2>
            <p className="text-sm text-slate-500 mt-2">Minimal 8 karakter. Setelah berhasil, sesi login akan diperbarui otomatis.</p>
          </div>

          {(errorMessage || localError) && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {localError || errorMessage}
            </div>
          )}

          <PasswordField
            label="Password Saat Ini"
            value={form.currentPassword}
            onChange={(event) => setForm((prev) => ({ ...prev, currentPassword: event.target.value }))}
            onFocus={handleFieldFocus}
            inputClassName="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 outline-none focus:border-amber-500 focus:bg-white"
            buttonClassName="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none"
            required
          />

          <PasswordField
            label="Password Baru"
            value={form.newPassword}
            onChange={(event) => setForm((prev) => ({ ...prev, newPassword: event.target.value }))}
            onFocus={handleFieldFocus}
            inputClassName="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 outline-none focus:border-amber-500 focus:bg-white"
            buttonClassName="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none"
            minLength={8}
            required
          />

          <PasswordField
            label="Konfirmasi Password Baru"
            value={form.confirmPassword}
            onChange={(event) => setForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
            onFocus={handleFieldFocus}
            inputClassName="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 outline-none focus:border-amber-500 focus:bg-white"
            buttonClassName="absolute inset-y-0 right-0 flex items-center px-4 text-slate-400 transition-colors hover:text-slate-600 focus:outline-none"
            minLength={8}
            required
          />

          <div className="pt-2 lg:mt-auto">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:bg-amber-300 text-white font-bold py-3.5 px-4 transition-colors shadow-lg shadow-amber-500/20"
            >
              {isSubmitting ? 'Memperbarui password...' : 'Simpan Password Baru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}