import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Download,
  ImagePlus,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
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
  DEFAULT_ADMIN_USERNAME,
  MOCKUP_VARIANTS,
  compressImageFile,
  downloadConfigJson,
  normalizeUrl,
  sha256Hex,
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
  onLockAdmin: () => void;
  onPublishCloud: () => Promise<void>;
  onDeleteCloudRequest?: (id: string) => void;
  cloudPublishing: boolean;
  cloudMessage: { type: 'success' | 'error'; text: string } | null;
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

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'systems', label: 'Sistemas' },
  { id: 'company', label: 'Empresa' },
  { id: 'contact', label: 'Contato' },
  { id: 'leads', label: 'Pedidos' },
  { id: 'access', label: 'Acesso' },
  { id: 'export', label: 'Backup' },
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
  onLockAdmin,
  onPublishCloud,
  onDeleteCloudRequest,
  cloudPublishing,
  cloudMessage,
}: SettingsDrawerProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [expandedId, setExpandedId] = useState<string | null>(initialSystemId);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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
      setNewUsername(config.adminCredentials?.username || DEFAULT_ADMIN_USERNAME);
      setNewPassword('');
      setConfirmPassword('');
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
    showNotice('Sistema removido.');
  };

  const handleAdd = () => {
    const newId = onAddSystem();
    setActiveTab('systems');
    setExpandedId(newId);
    showNotice('Novo sistema adicionado.');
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
      showNotice('Miniatura enviada.');
    } catch {
      showNotice('Erro ao processar a imagem.');
    }
  };

  const handleImportFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PortalConfig;
        if (!parsed || !Array.isArray(parsed.systems) || parsed.systems.length === 0) {
          showNotice('Arquivo JSON inválido.');
          return;
        }
        onImportConfig({
          ...parsed,
          contactEmail: parsed.contactEmail || 'ftrsolucoesemtecnologia@gmail.com',
          contactWhatsapp: parsed.contactWhatsapp || '',
          demoRequests: Array.isArray(parsed.demoRequests) ? parsed.demoRequests : [],
        });
        showNotice('Configuração importada.');
      } catch {
        showNotice('Não foi possível ler o arquivo JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleUpdateCredentials = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedUser = newUsername.trim();
    if (!cleanedUser) {
      showNotice('Informe um nome de usuário.');
      return;
    }
    if (newPassword.length < 4) {
      showNotice('A senha precisa ter pelo menos 4 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotice('As senhas não coincidem.');
      return;
    }
    const passwordHash = await sha256Hex(newPassword);
    onChange((prev) => ({
      ...prev,
      adminCredentials: { username: cleanedUser, passwordHash },
    }));
    setNewPassword('');
    setConfirmPassword('');
    showNotice('Usuário e senha atualizados.');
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
        className="relative w-full max-w-[560px] h-full bg-white dark:bg-[#0D1320] border-l border-slate-200 dark:border-white/10 shadow-2xl flex flex-col"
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
        <div className="px-6 pt-3 pb-3 border-b border-slate-200 dark:border-white/[0.08] shrink-0">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#080C15] border border-slate-200/70 dark:border-white/[0.06]">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-2 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
        {(storageError || cloudMessage || statusMessage) && (
          <div className="px-6 pt-3 shrink-0">
            <div
              className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
                storageError || cloudMessage?.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200'
                  : cloudMessage?.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-200'
                    : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-200'
              }`}
            >
              {storageError || cloudMessage?.text || statusMessage}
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
                  {config.systems.length === 1 ? 'sistema' : 'sistemas'}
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
                          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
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
                                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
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
                                className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                              />
                            </label>
                          </div>

                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Link do sistema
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
                                Informe um endereço válido.
                              </span>
                            )}
                          </label>

                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Link da miniatura (opcional)
                            </span>
                            <input
                              type="url"
                              value={sys.previewUrl || ''}
                              onChange={(e) =>
                                updateSystem(sys.id, {
                                  previewUrl: e.target.value,
                                })
                              }
                              placeholder="Ex.: https://barber.ftrtecnologia.com.br/barbeiro"
                              className="w-full px-3 py-2 rounded-lg font-mono text-xs bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                            />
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
                              className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB] resize-none"
                            />
                          </label>

                          <div className="space-y-2">
                            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                              Miniatura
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
                                void handleSystemImageUpload(sys.id, e.target.files?.[0]);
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
                                {sys.customImageUrl ? 'Trocar print' : 'Enviar print'}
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
                                Remover
                              </button>
                            )}
                          </div>

                          <label className="block space-y-1.5">
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                              Modelo reserva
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
                      void handleLogoUpload(e.target.files?.[0]);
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

          {activeTab === 'contact' && (
            <div className="space-y-5">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  WhatsApp para receber demonstrações (com DDI e DDD)
                </span>
                <input
                  type="tel"
                  value={config.contactWhatsapp}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, contactWhatsapp: e.target.value }))
                  }
                  placeholder="Ex.: 5511999999999"
                  className="w-full px-3.5 py-2.5 rounded-lg font-mono text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  E-mail para receber demonstrações
                </span>
                <input
                  type="email"
                  value={config.contactEmail}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, contactEmail: e.target.value }))
                  }
                  placeholder="ftrsolucoesemtecnologia@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </label>
            </div>
          )}

          {activeTab === 'leads' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {config.demoRequests.length}{' '}
                  {config.demoRequests.length === 1 ? 'solicitação' : 'solicitações'}
                </span>
                {config.demoRequests.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange((prev) => ({ ...prev, demoRequests: [] }));
                      showNotice('Lista limpa.');
                    }}
                    className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Limpar lista
                  </button>
                )}
              </div>

              {config.demoRequests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/15 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Nenhuma solicitação registrada ainda.
                </div>
              ) : (
                <div className="space-y-3">
                  {config.demoRequests.map((req) => {
                    const phoneDigits = req.phone.replace(/\D/g, '');
                    return (
                      <div
                        key={req.id}
                        className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#11192B] p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                              {req.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {[req.company, req.systemInterest]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                            {new Date(req.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                          <div>{req.phone}</div>
                          {req.email && <div>{req.email}</div>}
                          <div>Horário: {req.preferredTime}</div>
                          {req.notes && (
                            <div className="text-slate-500 dark:text-slate-400 pt-1">
                              {req.notes}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-2">
                            {phoneDigits && (
                              <a
                                href={`https://wa.me/${phoneDigits}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <MessageCircle className="w-3 h-3" aria-hidden="true" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                            {req.email && (
                              <a
                                href={`mailto:${req.email}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
                              >
                                <Mail className="w-3 h-3" aria-hidden="true" />
                                <span>E-mail</span>
                              </a>
                            )}
                          </div>

                          {onDeleteCloudRequest && (
                            <button
                              type="button"
                              onClick={() => onDeleteCloudRequest(req.id)}
                              aria-label="Excluir pedido"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'access' && (
            <form onSubmit={(e) => void handleUpdateCredentials(e)} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Usuário de administrador
                </span>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  autoComplete="username"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Nova senha
                </span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Mínimo 4 caracteres"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Confirmar nova senha
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Repita a nova senha"
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#090D16] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </label>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                Salvar novo acesso
              </button>
            </form>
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
                        showNotice('Painel restaurado.');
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
        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 shrink-0 bg-slate-50/70 dark:bg-[#090D16]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLockAdmin();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Bloquear</span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={cloudPublishing}
              onClick={() => void onPublishCloud()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer disabled:opacity-65 transition-colors whitespace-nowrap"
            >
              {cloudPublishing ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{cloudPublishing ? 'Publicando...' : 'Salvar em todos os dispositivos'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
