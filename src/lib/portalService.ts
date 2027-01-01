import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { DemoRequest, PortalConfig, ProductSystem } from '../types/portal';
import { OperationType, db, handleFirestoreError } from './firebase';

const PORTAL_ID = 'main';
const PORTAL_COLLECTION = 'publicPortal';
const PORTAL_PATH = `${PORTAL_COLLECTION}/${PORTAL_ID}`;
const SYSTEMS_PATH = `${PORTAL_PATH}/systems`;
const ASSETS_PATH = `${PORTAL_PATH}/assets`;
const DEMO_REQUESTS_COLLECTION = 'demoRequests';
const MAX_ASSET_CHARS = 420_000;

function clampStr(value: string, max: number): string {
  return String(value ?? '').slice(0, max);
}

function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `sistema-${Date.now()}`;
}

function shrinkDataUrl(
  dataUrl: string,
  maxDimension: number,
  preserveTransparency: boolean
): Promise<string> {
  if (dataUrl.length <= MAX_ASSET_CHARS && dataUrl.startsWith('data:image/')) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve('');
    img.onload = () => {
      const attempt = (dim: number, quality: number): string => {
        const scale = Math.min(1, dim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return '';
        if (!preserveTransparency) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        return canvas.toDataURL(
          preserveTransparency ? 'image/png' : 'image/jpeg',
          quality
        );
      };

      const steps: [number, number][] = [
        [maxDimension, 0.8],
        [Math.round(maxDimension * 0.8), 0.72],
        [Math.round(maxDimension * 0.65), 0.65],
        [520, 0.6],
      ];

      for (const [dim, quality] of steps) {
        const candidate = attempt(dim, quality);
        if (candidate && candidate.length <= MAX_ASSET_CHARS) {
          resolve(candidate);
          return;
        }
      }
      resolve('');
    };
    img.src = dataUrl;
  });
}

interface RemotePublicPortal {
  companyName: string;
  tagline: string;
  logoSize: PortalConfig['logoSize'];
  theme: PortalConfig['theme'];
  contactEmail: string;
  contactWhatsapp: string;
  hasLogoAsset: boolean;
}

interface RemotePublicSystem {
  name: string;
  segment: string;
  description: string;
  url: string;
  previewUrl?: string;
  previewMode: ProductSystem['previewMode'];
  mockupVariant: ProductSystem['mockupVariant'];
  isPinned: boolean;
  sortOrder: number;
  previewSeed?: number;
  hasCustomImage: boolean;
}

export interface LoadedPublicPortal {
  companyName: string;
  tagline: string;
  logoSize: PortalConfig['logoSize'];
  theme: PortalConfig['theme'];
  contactEmail: string;
  contactWhatsapp: string;
  logoDataUrl?: string;
  systems: ProductSystem[];
}

export async function loadPublicPortal(): Promise<LoadedPublicPortal | null> {
  try {
    const portalSnap = await getDoc(doc(db, PORTAL_COLLECTION, PORTAL_ID));
    if (!portalSnap.exists()) {
      return null;
    }

    const portalData = portalSnap.data() as RemotePublicPortal;

    let logoDataUrl: string | undefined;
    if (portalData.hasLogoAsset) {
      const logoSnap = await getDoc(
        doc(db, PORTAL_COLLECTION, PORTAL_ID, 'assets', 'logo')
      );
      if (logoSnap.exists()) {
        const raw = logoSnap.data()?.dataUrl;
        if (typeof raw === 'string' && raw.startsWith('data:image/')) {
          logoDataUrl = raw;
        }
      }
    }

    const systemsQuery = query(
      collection(db, PORTAL_COLLECTION, PORTAL_ID, 'systems'),
      where('sortOrder', '>=', 0),
      limit(50)
    );
    const systemsSnap = await getDocs(systemsQuery);

    const systemsWithOrder = await Promise.all(
      systemsSnap.docs.map(async (docSnap) => {
        const data = docSnap.data() as RemotePublicSystem;
        let customImageUrl: string | undefined;
        if (data.hasCustomImage) {
          const assetSnap = await getDoc(
            doc(db, PORTAL_COLLECTION, PORTAL_ID, 'assets', `sys-${docSnap.id}`)
          );
          if (assetSnap.exists()) {
            const raw = assetSnap.data()?.dataUrl;
            if (typeof raw === 'string' && raw.startsWith('data:image/')) {
              customImageUrl = raw;
            }
          }
        }
        return {
          sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
          system: {
            id: docSnap.id,
            name: data.name,
            segment: data.segment,
            description: data.description,
            url: data.url,
            previewUrl: data.previewUrl || undefined,
            previewMode: data.previewMode,
            mockupVariant: data.mockupVariant,
            isPinned: Boolean(data.isPinned),
            previewSeed:
              typeof data.previewSeed === 'number' ? data.previewSeed : undefined,
            customImageUrl,
          } satisfies ProductSystem,
        };
      })
    );

    systemsWithOrder.sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      companyName: portalData.companyName,
      tagline: portalData.tagline,
      logoSize: portalData.logoSize,
      theme: portalData.theme,
      contactEmail: portalData.contactEmail,
      contactWhatsapp: portalData.contactWhatsapp,
      logoDataUrl,
      systems: systemsWithOrder.map((entry) => entry.system),
    };
  } catch (error) {
    console.warn('Falha ao ler configuração pública:', error);
    return null;
  }
}

export async function publishPublicPortal(config: PortalConfig): Promise<void> {
  let compressedLogo = '';
  if (config.logoDataUrl?.startsWith('data:image/')) {
    compressedLogo = await shrinkDataUrl(config.logoDataUrl, 480, true);
  }
  const hasLogoAsset = Boolean(compressedLogo);

  try {
    if (hasLogoAsset) {
      await setDoc(doc(db, PORTAL_COLLECTION, PORTAL_ID, 'assets', 'logo'), {
        dataUrl: compressedLogo,
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, PORTAL_COLLECTION, PORTAL_ID, 'assets', 'logo')).catch(
        () => undefined
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ASSETS_PATH}/logo`);
  }

  try {
    await setDoc(doc(db, PORTAL_COLLECTION, PORTAL_ID), {
      companyName: clampStr(config.companyName.trim() || 'FTR Tecnologia', 120),
      tagline: clampStr(config.tagline, 160),
      logoSize: config.logoSize,
      theme: config.theme,
      contactEmail: clampStr(config.contactEmail, 160),
      contactWhatsapp: clampStr(config.contactWhatsapp, 32),
      hasLogoAsset,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PORTAL_PATH);
  }

  // Fetch existing system doc IDs so removed systems are cleaned up in the cloud
  const existingQuery = query(
    collection(db, PORTAL_COLLECTION, PORTAL_ID, 'systems'),
    where('sortOrder', '>=', 0),
    limit(50)
  );
  const existingSnap = await getDocs(existingQuery);
  const previousIds = new Set(existingSnap.docs.map((d) => d.id));
  const nextIds = new Set<string>();

  const systemsToPublish = config.systems.slice(0, 50);
  for (let index = 0; index < systemsToPublish.length; index++) {
    const sys = systemsToPublish[index];
    const safeId = sanitizeDocId(sys.id);
    nextIds.add(safeId);

    let compressedPreview = '';
    if (sys.customImageUrl?.startsWith('data:image/')) {
      compressedPreview = await shrinkDataUrl(sys.customImageUrl, 960, false);
    }
    const hasCustomImage = Boolean(compressedPreview);

    const assetDocId = `sys-${safeId}`;
    try {
      if (hasCustomImage) {
        await setDoc(doc(db, PORTAL_COLLECTION, PORTAL_ID, 'assets', assetDocId), {
          dataUrl: compressedPreview,
          updatedAt: serverTimestamp(),
        });
      } else {
        await deleteDoc(
          doc(db, PORTAL_COLLECTION, PORTAL_ID, 'assets', assetDocId)
        ).catch(() => undefined);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${ASSETS_PATH}/${assetDocId}`);
    }

    const payload: Record<string, unknown> = {
      name: clampStr(sys.name.trim() || 'Sistema', 120),
      segment: clampStr(sys.segment, 100),
      description: clampStr(sys.description, 320),
      url: clampStr(sys.url, 500),
      previewMode: sys.previewMode,
      mockupVariant: sys.mockupVariant,
      isPinned: Boolean(sys.isPinned),
      sortOrder: Math.min(1000, Math.max(0, index)),
      hasCustomImage,
      updatedAt: serverTimestamp(),
    };
    if (sys.previewUrl?.trim()) {
      payload.previewUrl = clampStr(sys.previewUrl.trim(), 500);
    }
    if (typeof sys.previewSeed === 'number' && sys.previewSeed >= 0) {
      payload.previewSeed = sys.previewSeed;
    }

    try {
      await setDoc(
        doc(db, PORTAL_COLLECTION, PORTAL_ID, 'systems', safeId),
        payload
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${SYSTEMS_PATH}/${safeId}`);
    }
  }

  for (const oldId of previousIds) {
    if (!nextIds.has(oldId)) {
      await deleteDoc(
        doc(db, PORTAL_COLLECTION, PORTAL_ID, 'systems', oldId)
      ).catch(() => undefined);
      await deleteDoc(
        doc(db, PORTAL_COLLECTION, PORTAL_ID, 'assets', `sys-${oldId}`)
      ).catch(() => undefined);
    }
  }
}

export async function submitPublicDemoRequest(request: DemoRequest): Promise<void> {
  const safeId = sanitizeDocId(request.id);
  try {
    await setDoc(doc(db, DEMO_REQUESTS_COLLECTION, safeId), {
      name: clampStr(request.name, 120),
      company: clampStr(request.company, 120),
      phone: clampStr(request.phone, 40),
      email: clampStr(request.email, 160),
      systemInterest: clampStr(request.systemInterest, 120),
      preferredTime: clampStr(request.preferredTime, 80),
      notes: clampStr(request.notes, 600),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Falha ao registrar pedido na nuvem:', error);
  }
}

export async function loadRemoteDemoRequests(): Promise<DemoRequest[]> {
  try {
    const q = query(
      collection(db, DEMO_REQUESTS_COLLECTION),
      where('name', '!=', ''),
      limit(100)
    );
    const snap = await getDocs(q);
    const items: DemoRequest[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const created = data.createdAt as { toDate?: () => Date } | undefined;
      return {
        id: d.id,
        name: String(data.name ?? ''),
        company: String(data.company ?? ''),
        phone: String(data.phone ?? ''),
        email: String(data.email ?? ''),
        systemInterest: String(data.systemInterest ?? ''),
        preferredTime: String(data.preferredTime ?? ''),
        notes: String(data.notes ?? ''),
        createdAt: created?.toDate
          ? created.toDate().toISOString()
          : new Date().toISOString(),
      };
    });
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, DEMO_REQUESTS_COLLECTION);
  }
}

export async function deleteRemoteDemoRequest(id: string): Promise<void> {
  const safeId = sanitizeDocId(id);
  try {
    await deleteDoc(doc(db, DEMO_REQUESTS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `${DEMO_REQUESTS_COLLECTION}/${safeId}`
    );
  }
}
