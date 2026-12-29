export type PreviewMode = 'auto' | 'iframe' | 'upload' | 'mockup';

export type MockupVariant = 'split-dark' | 'slate-grid' | 'clean-light';

export type LogoSize = 'compact' | 'medium' | 'large' | 'xlarge';

export type ThemeMode = 'dark' | 'light';

export interface ProductSystem {
  id: string;
  name: string;
  segment: string;
  description: string;
  url: string;
  previewMode: PreviewMode;
  mockupVariant: MockupVariant;
  customImageUrl?: string;
  isPinned: boolean;
  previewSeed?: number;
}

export interface PortalConfig {
  companyName: string;
  tagline: string;
  presentationLead: string;
  logoDataUrl?: string;
  logoSize: LogoSize;
  theme: ThemeMode;
  systems: ProductSystem[];
}

export type SettingsTab = 'company' | 'systems' | 'export';
