import { ArrowUpRight, Maximize2, Pencil } from 'lucide-react';
import { ProductSystem } from '../types/portal';
import { extractDisplayHost, normalizeUrl } from '../data/defaults';
import { SystemPreview } from './SystemPreview';

interface ProductCardProps {
  system: ProductSystem;
  index: number;
  companyName: string;
  presentationMode: boolean;
  onEdit: (systemId: string) => void;
  onPreview: (systemId: string) => void;
}

export function ProductCard({
  system,
  index,
  companyName,
  presentationMode,
  onEdit,
  onPreview,
}: ProductCardProps) {
  const safeUrl = normalizeUrl(system.url);
  const displayHost = extractDisplayHost(system.url);
  const indexLabel = String(index + 1).padStart(2, '0');

  const cardInner = (
    <div className="flex flex-col h-full">
      <div className="relative">
        <SystemPreview system={system} companyName={companyName} />
      </div>

      <div className="flex flex-col flex-1 p-6 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">{indexLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{system.segment || 'Sistema'}</span>
            {system.isPinned && (
              <>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">Principal</span>
              </>
            )}
          </div>

          <h3 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
            {system.name}
          </h3>

          {system.description && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
              {system.description}
            </p>
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center justify-between gap-3">
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
            {displayHost || 'Configurar endereço'}
          </span>

          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA] whitespace-nowrap shrink-0 transition-transform duration-200 ease-settle group-hover:translate-x-0.5">
            <span>{safeUrl ? 'Abrir sistema' : 'Definir link'}</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <article className="group relative flex flex-col h-full rounded-2xl bg-white dark:bg-[#0F1523] border border-slate-200 dark:border-white/[0.09] transition-all duration-200 ease-settle hover:-translate-y-1 hover:border-[#2563EB]/60 dark:hover:border-[#3B82F6]/60 hover:shadow-[0_18px_40px_-18px_rgba(37,99,235,0.28)]">
      {/* Floating quick action affordances */}
      <div className="absolute top-10 right-3 z-20 flex items-center gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onPreview(system.id);
          }}
          aria-label={`Ampliar prévia de ${system.name}`}
          title="Ampliar prévia"
          className="h-9 w-9 rounded-lg bg-[#090D16]/85 hover:bg-[#090D16] text-white border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
        </button>

        {!presentationMode && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onEdit(system.id);
            }}
            aria-label={`Configurar ${system.name}`}
            title="Editar produto"
            className="h-9 w-9 rounded-lg bg-[#090D16]/85 hover:bg-[#2563EB] text-white border border-white/15 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {safeUrl ? (
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col flex-1 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#070A10]"
        >
          {cardInner}
        </a>
      ) : (
        <button
          type="button"
          onClick={() => onEdit(system.id)}
          className="flex flex-col flex-1 text-left rounded-2xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#070A10]"
        >
          {cardInner}
        </button>
      )}
    </article>
  );
}
