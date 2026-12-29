import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { PortalConfig, ProductSystem } from '../types/portal';
import { OperationType, db, handleFirestoreError } from './firebase';

const PORTAL_ID = 'main';
const PORTAL_PATH = `portals/${PORTAL_ID}`;
const SYSTEMS_PATH = `${PORTAL_PATH}/systems`;

function clampStr(value: string, max: number): string {
  return String(value ?? '').slice(0, max);
}

function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `sistema-${Date.now()}`;
}

interface RemotePortalDoc {
  ownerId: string;
  companyName: string;
  tagline: string;
  presentationLead: string;
  logoSize: PortalConfig['logoSize'];
  theme: PortalConfig['theme'];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface RemoteSystemDoc {
  ownerId: string;
  name: string;
  segment: string;
  description: string;
  url: string;
  previewMode: ProductSystem['previewMode'];
  mockupVariant: ProductSystem['mockupVariant'];
  isPinned: boolean;
  sortOrder: number;
  previewSeed?: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RemotePortalSnapshot {
  config: Pick<
    PortalConfig,
    'companyName' | 'tagline' | 'presentationLead' | 'logoSize' | 'theme'
  >;
  systems: ProductSystem[];
  createdAtMap: Record<string, Timestamp>;
  portalCreatedAt?: Timestamp;
  exists: boolean;
}

export async function loadRemotePortal(
  uid: string
): Promise<RemotePortalSnapshot | null> {
  try {
    const portalRef = doc(db, 'portals', PORTAL_ID);
    const portalSnap = await getDoc(portalRef);

    if (!portalSnap.exists()) {
      return null;
    }

    const portalData = portalSnap.data() as RemotePortalDoc;
    const systemsQuery = query(
      collection(db, 'portals', PORTAL_ID, 'systems'),
      where('ownerId', '==', uid),
      limit(50)
    );

    const systemsSnap = await getDocs(systemsQuery);
    const createdAtMap: Record<string, Timestamp> = {};

    const systemsWithOrder = systemsSnap.docs.map((docSnap) => {
      const data = docSnap.data() as RemoteSystemDoc;
      if (data.createdAt) {
        createdAtMap[docSnap.id] = data.createdAt;
      }
      return {
        sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
        system: {
          id: docSnap.id,
          name: data.name,
          segment: data.segment,
          description: data.description,
          url: data.url,
          previewMode: data.previewMode,
          mockupVariant: data.mockupVariant,
          isPinned: data.isPinned,
          previewSeed: typeof data.previewSeed === 'number' ? data.previewSeed : undefined,
        } satisfies ProductSystem,
      };
    });

    systemsWithOrder.sort((a, b) => a.sortOrder - b.sortOrder);
    const systems: ProductSystem[] = systemsWithOrder.map((entry) => entry.system);

    return {
      config: {
        companyName: portalData.companyName,
        tagline: portalData.tagline,
        presentationLead: portalData.presentationLead,
        logoSize: portalData.logoSize,
        theme: portalData.theme,
      },
      systems,
      createdAtMap,
      portalCreatedAt: portalData.createdAt,
      exists: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, PORTAL_PATH);
  }
}

export async function seedInitialRemotePortal(
  uid: string,
  config: PortalConfig
): Promise<void> {
  const portalRef = doc(db, 'portals', PORTAL_ID);
  try {
    await setDoc(portalRef, {
      ownerId: uid,
      companyName: clampStr(config.companyName.trim() || 'FTR Tecnologia', 120),
      tagline: clampStr(config.tagline, 160),
      presentationLead: clampStr(config.presentationLead, 300),
      logoSize: config.logoSize,
      theme: config.theme,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, PORTAL_PATH);
  }

  const batch = writeBatch(db);
  config.systems.slice(0, 50).forEach((sys, index) => {
    const safeId = sanitizeDocId(sys.id);
    const sysRef = doc(db, 'portals', PORTAL_ID, 'systems', safeId);
    const payload: Record<string, unknown> = {
      ownerId: uid,
      name: clampStr(sys.name.trim() || 'Sistema', 120),
      segment: clampStr(sys.segment, 100),
      description: clampStr(sys.description, 320),
      url: clampStr(sys.url, 500),
      previewMode: sys.previewMode,
      mockupVariant: sys.mockupVariant,
      isPinned: Boolean(sys.isPinned),
      sortOrder: Math.min(1000, Math.max(0, index)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof sys.previewSeed === 'number' && sys.previewSeed >= 0) {
      payload.previewSeed = sys.previewSeed;
    }
    batch.set(sysRef, payload);
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SYSTEMS_PATH);
  }
}

export async function saveRemotePortalSettings(
  config: PortalConfig
): Promise<void> {
  const portalRef = doc(db, 'portals', PORTAL_ID);
  try {
    await updateDoc(portalRef, {
      companyName: clampStr(config.companyName.trim() || 'FTR Tecnologia', 120),
      tagline: clampStr(config.tagline, 160),
      presentationLead: clampStr(config.presentationLead, 300),
      logoSize: config.logoSize,
      theme: config.theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, PORTAL_PATH);
  }
}

export async function syncRemoteSystems(
  uid: string,
  systems: ProductSystem[],
  existingIds: Set<string>
): Promise<Set<string>> {
  const nextIds = new Set<string>();
  const currentDocs = systems.slice(0, 50);

  for (let index = 0; index < currentDocs.length; index++) {
    const sys = currentDocs[index];
    const safeId = sanitizeDocId(sys.id);
    nextIds.add(safeId);
    const sysRef = doc(db, 'portals', PORTAL_ID, 'systems', safeId);

    const baseFields: Record<string, unknown> = {
      name: clampStr(sys.name.trim() || 'Sistema', 120),
      segment: clampStr(sys.segment, 100),
      description: clampStr(sys.description, 320),
      url: clampStr(sys.url, 500),
      previewMode: sys.previewMode,
      mockupVariant: sys.mockupVariant,
      isPinned: Boolean(sys.isPinned),
      sortOrder: Math.min(1000, Math.max(0, index)),
      updatedAt: serverTimestamp(),
    };
    if (typeof sys.previewSeed === 'number' && sys.previewSeed >= 0) {
      baseFields.previewSeed = sys.previewSeed;
    }

    try {
      if (existingIds.has(safeId)) {
        await updateDoc(sysRef, baseFields);
      } else {
        await setDoc(sysRef, {
          ...baseFields,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existingIds.has(safeId) ? OperationType.UPDATE : OperationType.CREATE,
        `${SYSTEMS_PATH}/${safeId}`
      );
    }
  }

  for (const oldId of existingIds) {
    if (!nextIds.has(oldId)) {
      const sysRef = doc(db, 'portals', PORTAL_ID, 'systems', oldId);
      try {
        await deleteDoc(sysRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `${SYSTEMS_PATH}/${oldId}`);
      }
    }
  }

  return nextIds;
}
