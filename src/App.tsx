import { useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { Loader2, Minimize2, Plus, Presentation, Settings } from 'lucide-react';
import { PortalConfig, ProductSystem, SettingsTab } from './types/portal';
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
  loadRemotePortal,
  saveRemotePortalSettings,
  seedInitialRemotePortal,
  syncRemoteSystems,
} from './lib/portalService';
import { BrandMark } from './components/BrandMark';
import { ProductCard } from './components/ProductCard';
import { PreviewModal } from './components/PreviewModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { LoginScreen } from './components/LoginScreen';

const HERO_BACKDROP_URL = '/src/assets/images/ftr_hero_backdrop_1798499067136.jpg';

type FilterMode = 'all' | 'pinned' | 'extra';

function getFirebaseAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Login cancelado. Clique novamente para entrar.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para continuar.';
    case 'auth/unauthorized-domain':
      return 'Este domínio ainda não está autorizado no Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede e tente novamente.';
    default:
      return 'Não foi possível concluir o login com o Google. Tente novamente.';
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [remoteReady, setRemoteReady] = useState(false);

  const [config, setConfig] = useState<PortalConfig>(() => loadPortalConfig());
  const [storageError, setStorageError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('systems');
  const [editingSystemId, setEditingSystemId] = useState<string | null>(null);
  const [previewSystemId, setPreviewSystemId] = useState<string | null>(null);
  const [presentationMode, setPresentationMode] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [backdropFailed, setBackdropFailed] = useState(false);

  const remoteSystemIdsRef = useRef<Set<string>>(new Set());
  const lastSavedSettingsRef = useRef<string>('');
  const lastSavedSystemsRef = useRef<string>('');
  const saveTimerRef = useRef<number | null>(null);

  // Sync Tailwind dark mode class with config.theme
  useEffect(() => {
    const root = document.documentElement;
    if (config.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [config.theme]);

  // Keep browser title synced with customized company name
  useEffect(() => {
    document.title = `${config.companyName} — ${config.tagline}`;
  }, [config.companyName, config.tagline]);

  // Persist changes locally (including uploaded logo & login screenshots)
  useEffect(() => {
    const result = savePortalConfig(config);
    setStorageError(result.ok ? null : result.error ?? null);
  }, [config]);

  // Auth listener with strict email allowlist
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setRemoteReady(false);
        setAuthReady(true);
        return;
      }

      if (!isAuthorizedUserEmail(currentUser.email, currentUser.emailVerified)) {
        const attemptedEmail = currentUser.email || 'esta conta';
        await signOut(auth).catch(() => undefined);
        setUser(null);
        setRemoteReady(false);
        setAuthError(
          `Acesso negado para ${attemptedEmail}. Apenas ${AUTHORIZED_EMAIL} está autorizado.`
        );
        setAuthReady(true);
        return;
      }

      setAuthError(null);
      setUser(currentUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  // Load or seed Firestore portal config once authorized user signs in
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const bootstrapRemote = async () => {
      try {
        const localSnapshot = loadPortalConfig();
        const remote = await loadRemotePortal(user.uid);
        if (cancelled) return;

        if (!remote) {
          await seedInitialRemotePortal(user.uid, localSnapshot);
          if (cancelled) return;
          remoteSystemIdsRef.current = new Set(localSnapshot.systems.map((s) => s.id));
          lastSavedSettingsRef.current = JSON.stringify({
            companyName: localSnapshot.companyName,
            tagline: localSnapshot.tagline,
            presentationLead: localSnapshot.presentationLead,
            logoSize: localSnapshot.logoSize,
            theme: localSnapshot.theme,
          });
          lastSavedSystemsRef.current = JSON.stringify(
            localSnapshot.systems.map(({ customImageUrl: _img, ...rest }) => rest)
          );
          setRemoteReady(true);
          return;
        }

        // Preserve locally uploaded images (kept outside Firestore 1MB docs)
        const localImagesById = new Map<string, string>();
        localSnapshot.systems.forEach((sys) => {
          if (sys.customImageUrl) localImagesById.set(sys.id, sys.customImageUrl);
        });

        const mergedSystems: ProductSystem[] =
          remote.systems.length > 0
            ? remote.systems.map((sys) => ({
                ...sys,
                customImageUrl: localImagesById.get(sys.id),
              }))
            : localSnapshot.systems;

        const mergedConfig: PortalConfig = {
          companyName: remote.config.companyName || localSnapshot.companyName,
          tagline: remote.config.tagline ?? localSnapshot.tagline,
          presentationLead: remote.config.presentationLead ?? '',
          logoDataUrl: localSnapshot.logoDataUrl,
          logoSize: remote.config.logoSize || localSnapshot.logoSize,
          theme: remote.config.theme || localSnapshot.theme,
          systems: mergedSystems,
        };

        remoteSystemIdsRef.current = new Set(remote.systems.map((s) => s.id));
        lastSavedSettingsRef.current = JSON.stringify({
          companyName: mergedConfig.companyName,
          tagline: mergedConfig.tagline,
          presentationLead: mergedConfig.presentationLead,
          logoSize: mergedConfig.logoSize,
          theme: mergedConfig.theme,
        });
        lastSavedSystemsRef.current = JSON.stringify(
          mergedConfig.systems.map(({ customImageUrl: _img, ...rest }) => rest)
        );
        setConfig(mergedConfig);
        setRemoteReady(true);
      } catch (err) {
        console.error('Erro ao carregar dados da nuvem:', err);
        if (!cancelled) {
          setStorageError(
            'Não foi possível sincronizar com o banco agora. Suas alterações continuam salvas localmente.'
          );
          setRemoteReady(false);
        }
      }
    };

    void bootstrapRemote();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Debounced Firestore sync (skips no-op writes and never stores base64 images)
  useEffect(() => {
    if (!user || !remoteReady) return;

    const settingsPayload = JSON.stringify({
      companyName: config.companyName,
      tagline: config.tagline,
      presentationLead: config.presentationLead,
      logoSize: config.logoSize,
      theme: config.theme,
    });
    const systemsPayload = JSON.stringify(
      config.systems.map(({ customImageUrl: _img, ...rest }) => rest)
    );

    const settingsChanged = settingsPayload !== lastSavedSettingsRef.current;
    const systemsChanged = systemsPayload !== lastSavedSystemsRef.current;
    if (!settingsChanged && !systemsChanged) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      void (async () => {
        try {
          if (settingsChanged) {
            await saveRemotePortalSettings(config);
            lastSavedSettingsRef.current = settingsPayload;
          }
          if (systemsChanged) {
            const nextIds = await syncRemoteSystems(
              user.uid,
              config.systems,
              remoteSystemIdsRef.current
            );
            remoteSystemIdsRef.current = nextIds;
            lastSavedSystemsRef.current = systemsPayload;
          }
        } catch (err) {
          console.error('Erro ao sincronizar alterações:', err);
          setStorageError(
            'Falha ao sincronizar com a nuvem. Verifique sua conexão.'
          );
        }
      })();
    }, 1200);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [config, user, remoteReady]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedUserEmail(cred.user.email, cred.user.emailVerified)) {
        const attemptedEmail = cred.user.email || 'esta conta';
        await signOut(auth);
        setAuthError(
          `Acesso negado para ${attemptedEmail}. Apenas ${AUTHORIZED_EMAIL} está autorizado.`
        );
      }
    } catch (error) {
      setAuthError(getFirebaseAuthErrorMessage(error));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setSettingsOpen(false);
    setPreviewSystemId(null);
    setPresentationMode(false);
    setAuthError(null);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen exit errors
    }
    await signOut(auth);
  };

  const orderedSystems = useMemo(() => {
    const pinned = config.systems.filter((s) => s.isPinned);
    const extra = config.systems.filter((s) => !s.isPinned);
    return [...pinned, ...extra];
  }, [config.systems]);

  const pinnedCount = useMemo(
    () => config.systems.filter((s) => s.isPinned).length,
    [config.systems]
  );
  const extraCount = config.systems.length - pinnedCount;

  const visibleSystems = useMemo(() => {
    if (filterMode === 'pinned') return orderedSystems.filter((s) => s.isPinned);
    if (filterMode === 'extra') return orderedSystems.filter((s) => !s.isPinned);
    return orderedSystems;
  }, [orderedSystems, filterMode]);

  const previewSystem = useMemo(
    () => config.systems.find((s) => s.id === previewSystemId) ?? null,
    [config.systems, previewSystemId]
  );

  const openSettings = (tab: SettingsTab = 'systems', systemId: string | null = null) => {
    setSettingsTab(tab);
    setEditingSystemId(systemId);
    setSettingsOpen(true);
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
      description: 'Clique para configurar o endereço e a miniatura da tela de login.',
      url: '',
      previewMode: 'auto',
      mockupVariant: variants[(nextNumber - 1) % variants.length],
      isPinned: false,
    };
    setConfig((prev) => ({
      ...prev,
      systems: [...prev.systems, newSystem],
    }));
    setFilterMode('all');
    return id;
  };

  const handleQuickAddAndEdit = () => {
    const newId = addNewSystem();
    openSettings('systems', newId);
  };

  const togglePresentationMode = async () => {
    const next = !presentationMode;
    setPresentationMode(next);
    if (next) {
      setSettingsOpen(false);
      setFilterMode('all');
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Safe fallback when iframe restricts fullscreen API
      }
    } else {
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore fullscreen exit restrictions
      }
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && presentationMode) {
        setPresentationMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [presentationMode]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6FA] dark:bg-[#070A10] text-slate-700 dark:text-slate-200">
        <Loader2 className="w-7 h-7 animate-spin text-[#2563EB]" aria-label="Carregando" />
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        companyName={config.companyName}
        tagline={config.tagline}
        logoDataUrl={config.logoDataUrl}
        logoSize={config.logoSize}
        loading={authLoading}
        errorMessage={authError}
        onGoogleLogin={handleGoogleLogin}
      />
    );
  }

  const gridColumnsClass =
    visibleSystems.length === 1
      ? 'grid-cols-1 max-w-xl mx-auto'
      : visibleSystems.length === 2
        ? 'grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto'
        : visibleSystems.length === 4 && presentationMode
          ? 'grid-cols-1 md:grid-cols-2'
          : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div
      id="topo"
      className="min-h-screen flex flex-col bg-[#F4F6FA] dark:bg-[#070A10] text-slate-900 dark:text-slate-100 transition-colors duration-200"
    >
      {/* Top Bar — Strict 3-zone contract */}
      {!presentationMode && (
        <header className="sticky top-0 z-40 h-16 bg-white/85 dark:bg-[#070A10]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-white/[0.08]">
          <div className="max-w-[1380px] mx-auto h-full px-6 flex items-center justify-between gap-8">
            <a
              href="#topo"
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
            >
              {config.companyName}
            </a>

            <nav
              aria-label="Navegação principal"
              className="hidden sm:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <a
                href="#sistemas"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Soluções
              </a>
              <button
                type="button"
                onClick={togglePresentationMode}
                className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Apresentação
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sair
              </button>
            </nav>

            <button
              type="button"
              onClick={() => openSettings('systems')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              <span>Configurações</span>
            </button>
          </div>
        </header>
      )}

      {/* Presentation Mode Exit Trigger */}
      {presentationMode && (
        <button
          type="button"
          onClick={togglePresentationMode}
          className="fixed top-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1221]/85 hover:bg-[#0B1221] text-white border border-white/15 backdrop-blur-md cursor-pointer transition-colors"
        >
          <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sair da apresentação</span>
        </button>
      )}

      <main className="flex-1">
        {/* Commanding Hero Brand Masthead */}
        <section
          className={`relative overflow-hidden border-b border-slate-200/80 dark:border-white/[0.08] ${
            presentationMode ? 'py-8 sm:py-10' : 'py-10 sm:py-14'
          }`}
        >
          {/* Architectural background photograph with measured scrim */}
          {!backdropFailed && (
            <img
              src={HERO_BACKDROP_URL}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-10 dark:opacity-35"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F4F6FA]/75 via-[#F4F6FA]/85 to-[#F4F6FA] dark:from-[#070A10]/65 dark:via-[#070A10]/78 dark:to-[#070A10]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(37,99,235,0.20), transparent 72%)',
            }}
          />

          <div className="relative z-10 max-w-[1380px] mx-auto px-6 flex flex-col items-center text-center">
            <button
              type="button"
              onClick={() => openSettings('company')}
              title="Alterar logomarca"
              className="relative mb-6 rounded-3xl transition-transform duration-200 ease-settle hover:scale-[1.03] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-4 dark:focus-visible:ring-offset-[#070A10]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-full bg-[#2563EB]/20 blur-3xl -z-10"
              />
              <BrandMark
                logoDataUrl={config.logoDataUrl}
                companyName={config.companyName}
                size={config.logoSize}
              />
            </button>

            <h1 className="hero-headline font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.02] text-[clamp(2.85rem,6.5vw,5.4rem)]">
              {config.companyName}
            </h1>

            <p className="mt-2.5 font-display font-medium tracking-[0.01em] text-[#2563EB] dark:text-[#60A5FA] text-[clamp(1.25rem,2.4vw,1.9rem)]">
              {config.tagline}
            </p>

            {!presentationMode && (
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="#sistemas"
                  onClick={(e) => {
                    e.preventDefault();
                    togglePresentationMode();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors whitespace-nowrap"
                >
                  <Presentation className="w-4 h-4" aria-hidden="true" />
                  <span>Modo apresentação</span>
                </a>

                <button
                  type="button"
                  onClick={handleQuickAddAndEdit}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-white dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/[0.11] text-slate-900 dark:text-white border border-slate-200 dark:border-white/15 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Adicionar sistema</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Main Showcase Grid — Large Square/4:3 Product Cards */}
        <section
          id="sistemas"
          className={`max-w-[1380px] mx-auto px-6 ${
            presentationMode ? 'py-10 sm:py-12' : 'py-12 sm:py-16'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-slate-900 dark:text-white">
                Nossas <strong className="font-extrabold">Soluções</strong>
              </h2>
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">
                  {pinnedCount}{' '}
                  {pinnedCount === 1 ? 'produto principal' : 'produtos principais'}
                </span>
                {extraCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {extraCount}{' '}
                      {extraCount === 1 ? 'adicional' : 'adicionais'}
                    </span>
                  </>
                )}
              </div>
            </div>

            {!presentationMode && extraCount > 0 && (
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0F1523] border border-slate-200 dark:border-white/[0.08] self-start sm:self-auto">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'pinned', label: 'Principais' },
                    { id: 'extra', label: 'Adicionais' },
                  ] as { id: FilterMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilterMode(item.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      filterMode === item.id
                        ? 'bg-white dark:bg-[#1E2942] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={`grid gap-7 ${gridColumnsClass}`}>
            {visibleSystems.map((system, idx) => (
              <ProductCard
                key={system.id}
                system={system}
                index={idx}
                companyName={config.companyName}
                presentationMode={presentationMode}
                onEdit={(id) => openSettings('systems', id)}
                onPreview={(id) => setPreviewSystemId(id)}
              />
            ))}

            {!presentationMode &&
              filterMode === 'all' &&
              visibleSystems.length > 3 &&
              visibleSystems.length % 3 !== 0 && (
                <button
                  type="button"
                  onClick={handleQuickAddAndEdit}
                  className="group min-h-[340px] rounded-2xl border border-dashed border-slate-300 dark:border-white/20 hover:border-[#2563EB] dark:hover:border-[#3B82F6] bg-white/40 dark:bg-white/[0.015] hover:bg-blue-50/40 dark:hover:bg-[#2563EB]/[0.06] flex flex-col items-center justify-center p-8 text-center transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  <div className="h-14 w-14 rounded-2xl bg-slate-200/80 dark:bg-white/[0.07] group-hover:bg-[#2563EB] text-slate-700 dark:text-slate-200 group-hover:text-white flex items-center justify-center transition-colors duration-200">
                    <Plus className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <span className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Adicionar sistema
                  </span>
                  <span className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[220px]">
                    Inclua outro produto com nome, link e miniatura da tela de login.
                  </span>
                </button>
              )}
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
      {!presentationMode && (
        <footer className="border-t border-slate-200/80 dark:border-white/[0.08] py-8 mt-6">
          <div className="max-w-[1380px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {config.companyName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{config.tagline}</span>
            </div>

            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => openSettings('systems')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Configurações
              </button>
              <button
                type="button"
                onClick={() => openSettings('export')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Backup
              </button>
              <a
                href="#topo"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
              >
                Topo
              </a>
            </div>
          </div>
        </footer>
      )}

      {/* Lightbox Preview Modal */}
      <PreviewModal
        system={previewSystem}
        companyName={config.companyName}
        presentationMode={presentationMode}
        onClose={() => setPreviewSystemId(null)}
        onEdit={(id) => openSettings('systems', id)}
      />

      {/* Settings Drawer */}
      <SettingsDrawer
        isOpen={settingsOpen}
        initialTab={settingsTab}
        initialSystemId={editingSystemId}
        config={config}
        storageError={storageError}
        onClose={() => setSettingsOpen(false)}
        onChange={setConfig}
        onAddSystem={addNewSystem}
        onResetDefaults={() => setConfig(DEFAULT_CONFIG)}
        onImportConfig={(imported) => setConfig(imported)}
        onSignOut={() => void handleSignOut()}
      />
    </div>
  );
}
