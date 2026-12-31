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
  previewUrl?: string;
  previewMode: PreviewMode;
  mockupVariant: MockupVariant;
  customImageUrl?: string;
  isPinned: boolean;
  previewSeed?: number;
}

export interface DemoRequest {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  systemInterest: string;
  preferredTime: string;
  notes: string;
  createdAt: string;
}

export interface AdminCredentials {
  username: string;
  passwordHash: string;
}

export interface PortalConfig {
  companyName: string;
  tagline: string;
  presentationLead: string;
  logoDataUrl?: string;
  logoSize: LogoSize;
  theme: ThemeMode;
  contactEmail: string;
  contactWhatsapp: string;
  adminCredentials?: AdminCredentials;
  demoRequests: DemoRequest[];
  systems: ProductSystem[];
}

export type SettingsTab =
  | 'systems'
  | 'company'
  | 'contact'
  | 'leads'
  | 'access'
  | 'export';
