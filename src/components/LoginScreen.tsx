import { useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { LogoSize } from '../types/portal';

const HERO_BACKDROP_URL = '/src/assets/images/ftr_hero_backdrop_1798499067136.jpg';

interface LoginScreenProps {
  companyName: string;
  tagline: string;
  logoDataUrl?: string;
  logoSize: LogoSize;
  loading: boolean;
  errorMessage: string | null;
  onGoogleLogin: () => Promise<void>;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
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

export function LoginScreen({
  companyName,
  tagline,
  logoDataUrl,
  logoSize,
  loading,
  errorMessage,
  onGoogleLogin,
}: LoginScreenProps) {
  const [backdropFailed, setBackdropFailed] = useState(false);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-hidden bg-[#F4F6FA] dark:bg-[#070A10] text-slate-900 dark:text-white">
      {!backdropFailed && (
        <img
          src={HERO_BACKDROP_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBackdropFailed(true)}
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-15 dark:opacity-40"
        />
      )}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F4F6FA]/70 via-[#F4F6FA]/85 to-[#F4F6FA] dark:from-[#070A10]/60 dark:via-[#070A10]/78 dark:to-[#070A10]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 45% at 50% 20%, rgba(37,99,235,0.24), transparent 72%)',
        }}
      />

      <main className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
        <div className="relative mb-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 rounded-full bg-[#2563EB]/25 blur-3xl -z-10"
          />
          <BrandMark
            logoDataUrl={logoDataUrl}
            companyName={companyName}
            size={logoSize === 'xlarge' ? 'large' : logoSize}
          />
        </div>

        <h1 className="hero-headline font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
          {companyName}
        </h1>
        <p className="mt-2 font-display text-lg font-medium text-[#2563EB] dark:text-[#60A5FA]">
          {tagline}
        </p>

        <div className="mt-9 w-full rounded-2xl bg-white/95 dark:bg-[#0F1523]/92 border border-slate-200 dark:border-white/10 shadow-[0_24px_60px_-24px_rgba(7,10,16,0.65)] backdrop-blur-md p-7 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Acesso ao painel
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Entre com sua conta Google autorizada.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl px-4 py-3 text-left text-xs leading-relaxed bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void onGoogleLogin()}
            className="w-full h-12 px-5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 shadow-sm font-semibold text-sm flex items-center justify-center gap-3 transition-all duration-150 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0F1523]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" aria-hidden="true" />
                <span>Verificando acesso...</span>
              </>
            ) : (
              <>
                <GoogleIcon />
                <span>Continuar com Google</span>
              </>
            )}
          </button>

          <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Acesso exclusivo da conta autorizada</span>
          </div>
        </div>
      </main>
    </div>
  );
}
