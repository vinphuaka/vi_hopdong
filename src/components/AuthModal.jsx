import React, { useEffect, useRef, useState } from 'react';
import { X, Lock, Mail, User as UserIcon, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { authApi, extractApiError } from '../services/api';
import { signInWithGoogleFirebase, formatFirebaseAuthError } from '../services/firebase';

function GoogleLogoIcon() {
  return (
    <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // Chế độ biểu mẫu: 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const emailRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setShowPassword(false);
    const timer = setTimeout(() => emailRef.current?.focus(), 60);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const { idToken } = await signInWithGoogleFirebase();
      const data = await authApi.googleLogin(idToken);
      onAuthSuccess(data);
    } catch (err) {
      if (err?.response) {
        setError(extractApiError(err, 'Không thể xác thực tài khoản Google với máy chủ.'));
      } else {
        setError(formatFirebaseAuthError(err));
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'login'
          ? await authApi.login({ email: email.trim(), password })
          : await authApi.register({
              email: email.trim(),
              password,
              full_name: fullName.trim(),
            });
      onAuthSuccess(data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể xác thực tài khoản.'));
    } finally {
      setLoading(false);
    }
  };

  const busy = loading || googleLoading;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#CBD5E1] bg-white shadow-xl">
        {/* Phần đầu Modal */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo-mark.png"
              alt="VI HOPDONG"
              width="36"
              height="36"
              className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-[#FF751F]/25"
            />
            <h2 id="auth-modal-title" className="font-serif text-lg font-bold text-[#0F172A]">
              {mode === 'login' ? 'Đăng nhập VI HOPDONG' : 'Tạo tài khoản'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 pt-5 space-y-4">
          {/* Đăng nhập Google qua Firebase */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#CBD5E1] bg-white py-2.5 text-sm font-semibold text-[#0F172A] shadow-2xs transition-colors hover:bg-[#F8FAFC] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]"
          >
            {googleLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#FF751F]" aria-hidden="true" />
                <span>Đang kết nối Google…</span>
              </>
            ) : (
              <>
                <GoogleLogoIcon />
                <span>Tiếp tục với Google</span>
              </>
            )}
          </button>

          {/* Đường phân cách */}
          <div className="relative flex items-center">
            <div className="flex-1 border-t border-[#E2E8F0]" />
            <span className="px-3 text-[11px] font-medium text-[#94A3B8]">hoặc dùng email</span>
            <div className="flex-1 border-t border-[#E2E8F0]" />
          </div>

          {/* Bộ chuyển chế độ đăng nhập / đăng ký */}
          <div className="grid grid-cols-2 rounded-lg bg-[#F1F5F9] p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Đăng ký
            </button>
          </div>
        </div>

        {/* Biểu mẫu đăng nhập bằng Email / Mật khẩu */}
        <form onSubmit={handleSubmit} className="space-y-3.5 px-6 pt-4 pb-6">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {mode === 'register' ? (
            <div>
              <label htmlFor="auth-fullname" className="mb-1 block text-xs font-semibold text-[#334155]">
                Họ và tên
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" aria-hidden="true" />
                <input
                  id="auth-fullname"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn An…"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
                />
              </div>
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-[#334155]">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <input
                ref={emailRef}
                id="auth-email"
                name="email"
                type="email"
                required
                spellCheck={false}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.vn…"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-semibold text-[#334155]">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự…"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#FF751F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]/25"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF751F]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Đang xử lý…</span>
              </>
            ) : (
              <span>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
