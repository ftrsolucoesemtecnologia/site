import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Pencil, X } from 'lucide-react';
import { ProductSystem } from '../types/portal';
import { extractDisplayHost, normalizeUrl } from '../data/defaults';
import { SystemPreview } from './SystemPreview';

interface PreviewModalProps {
  system: ProductSystem | null;
  companyName: string;
  presentationMode: boolean;
  onClose: () => void;
  onEdit: (systemId: string) => void;
}

export function PreviewModal({
  system,
  companyName,
  presentationMode,
  onClose,
  onEdit,
}: PreviewModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!system) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [system, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [system?.id]);

  if (!system) return null;

  const safeUrl = normalizeUrl(system.url);
  const displayHost = extractDisplayHost(system.url);

  const handleCopy = async () => {
    if (!safeUrl) return;
    try {
      await navigator.clipboard.writeText(safeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#05080F]/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-2xl bg-white dark:bg-[#0E1422] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{companyName}</span>
              <span aria-hidden="true">·</span>
              <span>{system.segment}</span>
            </div>
            <h2
              id="preview-modal-title"
              className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5 truncate"
            >
              {system.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar prévia"
            className="h-10 w-10 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto panel-scroll bg-slate-50 dark:bg-[#090D16] p-4 sm:p-6">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10">
            <SystemPreview system={system} companyName={companyName} expanded />
          </div>
          {system.description && (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
              {system.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0E1422]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate max-w-[280px] sm:max-w-[420px]">
              {displayHost || 'Nenhum link configurado'}
            </span>
            {safeUrl && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar link</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!presentationMode && (
              <button
                type="button"
                onClick={() => {
                  const id = system.id;
                  onClose();
                  onEdit(id);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
                <span>Editar</span>
              </button>
            )}

            {safeUrl ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>Abrir sistema</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const id = system.id;
                  onClose();
                  onEdit(id);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Definir link agora</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
