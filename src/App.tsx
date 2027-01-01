import { useEffect, useMemo, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { Calendar, Lock, Settings } from 'lucide-react';
import { DemoRequest, PortalConfig, ProductSystem, SettingsTab } from './types/portal';
import {
  DEFAULT_CONFIG,
  loadPortalConfig,
  savePortalConfig,
} from './data/defaults';
import {
  AUTHORIZED_EMAIL,
  auth,
  googleProvider,
  isAuthorizedUserEmail,
} from './lib/firebase';
import {
  deleteRemoteDemoRequest,
  loadPublicPortal,
  loadRemoteDemoRequests,
  publishPublicPortal,
  submitPublicDemoRequest,
} from './lib/portalService';
import { BrandMark } from './components/BrandMark';
import { ProductCard } from './components/ProductCard';
import { PreviewModal } from './components/PreviewModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { AdminLoginModal } from './components/AdminLoginModal';
import { DemoModal } from './components/DemoModal';

const HERO_BACKDROP_URL = '/src/assets/images/ftr_hero_backdrop_1798499067136.jpg';

export default function App() {
  const [config, setConfig] = useState<PortalConfig>(() => loadPortalConfig());
  const [storageError, setStorageError] = useState<string | null>(null);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('systems');
  const [editingSystemId, setEditingSystemId] = useState<string | null>(null);
  const [previewSystemId, setPreviewSystemId] = useState<string | null>(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoPreselectedSystem, setDemoPreselectedSystem] = useState<string | undefined>(
    undefined
  );
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [cloudPublishing, setCloudPublishing] = useState(false);
  const [cloudMessage, setCloudMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Load published configuration from Firestore on every device (PC, tablet, phone) without login
  useEffect(() => {
    let cancelled = false;
    const syncFromCloud = async () => {
      const remote = await loadPublicPortal();
      if (cancelled || !remote) return;
      setConfig((prev) => ({
        ...prev,
        companyName: remote.companyName || prev.companyName,
        tagline: remote.tagline ?? prev.tagline,
        logoSize: remote.logoSize || prev.logoSize,
        theme: remote.theme || prev.theme,
        contactEmail: remote.contactEmail || prev.contactEmail,
        contactWhatsapp: remote.contactWhatsapp ?? prev.contactWhatsapp,
        logoDataUrl: remote.logoDataUrl ?? prev.logoDataUrl,
        systems: remote.systems.length > 0 ? remote.systems : prev.systems,
      }));
    };
    void syncFromCloud();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync Tailwind dark mode class with config.theme
  useEffect(() => {
    const root = document.documentElement;
    if (config.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [config.theme]);

  // Keep browser title synced with company name
  useEffect(() => {
    document.title = `${config.companyName} — ${config.tagline}`;
  }, [config.companyName, config.tagline]);

  // Persist changes locally as fast cache
  useEffect(() => {
    const result = savePortalConfig(config);
    setStorageError(result.ok ? null : result.error ?? null);
  }, [config]);

  const orderedSystems = useMemo(() => {
    const pinned = config.systems.filter((s) => s.isPinned);
    const extra = config.systems.filter((s) => !s.isPinned);
    return [...pinned, ...extra];
  }, [config.systems]);

  const previewSystem = useMemo(
    () => config.systems.find((s) => s.id === previewSystemId) ?? null,
    [config.systems, previewSystemId]
  );

  const ensureAuthorizedCloudSession = async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (current && isAuthorizedUserEmail(current.email, current.emailVerified)) {
      return true;
    }
    const cred = await signInWithPopup(auth, googleProvider);
    if (!isAuthorizedUserEmail(cred.user.email, cred.user.emailVerified)) {
      await signOut(auth).catch(() => undefined);
      setCloudMessage({
        type: 'error',
        text: `Para salvar na nuvem, use a conta ${AUTHORIZED_EMAIL}.`,
      });
      return false;
    }
    return true;
  };

  const handlePublishCloud = async () => {
    setCloudMessage(null);
    setCloudPublishing(true);
    try {
      const authorized = await ensureAuthorizedCloudSession();
      if (!authorized) return;

      await publishPublicPortal(config);
      const remoteLeads = await loadRemoteDemoRequests().catch(() => null);
      if (remoteLeads) {
        setConfig((prev) => ({
          ...prev,
          demoRequests: remoteLeads,
        }));
      }
      setCloudMessage({
        type: 'success',
        text: 'Salvo! Agora computador, tablet e celular exibirão tudo igual.',
      });
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      const text =
        code === 'auth/popup-closed-by-user'
          ? 'Confirmação cancelada.'
          : code === 'auth/unauthorized-domain'
            ? 'Adicione este domínio em Firebase Authentication → Authorized domains.'
            : 'Não foi possível salvar na nuvem agora. Tente novamente.';
      setCloudMessage({ type: 'error', text });
    } finally {
      setCloudPublishing(false);
    }
  };

  const handleDeleteCloudRequest = async (id: string) => {
    setConfig((prev) => ({
      ...prev,
      demoRequests: prev.demoRequests.filter((req) => req.id !== id),
    }));
    const current = auth.currentUser;
    if (current && isAuthorizedUserEmail(current.email, current.emailVerified)) {
      await deleteRemoteDemoRequest(id).catch(() => undefined);
    }
  };

  const handleOpenSettingsClick = (tab: SettingsTab = 'systems') => {
    setSettingsTab(tab);
    setEditingSystemId(null);
    setCloudMessage(null);
    if (adminUnlocked) {
      setSettingsOpen(true);
    } else {
      setLoginModalOpen(true);
    }
  };

  const handleAdminAuthenticated = () => {
    setAdminUnlocked(true);
    setLoginModalOpen(false);
    setSettingsOpen(true);
    const current = auth.currentUser;
    if (current && isAuthorizedUserEmail(current.email, current.emailVerified)) {
      void loadRemoteDemoRequests()
        .then((leads) => {
          if (leads.length > 0) {
            setConfig((prev) => ({ ...prev, demoRequests: leads }));
          }
        })
        .catch(() => undefined);
    }
  };

  const handleLockAdmin = () => {
    setAdminUnlocked(false);
    setSettingsOpen(false);
  };

  const handleOpenDemo = (systemName?: string) => {
    setDemoPreselectedSystem(systemName);
    setDemoModalOpen(true);
  };

  const handleDemoSubmit = (request: DemoRequest) => {
    setConfig((prev) => ({
      ...prev,
      demoRequests: [request, ...prev.demoRequests].slice(0, 100),
    }));
    void submitPublicDemoRequest(request);
  };

  const addNewSystem = (): string => {
    const nextNumber = config.systems.length + 1;
    const id = `sistema-${Date.now()}`;
    const variants: ProductSystem['mockupVariant'][] = [
      'split-dark',
      'slate-grid',
      'clean-light',
    ];
    const newSystem: ProductSystem = {
      id,
      name: `Novo Sistema ${String(nextNumber).padStart(2, '0')}`,
      segment: 'Solução Digital',
      description: 'Apresentação e acesso direto ao sistema.',
      url: '',
      previewMode: 'auto',
      mockupVariant: variants[(nextNumber - 1) % variants.length],
      isPinned: false,
    };
    setConfig((prev) => ({
      ...prev,
      systems: [...prev.systems, newSystem],
    }));
    return id;
  };

  const fitSingleViewport = orderedSystems.length <= 3;

  const gridColumnsClass =
    orderedSystems.length === 1
      ? 'grid-cols-1 max-w-xl mx-auto w-full'
      : orderedSystems.length === 2
        ? 'grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto w-full'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 w-full';

  return (
    <div
      id="topo"
      className={`flex flex-col bg-[#F4F6FA] dark:bg-[#070A10] text-slate-900 dark:text-slate-100 transition-colors duration-200 ${
        fitSingleViewport ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Compact Top Bar — Strict 3-zone contract */}
      <header className="h-14 shrink-0 bg-white/90 dark:bg-[#070A10]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.08] z-30">
        <div className="max-w-[1440px] mx-auto h-full px-6 flex items-center justify-between gap-8">
          <a
            href="#topo"
            className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            {config.companyName}
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden sm:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <a
              href="#solucoes"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Soluções
            </a>
            <button
              type="button"
              onClick={() => handleOpenDemo()}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Demonstração
            </button>
          </nav>

          <button
            type="button"
            onClick={() => handleOpenSettingsClick('systems')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.1] text-slate-800 dark:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
          >
            {adminUnlocked ? (
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Configurações</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 flex flex-col min-h-0 ${
          fitSingleViewport ? 'lg:overflow-hidden' : ''
        }`}
      >
        {/* Horizontal Hero Masthead: Prominent Logo + Name + Tagline + Demo CTA */}
        <section className="relative shrink-0 overflow-hidden border-b border-slate-200/80 dark:border-white/[0.08]">
          {!backdropFailed && (
            <img
              src={HERO_BACKDROP_URL}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-10 dark:opacity-30"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F4F6FA]/85 via-[#F4F6FA]/82 to-[#F4F6FA]/90 dark:from-[#070A10]/72 dark:via-[#070A10]/76 dark:to-[#070A10]/85"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 50% 90% at 18% 50%, rgba(37,99,235,0.22), transparent 72%)',
            }}
          />

          <div className="relative z-10 max-w-[1440px] mx-auto px-6 py-4 sm:py-5 flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-7 text-center sm:text-left min-w-0">
              <div className="relative shrink-0">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full bg-[#2563EB]/20 blur-2xl -z-10"
                />
                <BrandMark
                  logoDataUrl={config.logoDataUrl}
                  companyName={config.companyName}
                  size={config.logoSize}
                  inlineHero
                />
              </div>

              <div className="min-w-0">
                <h1 className="hero-headline font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.03] text-[clamp(2rem,3.6vw,3.35rem)]">
                  {config.companyName}
                </h1>
                <p className="mt-1 font-display font-medium tracking-[0.01em] text-[#2563EB] dark:text-[#60A5FA] text-[clamp(1rem,1.6vw,1.35rem)]">
                  {config.tagline}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenDemo()}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-[0_12px_28px_-10px_rgba(37,99,235,0.65)] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#070A10]"
            >
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Agende uma demonstração</span>
            </button>
          </div>
        </section>

        {/* Solutions Grid */}
        <section
          id="solucoes"
          className={`max-w-[1440px] w-full mx-auto px-6 py-4 sm:py-5 flex flex-col ${
            fitSingleViewport ? 'flex-1 min-h-0 justify-center' : 'py-8 sm:py-10'
          }`}
        >
          <div className="flex items-baseline justify-between gap-4 mb-4 shrink-0">
            <h2 className="font-display text-xl sm:text-2xl font-medium tracking-tight text-slate-900 dark:text-white">
              Nossas <strong className="font-extrabold">Soluções</strong>
            </h2>
          </div>

          <div className={`grid gap-6 items-stretch ${gridColumnsClass}`}>
            {orderedSystems.map((system, idx) => (
              <ProductCard
                key={system.id}
                system={system}
                index={idx}
                companyName={config.companyName}
                compact={fitSingleViewport}
                onPreview={(id) => setPreviewSystemId(id)}
              />
            ))}
          </div>
        </section>
      </main>

      {/* Ultra-slim Quiet Footer */}
      <footer className="h-10 shrink-0 border-t border-slate-200/80 dark:border-white/[0.08] flex items-center">
        <div className="max-w-[1440px] w-full mx-auto px-6 flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 truncate">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {config.companyName}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{config.tagline}</span>
          </div>
          <button
            type="button"
            onClick={() => handleOpenDemo()}
            className="hover:text-[#2563EB] dark:hover:text-[#60A5FA] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Agende uma demonstração
          </button>
        </div>
      </footer>

      {/* Client Preview Modal */}
      <PreviewModal
        system={previewSystem}
        companyName={config.companyName}
        onClose={() => setPreviewSystemId(null)}
        onRequestDemo={(systemName) => handleOpenDemo(systemName)}
      />

      {/* Agende uma demonstração Form Modal */}
      <DemoModal
        isOpen={demoModalOpen}
        companyName={config.companyName}
        contactEmail={config.contactEmail}
        contactWhatsapp={config.contactWhatsapp}
        systems={orderedSystems}
        preselectedSystem={demoPreselectedSystem}
        onClose={() => setDemoModalOpen(false)}
        onSubmitRequest={handleDemoSubmit}
      />

      {/* Username & Password Gate for Configurações */}
      <AdminLoginModal
        isOpen={loginModalOpen}
        config={config}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={handleAdminAuthenticated}
      />

      {/* Protected Settings Drawer */}
      <SettingsDrawer
        isOpen={settingsOpen && adminUnlocked}
        initialTab={settingsTab}
        initialSystemId={editingSystemId}
        config={config}
        storageError={storageError}
        onClose={() => setSettingsOpen(false)}
        onChange={setConfig}
        onAddSystem={addNewSystem}
        onResetDefaults={() =>
          setConfig((prev) => ({
            ...DEFAULT_CONFIG,
            adminCredentials: prev.adminCredentials,
          }))
        }
        onImportConfig={(imported) => setConfig(imported)}
        onLockAdmin={handleLockAdmin}
        onPublishCloud={handlePublishCloud}
        onDeleteCloudRequest={(id) => void handleDeleteCloudRequest(id)}
        cloudPublishing={cloudPublishing}
        cloudMessage={cloudMessage}
      />
    </div>
  );
}
