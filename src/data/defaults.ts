import { MockupVariant, PortalConfig, ProductSystem } from '../types/portal';

export const STORAGE_KEY = 'ftr-tecnologia-portal-v1';

// Default initial admin credentials for unlocking Configurações (can be changed inside Configurações → Acesso)
export const DEFAULT_ADMIN_USERNAME = 'admin';
export const DEFAULT_ADMIN_PASSWORD_HASH =
  '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9'; // SHA-256 of initial default password

export const DEFAULT_CONFIG: PortalConfig = {
  companyName: 'FTR Tecnologia',
  tagline: 'Soluções em tecnologia',
  presentationLead: '',
  logoDataUrl: undefined,
  logoSize: 'large',
  theme: 'dark',
  contactEmail: 'ftrsolucoesemtecnologia@gmail.com',
  contactWhatsapp: '',
  adminCredentials: undefined,
  demoRequests: [],
  systems: [
    {
      id: 'sistema-01',
      name: 'Sistema de Gestão ERP',
      segment: 'Gestão Empresarial',
      description:
        'Controle integrado de financeiro, estoque, vendas e relatórios gerenciais em tempo real.',
      url: '',
      previewMode: 'auto',
      mockupVariant: 'split-dark',
      isPinned: true,
    },
    {
      id: 'sistema-02',
      name: 'Controle Operacional',
      segment: 'Operações e Processos',
      description:
        'Acompanhamento de equipes, fluxos de atendimento, ordens de serviço e produtividade.',
      url: '',
      previewMode: 'auto',
      mockupVariant: 'slate-grid',
      isPinned: true,
    },
    {
      id: 'sistema-03',
      name: 'Portal do Cliente',
      segment: 'Relacionamento e Acesso',
      description:
        'Ambiente exclusivo para consulta de documentos, faturas, chamados e histórico de serviços.',
      url: '',
      previewMode: 'auto',
      mockupVariant: 'clean-light',
      isPinned: true,
    },
  ],
};

export const MOCKUP_VARIANTS: { value: MockupVariant; label: string }[] = [
  { value: 'split-dark', label: 'Escuro dividido' },
  { value: 'slate-grid', label: 'Painel executivo' },
  { value: 'clean-light', label: 'Claro minimalista' },
];

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyAdminCredentials(
  username: string,
  password: string,
  config: PortalConfig
): Promise<boolean> {
  const expectedUser = (config.adminCredentials?.username || DEFAULT_ADMIN_USERNAME)
    .trim()
    .toLowerCase();
  const expectedHash =
    config.adminCredentials?.passwordHash || DEFAULT_ADMIN_PASSWORD_HASH;
  const suppliedUser = username.trim().toLowerCase();
  const suppliedHash = await sha256Hex(password);
  return suppliedUser === expectedUser && suppliedHash === expectedHash;
}

/**
 * Normalizes a user-provided URL and ensures only http/https schemes are accepted.
 */
export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function extractDisplayHost(raw: string): string {
  const normalized = normalizeUrl(raw);
  if (!normalized) return '';
  try {
    const parsed = new URL(normalized);
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    return `${parsed.hostname}${path}`.replace(/\/$/, '');
  } catch {
    return raw.trim();
  }
}

export function buildThumbnailUrl(rawUrl: string, seed?: number): string {
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) return '';
  if (!seed) return `https://image.thum.io/get/width/1200/crop/750/noanimate/${normalized}`;
  try {
    const parsed = new URL(normalized);
    parsed.searchParams.set('ftr_refresh', String(seed));
    return `https://image.thum.io/get/width/1200/crop/750/noanimate/${parsed.toString()}`;
  } catch {
    return `https://image.thum.io/get/width/1200/crop/750/noanimate/${normalized}`;
  }
}

export function loadPortalConfig(): PortalConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PortalConfig>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_CONFIG;

    const systems = Array.isArray(parsed.systems)
      ? parsed.systems
          .filter((item): item is ProductSystem => Boolean(item && item.id && item.name))
          .map((item, idx) => ({
            id: String(item.id),
            name: String(item.name),
            segment: typeof item.segment === 'string' ? item.segment : 'Sistema',
            description: typeof item.description === 'string' ? item.description : '',
            url: typeof item.url === 'string' ? item.url : '',
            previewUrl:
              typeof item.previewUrl === 'string' ? item.previewUrl : undefined,
            previewMode:
              item.previewMode === 'iframe' ||
              item.previewMode === 'upload' ||
              item.previewMode === 'mockup' ||
              item.previewMode === 'auto'
                ? item.previewMode
                : 'auto',
            mockupVariant:
              item.mockupVariant === 'split-dark' ||
              item.mockupVariant === 'slate-grid' ||
              item.mockupVariant === 'clean-light'
                ? item.mockupVariant
                : (['split-dark', 'slate-grid', 'clean-light'][idx % 3] as MockupVariant),
            customImageUrl:
              typeof item.customImageUrl === 'string' ? item.customImageUrl : undefined,
            isPinned: Boolean(item.isPinned),
            previewSeed: typeof item.previewSeed === 'number' ? item.previewSeed : undefined,
          }))
      : DEFAULT_CONFIG.systems;

    const demoRequests = Array.isArray(parsed.demoRequests)
      ? parsed.demoRequests.slice(0, 100)
      : [];

    const adminCredentials =
      parsed.adminCredentials &&
      typeof parsed.adminCredentials.username === 'string' &&
      typeof parsed.adminCredentials.passwordHash === 'string'
        ? parsed.adminCredentials
        : undefined;

    return {
      companyName:
        typeof parsed.companyName === 'string' && parsed.companyName.trim()
          ? parsed.companyName
          : DEFAULT_CONFIG.companyName,
      tagline:
        typeof parsed.tagline === 'string' ? parsed.tagline : DEFAULT_CONFIG.tagline,
      presentationLead: '',
      logoDataUrl:
        typeof parsed.logoDataUrl === 'string' ? parsed.logoDataUrl : undefined,
      logoSize:
        parsed.logoSize === 'compact' ||
        parsed.logoSize === 'medium' ||
        parsed.logoSize === 'large' ||
        parsed.logoSize === 'xlarge'
          ? parsed.logoSize
          : 'large',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      contactEmail:
        typeof parsed.contactEmail === 'string' && parsed.contactEmail.trim()
          ? parsed.contactEmail
          : DEFAULT_CONFIG.contactEmail,
      contactWhatsapp:
        typeof parsed.contactWhatsapp === 'string' ? parsed.contactWhatsapp : '',
      adminCredentials,
      demoRequests,
      systems: systems.length > 0 ? systems : DEFAULT_CONFIG.systems,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function savePortalConfig(config: PortalConfig): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Não foi possível salvar no navegador (limite de espaço atingido). Remova ou reduza imagens enviadas.',
    };
  }
}

export function compressImageFile(
  file: File,
  maxDimension: number,
  quality = 0.84,
  preserveTransparency = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Formato de imagem inválido.'));
        return;
      }

      if (file.type === 'image/svg+xml') {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível processar a imagem.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = preserveTransparency ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function downloadConfigJson(config: PortalConfig): void {
  const blob = new Blob([JSON.stringify(config, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'ftr-tecnologia-painel.json';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
