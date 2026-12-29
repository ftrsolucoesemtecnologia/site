import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Download,
  ImagePlus,
  LogOut,
  Moon,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  LogoSize,
  MockupVariant,
  PortalConfig,
  PreviewMode,
  ProductSystem,
  SettingsTab,
} from '../types/portal';
import {
  MOCKUP_VARIANTS,
  compressImageFile,
  downloadConfigJson,
  normalizeUrl,
} from '../data/defaults';
import { BrandMark } from './BrandMark';

interface SettingsDrawerProps {
  isOpen: boolean;
  initialTab: SettingsTab;
  initialSystemId: string | null;
  config: PortalConfig;
  storageError: string | null;
  onClose: () => void;
  onChange: (updater: (prev: PortalConfig) => PortalConfig) => void;
  onAddSystem: () => string;
  onResetDefaults: () => void;
  onImportConfig: (imported: PortalConfig) => void;
  onSignOut: () => void;
}

const PREVIEW_MODE_OPTIONS: { value: PreviewMode; label: string }[] = [
  { value: 'auto', label: 'Automática' },
  { value: 'iframe', label: 'Iframe ao vivo' },
  { value: 'upload', label: 'Imagem enviada' },
  { value: 'mockup', label: 'Modelo visual' },
];

const LOGO_SIZE_OPTIONS: { value: LogoSize; label: string }[] = [
  { value: 'compact', label: 'Pequena' },
  { value: 'medium', label: 'Média' },
  { value: 'large', label: 'Grande' },
  { value: 'xlarge', label: 'Máxima' },
];

export function SettingsDrawer({
  isOpen,
  initialTab,
  initialSystemId,
  config,
  storageError,
  onClose,
  onChange,
  onAddSystem,
  onResetDefaults,
  onImportConfig,
  onSignOut,
}: SettingsDrawerProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [expandedId, setExpandedId] = useState<string | null>(initialSystemId);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const systemUploadRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setExpandedId(initialSystemId ?? config.systems[0]?.id ?? null);
      setConfirmDeleteId(null);
      setConfirmReset(false);
      setStatusMessage(null);
    }
  }, [isOpen, initialTab, initialSystemId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showNotice = (message: string) => {
    setStatusMessage(message);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const updateSystem = (id: string, patch: Partial<ProductSystem>) => {
    onChange((prev) => ({
      ...prev,
      systems: prev.systems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const moveSystem = (id: string, direction: -1 | 1) => {
    onChange((prev) => {
      const idx = prev.systems.findIndex((s) => s.id === id);
      const nextIdx = idx + direction;
      if (idx < 0 || nextIdx < 0 || nextIdx >= prev.systems.length) return prev;
      const copy = [...prev.systems];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return { ...prev, systems: copy };
    });
  };

  const removeSystem = (id: string) => {
    onChange((prev) => {
      if (prev.systems.length <= 1) return prev;
      return {
        ...prev,
        systems: prev.systems.filter((s) => s.id !== id),
      };
    });
    setConfirmDeleteId(null);
    showNotice('Sistema removido do painel.');
  };

  const handleAdd = () => {
    const newId = onAddSystem();
    setActiveTab('systems');
    setExpandedId(newId);
    showNotice('Novo sistema adicionado. Preencha o nome e o link.');
  };

  const handleLogoUpload = async (file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 640, 0.92, true);
      onChange((prev) => ({ ...prev, logoDataUrl: dataUrl }));
      showNotice('Logomarca atualizada.');
    } catch {
      showNotice('Não foi possível carregar essa imagem.');
    }
  };

  const handleSystemImageUpload = async (systemId: string, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1100, 0.82, false);
      updateSystem(systemId, {
        customImageUrl: dataUrl,
        previewMode: 'upload',
      });
      showNotice('Miniatura enviada com sucesso.');
    } catch {
      showNotice('Erro ao processar a imagem enviada.');
    }
  };

  const handleImportFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortalConfig;
        if (!parsed || !Array.isArray(parsed.systems) || parsed.systems.length === 0) {
          showNotice('Arquivo JSON inválido ou sem sistemas.');
          return;
        }
        onImportConfig(parsed);
        showNotice('Configuração importada com sucesso.');
      } catch {
        showNotice('Não foi possível ler o arquivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#05080F]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[540px] h-full bg-white dark:bg-[#0D1320] border-l border-slate-200 dark:border-white/10 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
          <h2
            id="settings-drawer-title"
            className="font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            Configurações
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="h-10 w-10 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented Navigation Tabs */}
        <div className="px-6 pt-4 pb-3 border-b border-slate-200 dark:border-white/[0.08] shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#080C15] border border-slate-200/70 dark:border-white/[0.06]">
            {(
              [
                { id: 'systems', label: 'Sistemas' },
                { id: 'company', label: 'Empresa' },
                { id: 'export', label: 'Backup' },
              ] as { id: SettingsTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-[#172136] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inline Feedback */}
        {(storageError || statusMessage) && (
          <div className="px-6 pt-3 shrink-0">
            <div
              className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
                storageError
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200'
                  : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-200'
              }`}
            >
              {storageError || statusMessage}
            </div>
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto panel-scroll px-6 py-5 space-y-6">
          {activeTab === 'systems' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {config.systems.length}{' '}
                  {config.systems.length === 1 ? 'sistema' : 'sistemas'} cadastrados
                </div>
                <button
                  type="button"
                  onClick={handleAdd}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Adicionar sistema</span>
                </button>
              </div>

              <div className="space-y-3">
                {config.systems.map((sys, idx) => {
                  const isExpanded = expandedId === sys.id;
                  const normalized = normalizeUrl(sys.url);

                  return (
                    <div
                      key={sys.id}
                      className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#11192B] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) => (prev === sys.id ? null : sys.id))
                        }
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-100/70 dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {sys.isPinned ? 'Principal' : 'Adicional'}
                            </span>
                          </div>
                          <div className="font-display font-semibold text-sm text-slate-900 dark:text-white truncate mt-0.5">
                            {sys.name || 'Sistema sem nome'}
                          </div>
                        </div>

                        {isExpanded ? (
                          <ChevronUp
                            className="w-4 h-4 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="w-4 h-4 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 border-t border-slate-200/80 dark:border-white/[0.07] space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="block space-y-1.5">
                              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                Nome do produto
                              </span>
                              <input
                                type="text"
                                value={sys.name}
                                onChange={(e) =>
                                  updateSystem(sys.id, { name: e.target.value })
                                }
                                placeholder="Ex.: Sistema de Gestão"
                                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                              />
                            </label>

                            <label className="block space-y-1.5">
                              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                                Segmento
                              </span>
                              <input
                                type="text"
                                value={sys.segment}
                                onChange={(e) =>
                                  updateSystem(sys.id, { segment: e.target.value })
                                }
                                placeholder="Ex.: Gestão Empresarial"
                                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                              />
                            </label>
                          </div>

                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Link do sistema (tela de login)
                            </span>
                            <input
                              type="url"
                              value={sys.url}
                              onChange={(e) =>
                                updateSystem(sys.id, { url: e.target.value })
                              }
                              placeholder="https://app.seusistema.com.br/login"
                              className="w-full px-3 py-2 rounded-lg font-mono text-xs bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                            />
                            {sys.url.trim() && !normalized && (
                              <span className="block text-[11px] text-rose-500">
                                Informe um endereço válido (ex.: https://sistema.com.br).
                              </span>
                            )}
                          </label>

                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Descrição curta
                            </span>
                            <textarea
                              rows={2}
                              value={sys.description}
                              onChange={(e) =>
                                updateSystem(sys.id, { description: e.target.value })
                              }
                              placeholder="Resumo rápido do que este sistema faz."
                              className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] resize-none"
                            />
                          </label>

                          <div className="space-y-2">
                            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                              Miniatura da tela de login
                            </span>
                            <div className="grid grid-cols-2 gap-1.5">
                              {PREVIEW_MODE_OPTIONS.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    updateSystem(sys.id, { previewMode: opt.value })
                                  }
                                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                    sys.previewMode === opt.value
                                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                                      : 'bg-white dark:bg-[#090D16] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#2563EB]/50'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={(el) => {
                                systemUploadRefs.current[sys.id] = el;
                              }}
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                handleSystemImageUpload(sys.id, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => systemUploadRefs.current[sys.id]?.click()}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {sys.customImageUrl
                                  ? 'Trocar print de login'
                                  : 'Enviar print de login'}
                              </span>
                            </button>

                            {sys.previewMode === 'auto' && normalized && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSystem(sys.id, { previewSeed: Date.now() })
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Atualizar captura</span>
                              </button>
                            )}

                            {sys.customImageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSystem(sys.id, {
                                    customImageUrl: undefined,
                                    previewMode: normalized ? 'auto' : 'mockup',
                                  })
                                }
                                className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer px-2 py-1"
                              >
                                Remover imagem
                              </button>
                            )}
                          </div>

                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Estilo do modelo reserva
                            </span>
                            <select
                              value={sys.mockupVariant}
                              onChange={(e) =>
                                updateSystem(sys.id, {
                                  mockupVariant: e.target.value as MockupVariant,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                            >
                              {MOCKUP_VARIANTS.map((variant) => (
                                <option key={variant.value} value={variant.value}>
                                  {variant.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          {/* Item Controls Footer */}
                          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSystem(sys.id, -1)}
                                aria-label="Mover para cima"
                                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer disabled:cursor-not-allowed transition-colors"
                              >
                                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === config.systems.length - 1}
                                onClick={() => moveSystem(sys.id, 1)}
                                aria-label="Mover para baixo"
                                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer disabled:cursor-not-allowed transition-colors"
                              >
                                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateSystem(sys.id, { isPinned: !sys.isPinned })
                                }
                                className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                                  sys.isPinned
                                    ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-700/60 text-blue-700 dark:text-blue-300'
                                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                                }`}
                              >
                                <Pin className="w-3 h-3" aria-hidden="true" />
                                <span>{sys.isPinned ? 'Fixo' : 'Fixar'}</span>
                              </button>
                            </div>

                            {config.systems.length > 1 &&
                              (confirmDeleteId === sys.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => removeSystem(sys.id)}
                                    className="px-2.5 h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                                  >
                                    Confirmar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 h-8 rounded-lg border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-white/10 whitespace-nowrap"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(sys.id)}
                                  className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors whitespace-nowrap"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Excluir</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'company' && (
            <div className="space-y-6">
              {/* Logomarca upload */}
              <div className="space-y-3">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Logomarca
                </span>
                <div className="flex flex-col items-center gap-4 p-5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#11192B]">
                  <BrandMark
                    logoDataUrl={config.logoDataUrl}
                    companyName={config.companyName}
                    fitContainer
                  />
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      handleLogoUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {config.logoDataUrl ? 'Trocar logomarca' : 'Enviar logomarca'}
                      </span>
                    </button>
                    {config.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({ ...prev, logoDataUrl: undefined }))
                        }
                        className="px-3 py-2.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors whitespace-nowrap"
                      >
                        Remover
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Tamanho
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {LOGO_SIZE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({ ...prev, logoSize: opt.value }))
                      }
                      className={`py-2 px-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                        config.logoSize === opt.value
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-white dark:bg-[#090D16] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-[#2563EB]/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Nome da empresa
                </span>
                <input
                  type="text"
                  value={config.companyName}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, companyName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Subtítulo
                </span>
                <input
                  type="text"
                  value={config.tagline}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, tagline: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </label>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Tema
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, theme: 'dark' }))}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      config.theme === 'dark'
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-white dark:bg-[#090D16] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Moon className="w-4 h-4" aria-hidden="true" />
                    <span>Escuro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange((prev) => ({ ...prev, theme: 'light' }))}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      config.theme === 'light'
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-white dark:bg-[#090D16] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Sun className="w-4 h-4" aria-hidden="true" />
                    <span>Claro</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    downloadConfigJson(config);
                    showNotice('Arquivo JSON exportado.');
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Baixar backup (.json)</span>
                  </span>
                  <span className="text-[11px] opacity-85">Portátil</span>
                </button>

                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    handleImportFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#090D16] hover:bg-slate-50 dark:hover:bg-white/[0.04] text-slate-900 dark:text-white text-sm font-medium cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>Importar backup (.json)</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Restaurar
                  </span>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/[0.08] space-y-2.5">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Restaurar painel original
                </div>
                {confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefaults();
                        setConfirmReset(false);
                        showNotice('Painel restaurado para o padrão inicial.');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      Confirmar restauração
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Voltar para configuração inicial</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0 bg-slate-50/70 dark:bg-[#090D16]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Sair da conta</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
