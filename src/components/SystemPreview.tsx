import { useEffect, useRef, useState } from 'react';
import { Globe, Lock, RefreshCw } from 'lucide-react';
import { ProductSystem } from '../types/portal';
import { buildThumbnailUrl, extractDisplayHost, normalizeUrl } from '../data/defaults';

interface SystemPreviewProps {
  system: ProductSystem;
  companyName: string;
  expanded?: boolean;
  fill?: boolean;
}

const IFRAME_BASE_WIDTH = 1280;
const IFRAME_BASE_HEIGHT = 800;

function LoginUiMockup({
  system,
  companyName,
}: {
  system: ProductSystem;
  companyName: string;
}) {
  const shortHost = extractDisplayHost(system.url) || `${system.id}.ftrtecnologia.com.br`;

  if (system.mockupVariant === 'slate-grid') {
    return (
      <div className="relative w-full h-full bg-[#0C1220] text-white overflow-hidden select-none">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(59,130,246,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(59,130,246,0.22) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#2563EB]/20 via-transparent to-[#070A10]/90" />

        <div className="relative z-10 h-full grid grid-cols-12 items-center px-6 py-5 gap-4">
          <div className="col-span-6 flex flex-col justify-center pr-2">
            <div className="text-[10px] font-medium text-blue-300/90 tracking-wide mb-2 truncate">
              {companyName}
            </div>
            <div className="font-display font-bold text-[clamp(14px,1.4vw,20px)] leading-tight text-white line-clamp-2">
              {system.name}
            </div>
            <div className="mt-1.5 text-[10px] text-slate-300/80 line-clamp-2">
              {system.segment}
            </div>
            <div className="mt-4 flex items-center gap-3 text-[9px] text-slate-400">
              <span>Acesso restrito</span>
              <span aria-hidden="true">·</span>
              <span>Ambiente seguro</span>
            </div>
          </div>

          <div className="col-span-6 flex justify-end">
            <div className="w-full max-w-[180px] rounded-xl bg-[#131C31]/95 border border-white/10 p-3.5 shadow-xl">
              <div className="text-[11px] font-semibold text-white mb-2.5">
                Entrar no sistema
              </div>
              <div className="space-y-2">
                <div>
                  <div className="text-[8px] text-slate-400 mb-1">Usuário ou e-mail</div>
                  <div className="h-5 rounded-md bg-[#0A101D] border border-white/10 flex items-center px-2">
                    <span className="w-20 h-1.5 rounded-full bg-slate-600/80" />
                  </div>
                </div>
                <div>
                  <div className="text-[8px] text-slate-400 mb-1">Senha</div>
                  <div className="h-5 rounded-md bg-[#0A101D] border border-white/10 flex items-center px-2">
                    <span className="w-12 h-1.5 rounded-full bg-slate-600/80" />
                  </div>
                </div>
                <div className="pt-1">
                  <div className="h-6 rounded-md bg-[#2563EB] flex items-center justify-center text-[9px] font-semibold text-white">
                    Acessar
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (system.mockupVariant === 'clean-light') {
    return (
      <div className="relative w-full h-full bg-[#EEF2F7] text-slate-900 overflow-hidden select-none">
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 22%, rgba(37,99,235,0.18), transparent 46%), radial-gradient(circle at 86% 80%, rgba(15,23,42,0.08), transparent 44%)',
          }}
        />
        <div className="relative z-10 h-full flex items-center justify-center p-5">
          <div className="w-full max-w-[330px] h-[82%] max-h-[210px] rounded-xl bg-white border border-slate-200/90 shadow-lg overflow-hidden grid grid-cols-12">
            <div className="col-span-5 bg-[#1E3A8A] relative p-3.5 flex flex-col justify-between overflow-hidden">
              <div
                className="absolute -bottom-6 -right-6 w-24 h-24 rounded-full border-[14px] border-blue-400/25"
                aria-hidden="true"
              />
              <div
                className="absolute -top-6 -left-6 w-20 h-20 rounded-lg rotate-12 bg-blue-400/15"
                aria-hidden="true"
              />
              <div className="relative z-10 text-[9px] font-medium text-blue-100/90 truncate">
                {companyName}
              </div>
              <div className="relative z-10">
                <div className="font-display font-bold text-[12px] leading-snug text-white line-clamp-2">
                  {system.name}
                </div>
                <div className="text-[8.5px] text-blue-100/80 mt-0.5 truncate">
                  {system.segment}
                </div>
              </div>
            </div>

            <div className="col-span-7 p-4 flex flex-col justify-center">
              <div className="text-[11px] font-bold text-slate-900 mb-0.5">
                Acesso ao portal
              </div>
              <div className="text-[8px] text-slate-500 mb-2.5 truncate">
                {shortHost}
              </div>
              <div className="space-y-1.5">
                <div className="h-5 rounded bg-slate-50 border border-slate-200 flex items-center px-2">
                  <span className="w-20 h-1.5 rounded-full bg-slate-300" />
                </div>
                <div className="h-5 rounded bg-slate-50 border border-slate-200 flex items-center px-2">
                  <span className="w-12 h-1.5 rounded-full bg-slate-300" />
                </div>
                <div className="pt-1">
                  <div className="h-5.5 rounded bg-[#1E40AF] flex items-center justify-center text-[8.5px] font-semibold text-white">
                    Entrar
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full grid grid-cols-12 overflow-hidden select-none bg-white">
      <div className="col-span-5 relative bg-[#0B1221] text-white p-5 flex flex-col justify-between overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 15%, rgba(59,130,246,0.45), transparent 55%)',
          }}
        />
        <div className="relative z-10 text-[9.5px] font-semibold tracking-wide text-blue-300 truncate">
          {companyName}
        </div>
        <div className="relative z-10">
          <div className="font-display font-bold text-[clamp(12px,1.2vw,16px)] leading-tight text-white line-clamp-2">
            {system.name}
          </div>
          <div className="mt-1.5 text-[9px] text-slate-300/85 line-clamp-2">
            {system.segment}
          </div>
        </div>
        <div className="relative z-10 h-0.5 w-10 bg-blue-500 rounded-full" />
      </div>

      <div className="col-span-7 bg-[#F8FAFC] p-5 flex flex-col justify-center">
        <div className="max-w-[190px] w-full mx-auto">
          <div className="text-[12px] font-bold text-slate-900">Bem-vindo</div>
          <div className="text-[8.5px] text-slate-500 mb-3">
            Informe suas credenciais
          </div>
          <div className="space-y-2">
            <div>
              <div className="text-[8px] font-medium text-slate-600 mb-0.5">E-mail</div>
              <div className="h-5.5 rounded-md bg-white border border-slate-300/90 flex items-center px-2">
                <span className="w-20 h-1.5 rounded-full bg-slate-300" />
              </div>
            </div>
            <div>
              <div className="text-[8px] font-medium text-slate-600 mb-0.5">Senha</div>
              <div className="h-5.5 rounded-md bg-white border border-slate-300/90 flex items-center px-2">
                <span className="w-14 h-1.5 rounded-full bg-slate-300" />
              </div>
            </div>
            <div className="pt-1">
              <div className="h-6 rounded-md bg-[#2563EB] flex items-center justify-center text-[9px] font-semibold text-white">
                Entrar
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SystemPreview({
  system,
  companyName,
  expanded = false,
  fill = false,
}: SystemPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.32);
  const [thumbStatus, setThumbStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  const normalizedUrl = normalizeUrl(system.url);
  const previewSourceUrl = normalizeUrl(system.previewUrl?.trim() || system.url);
  const displayHost = extractDisplayHost(system.url || system.previewUrl || '');
  const thumbnailUrl = previewSourceUrl
    ? buildThumbnailUrl(previewSourceUrl, system.previewSeed)
    : '';

  useEffect(() => {
    setThumbStatus('loading');
  }, [thumbnailUrl, system.previewMode]);

  useEffect(() => {
    if (system.previewMode !== 'iframe' || !containerRef.current) return;
    const node = containerRef.current;
    const updateScale = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setScale(
          Math.min(rect.width / IFRAME_BASE_WIDTH, rect.height / IFRAME_BASE_HEIGHT)
        );
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(node);
    return () => observer.disconnect();
  }, [system.previewMode, previewSourceUrl]);

  const showUploaded = system.previewMode === 'upload' && Boolean(system.customImageUrl);
  const showIframe = system.previewMode === 'iframe' && Boolean(previewSourceUrl);
  const showAutoThumb =
    system.previewMode === 'auto' && Boolean(thumbnailUrl) && thumbStatus !== 'error';

  return (
    <div className="flex flex-col w-full h-full overflow-hidden rounded-t-[15px] bg-slate-100 dark:bg-[#0B111E]">
      {/* Subtle browser chrome header */}
      <div className="h-7 px-3 flex items-center justify-between gap-2 bg-slate-100 dark:bg-[#0E1422] border-b border-slate-200 dark:border-white/[0.08] shrink-0">
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
          <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-[78%] justify-center">
          {normalizedUrl ? (
            <Lock className="w-2.5 h-2.5 text-slate-400 shrink-0" aria-hidden="true" />
          ) : (
            <Globe className="w-2.5 h-2.5 text-slate-400 shrink-0" aria-hidden="true" />
          )}
          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
            {displayHost || system.name}
          </span>
        </div>

        <div className="w-8 shrink-0" aria-hidden="true" />
      </div>

      {/* Preview Viewport — object-contain keeps 100% of the login screen cleanly framed */}
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden bg-white dark:bg-[#0B111E] border-b border-slate-200/70 dark:border-white/[0.06] ${
          expanded
            ? 'aspect-[16/10]'
            : fill
              ? 'flex-1 min-h-0 h-full'
              : 'aspect-[16/10]'
        }`}
      >
        {showUploaded && system.customImageUrl ? (
          <div className="w-full h-full flex items-center justify-center p-1.5 bg-slate-50 dark:bg-[#090E19]">
            <img
              src={system.customImageUrl}
              alt={`Tela de login do ${system.name}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain object-center rounded-md transition-transform duration-300 ease-settle group-hover:scale-[1.015]"
            />
          </div>
        ) : showIframe ? (
          <div className="w-full h-full flex items-center justify-center p-1.5 bg-slate-50 dark:bg-[#090E19] overflow-hidden">
            <div
              className="relative overflow-hidden rounded-md bg-white shadow-sm"
              style={{
                width: `${IFRAME_BASE_WIDTH * scale}px`,
                height: `${IFRAME_BASE_HEIGHT * scale}px`,
              }}
            >
              <iframe
                src={previewSourceUrl}
                title={`Prévia de login — ${system.name}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin allow-forms"
                className="origin-top-left border-0 pointer-events-none select-none"
                style={{
                  width: `${IFRAME_BASE_WIDTH}px`,
                  height: `${IFRAME_BASE_HEIGHT}px`,
                  transform: `scale(${scale})`,
                }}
              />
            </div>
          </div>
        ) : showAutoThumb ? (
          <div className="relative w-full h-full flex items-center justify-center p-1.5 bg-slate-50 dark:bg-[#090E19]">
            {thumbStatus !== 'loaded' && (
              <div className="absolute inset-0">
                <LoginUiMockup system={system} companyName={companyName} />
              </div>
            )}
            <img
              key={thumbnailUrl}
              src={thumbnailUrl}
              alt={`Miniatura da tela de login do ${system.name}`}
              referrerPolicy="no-referrer"
              onLoad={() => setThumbStatus('loaded')}
              onError={() => setThumbStatus('error')}
              className={`w-full h-full object-contain object-center rounded-md transition-all duration-500 ease-settle group-hover:scale-[1.015] ${
                thumbStatus === 'loaded' ? 'opacity-100' : 'opacity-0'
              }`}
            />
            {thumbStatus === 'loading' && (
              <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/75 text-white text-[10px] font-medium backdrop-blur-sm">
                <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
                <span>Carregando prévia</span>
              </div>
            )}
          </div>
        ) : (
          <div className="w-full h-full transition-transform duration-300 ease-settle group-hover:scale-[1.015]">
            <LoginUiMockup system={system} companyName={companyName} />
          </div>
        )}
      </div>
    </div>
  );
}
