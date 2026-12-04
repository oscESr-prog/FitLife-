import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import { isDemoModeEnabled, isSupabaseConfigured } from '../../api/supabaseClient';
import { useAuthStore } from '../../stores/useAuthStore';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { PlayStoreComingSoonBadge } from '../blog/FitLifePromoSection';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from || '/app/resumen';

  const profile = useAuthStore((s) => s.profile);
  const signIn = useAuthStore((s) => s.signIn);
  const enterDemoMode = useAuthStore((s) => s.enterDemoMode);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const emailId = useId();
  const passwordId = useId();
  const emailErrId = useId();
  const passwordErrId = useId();

  useEffect(() => {
    document.title = 'Iniciar Sesión | FitLife+';
  }, []);

  useEffect(() => {
    if (profile) {
      navigate(fromPath, { replace: true });
    }
  }, [profile, navigate, fromPath]);

  const validateEmail = (value: string): string => {
    const trimmed = value.trim();
    if (!trimmed) return 'Ingresa el correo electrónico de tu cuenta FitLife+.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Ingresa un formato de correo electrónico válido.';
    }
    return '';
  };

  const validatePassword = (value: string): string => {
    if (!value) return 'Ingresa tu contraseña de FitLife+.';
    if (value.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError('');

    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailError(eErr);
    setPasswordError(pErr);

    if (eErr) {
      emailRef.current?.focus();
      return;
    }
    if (pErr) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(fromPath, { replace: true });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Error al iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  const configured = isSupabaseConfigured();
  const demoAllowed = isDemoModeEnabled();

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--fl-bg)] text-[var(--fl-text-primary)]">
      <header className="max-w-5xl w-full mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] no-underline"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver a Inicio</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md fl-card p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <img
              src="/fitlife-logo.png"
              alt="Logotipo de FitLife+"
              width={56}
              height={56}
              className="w-14 h-14 mx-auto rounded-2xl bg-black p-1.5 border border-[var(--fl-border)]"
            />
            <h1 className="text-2xl font-extrabold tracking-tight m-0">
              Inicia sesión en FitLife<span className="text-[var(--fl-carbs)]">+</span>
            </h1>
            <p className="text-sm text-[var(--fl-text-secondary)] m-0">
              Usa exactamente el mismo correo y contraseña de tu cuenta <strong>FitLife+</strong>.
            </p>
          </div>

          {!configured && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-[var(--fl-surface-elevated)] border border-[var(--fl-border)] text-xs text-[var(--fl-text-secondary)] space-y-1"
            >
              <p className="font-bold text-[var(--fl-text-primary)] m-0">
                Configura las credenciales de Supabase para cuentas reales
              </p>
              <p className="m-0">
                Agrega <code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> en{' '}
                <code>web/.env</code> apuntando a tu proyecto real de FitLife+.
              </p>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-[var(--fl-danger)]/40 bg-[var(--fl-danger)]/10 text-sm text-[var(--fl-danger)] flex items-start gap-2.5"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <form method="post" noValidate onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor={emailId}
                className="block text-sm font-semibold text-[var(--fl-text-primary)]"
              >
                Correo electrónico <span aria-hidden="true">*</span>
              </label>
              <div className="relative flex items-center">
                <Mail
                  size={17}
                  aria-hidden="true"
                  className="absolute start-3.5 text-[var(--fl-text-muted)] pointer-events-none"
                />
                <input
                  ref={emailRef}
                  id={emailId}
                  name="email"
                  type="email"
                  required
                  value={email}
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  aria-invalid={Boolean(emailError)}
                  aria-describedby={emailError ? emailErrId : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  onBlur={() => setEmailError(validateEmail(email))}
                  placeholder="tu-correo@ejemplo.com"
                  className="w-full ps-10 pe-4 py-3 min-h-12 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-[var(--fl-text-primary)]"
                />
              </div>
              {emailError && (
                <p id={emailErrId} className="text-xs font-medium text-[var(--fl-danger)] m-0">
                  {emailError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor={passwordId}
                className="block text-sm font-semibold text-[var(--fl-text-primary)]"
              >
                Contraseña <span aria-hidden="true">*</span>
              </label>
              <div className="relative flex items-center">
                <Lock
                  size={17}
                  aria-hidden="true"
                  className="absolute start-3.5 text-[var(--fl-text-muted)] pointer-events-none"
                />
                <input
                  ref={passwordRef}
                  id={passwordId}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? passwordErrId : undefined}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  onBlur={() => setPasswordError(validatePassword(password))}
                  placeholder="Tu contraseña de FitLife+"
                  className="w-full ps-10 pe-12 py-3 min-h-12 rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface-elevated)] text-[var(--fl-text-primary)]"
                />
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute end-2 inline-flex items-center justify-center w-9 h-9 rounded-lg text-[var(--fl-text-secondary)] hover:text-[var(--fl-text-primary)] cursor-pointer bg-transparent border-0"
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              {passwordError && (
                <p id={passwordErrId} className="text-xs font-medium text-[var(--fl-danger)] m-0">
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="fl-btn-primary w-full py-3.5 min-h-12 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                  <span>Conectando con FitLife+...</span>
                </>
              ) : (
                <span>Iniciar Sesión</span>
              )}
            </button>
          </form>

          {demoAllowed && (
            <>
              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-[var(--fl-border)]" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-[var(--fl-surface)] px-3 text-xs text-[var(--fl-text-muted)]">
                    entorno de pruebas (VITE_ENABLE_DEMO)
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  enterDemoMode();
                  navigate('/app/resumen', { replace: true });
                }}
                className="fl-btn-secondary w-full py-3 min-h-12 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles size={16} className="text-[var(--fl-carbs)]" aria-hidden="true" />
                <span>Entrar en Modo Pruebas Local</span>
              </button>
            </>
          )}

          <div className="pt-3 border-t border-[var(--fl-border)] flex justify-center">
            <PlayStoreComingSoonBadge className="w-full" />
          </div>
        </div>
      </main>
    </div>
  );
};
