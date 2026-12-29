import { useEffect, useState } from 'react';
import { LogoSize } from '../types/portal';

interface BrandMarkProps {
  logoDataUrl?: string;
  companyName: string;
  size?: LogoSize;
  fitContainer?: boolean;
  inlineHero?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<LogoSize, string> = {
  compact: 'h-16 w-16 sm:h-20 sm:w-20',
  medium: 'h-20 w-20 sm:h-24 sm:w-24',
  large: 'h-24 w-24 sm:h-28 sm:w-28',
  xlarge: 'h-28 w-28 sm:h-32 sm:w-32',
};

const INLINE_HERO_UPLOADED_CLASSES: Record<LogoSize, string> = {
  compact: 'h-16 sm:h-20 max-w-[240px]',
  medium: 'h-20 sm:h-24 max-w-[320px]',
  large: 'h-24 sm:h-28 xl:h-32 max-w-[380px]',
  xlarge: 'h-28 sm:h-32 xl:h-36 max-w-[440px]',
};

const UPLOADED_HEIGHT_CLASSES: Record<LogoSize, string> = {
  compact: 'h-20 sm:h-24 max-w-[320px]',
  medium: 'h-28 sm:h-36 max-w-[460px]',
  large: 'h-36 sm:h-48 md:h-56 max-w-[min(90vw,680px)]',
  xlarge: 'h-48 sm:h-60 md:h-72 max-w-[min(94vw,860px)]',
};

export function BrandMark({
  logoDataUrl,
  companyName,
  size = 'large',
  fitContainer = false,
  inlineHero = false,
  className = '',
}: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoDataUrl]);

  if (logoDataUrl && !imgFailed) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <img
          src={logoDataUrl}
          alt={`Logomarca ${companyName}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={
            fitContainer
              ? 'max-h-40 w-auto max-w-full object-contain rounded-xl drop-shadow-[0_10px_28px_rgba(37,99,235,0.28)]'
              : inlineHero
                ? `${INLINE_HERO_UPLOADED_CLASSES[size]} w-auto object-contain rounded-xl drop-shadow-[0_10px_30px_rgba(37,99,235,0.34)]`
                : `${UPLOADED_HEIGHT_CLASSES[size]} w-auto object-contain rounded-xl drop-shadow-[0_14px_38px_rgba(37,99,235,0.34)]`
          }
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl bg-[#0D1320] dark:bg-[#0E1525] border border-slate-200/80 dark:border-white/15 shadow-[0_16px_42px_-16px_rgba(37,99,235,0.45)] shrink-0 ${
        fitContainer ? 'h-28 w-28' : SIZE_CLASSES[size]
      } ${className}`}
      aria-label={`Logomarca ${companyName}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[62%] h-[62%]"
        aria-hidden="true"
      >
        <path
          d="M10 14H54L48 24H22V30H42L36 40H22V54H10V14Z"
          fill="url(#ftr-cobalt)"
        />
        <path
          d="M36 40L52 24H60L44 40L54 54H42L32 40H36Z"
          fill="#FFFFFF"
          fillOpacity="0.92"
        />
        <rect x="44" y="14" width="10" height="6" rx="1.5" fill="#60A5FA" />
        <defs>
          <linearGradient
            id="ftr-cobalt"
            x1="10"
            y1="14"
            x2="48"
            y2="54"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#3B82F6" />
            <stop offset="1" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
