import { ArrowUpRight, Eye } from 'lucide-react';
import { ProductSystem } from '../types/portal';
import { extractDisplayHost, normalizeUrl } from '../data/defaults';
import { SystemPreview } from './SystemPreview';

interface ProductCardProps {
  system: ProductSystem;
  index: number;
  companyName: string;
  compact?: boolean;
  onPreview: (systemId: string) => void;
}

export function ProductCard({
  system,
  index,
  companyName,
  compact = true,
  onPreview,
}: ProductCardProps) {
  const safeUrl = normalizeUrl(system.url);
  const displayHost = extractDisplayHost(system.url);
  const indexLabel = String(index + 1).padStart(2, '0');

  return (
    <article className="group relative flex flex-col h-full min-h-0 rounded-2xl bg-white dark:bg-[#0F1523] border border-slate-200 dark:border-white/[0.09] transition-all duration-200 ease-settle hover:-translate-y-0.5 hover:border-[#2563EB]/60 dark:hover:border-[#3B82F6]/60 hover:shadow-[0_14px_34px_-16px_rgba(37,99,235,0.3)] overflow-hidden">
      <button
        type="button"
        onClick={() => onPreview(system.id)}
        className="flex flex-col flex-1 min-h-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3B82F6]"
      >
        <div className={`relative w-full overflow-hidden ${compact ? 'flex-1 min-h-[140px]' : ''}`}>
          <SystemPreview system={system} companyName={companyName} fill={compact} />
        </div>

        <div className={`flex flex-col shrink-0 ${compact ? 'px-5 py-3.5 gap-2' : 'p-6 gap-3'}`}>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">{indexLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{system.segment || 'Solução'}</span>
            </div>

            <h3
              className={`font-display font-bold tracking-tight text-slate-900 dark:text-white leading-snug truncate ${
                compact ? 'text-lg lg:text-xl' : 'text-2xl'
              }`}
            >
              {system.name}
            </h3>

            {system.description && (
              <p
                className={`text-slate-600 dark:text-slate-400 leading-snug ${
                  compact ? 'text-xs line-clamp-1' : 'text-sm line-clamp-2'
                }`}
              >
                {system.description}
              </p>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {displayHost || 'Ver detalhes'}
            </span>

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap shrink-0 transition-transform duration-200 ease-settle group-hover:translate-x-0.5">
              {safeUrl ? (
                <>
                  <span>Conhecer</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>Visualizar</span>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              )}
            </span>
          </div>
        </div>
      </button>
    </article>
  );
}
