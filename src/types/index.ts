// Extension-specific type definitions

export interface PageAnalysis {
  url: string;
  title: string;
  elements: number;
  images: number;
  links: number;
  forms: number;
  scripts: number;
  timestamp: string;
}

export interface PageInfo {
  url: string;
  title: string;
  domain: string;
  userAgent: string;
  timestamp: string;
  viewport: {
    width: number;
    height: number;
  };
}

export interface ExtensionSettings {
  enableNotifications: boolean;
  autoMode: boolean;
  version?: string;
}

export interface MessageRequest {
  action: string;
  data?: any;
  enabled?: boolean;
  url?: string;
}

export interface MessageResponse {
  success: boolean;
  data?: any;
  error?: string;
  enabled?: boolean;
}

export interface AnalysisData extends Omit<PageAnalysis, 'timestamp'> {
  tabId: number;
  timestamp: number;
}

export interface FeatureState {
  enabled: boolean;
  url: string;
  timestamp: number;
}

// Chrome API message types
export type ChromeMessage =
  | { action: 'analyzePage'; data?: never }
  | { action: 'toggleFeature'; data?: never }
  | { action: 'getPageInfo'; data?: never }
  | { action: 'pageAnalyzed'; data: PageAnalysis }
  | { action: 'featureToggled'; enabled: boolean; url: string }
  | { action: 'getExtensionInfo'; data?: never }
  | { action: 'ping'; data?: never };

// Storage keys
export type StorageKey =
  | 'enableNotifications'
  | 'autoMode'
  | 'version'
  | `analysis_${number}`
  | `feature_${number}`;

// Context menu IDs
export type ContextMenuId = 'analyzePage' | 'toggleFeature' | 'separator1' | 'openOptions';

// Status types for UI
export type StatusType = 'default' | 'loading' | 'success' | 'error';
