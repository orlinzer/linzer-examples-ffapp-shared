export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  purgeAllUserData(): Promise<void>;
}

export interface SecureAuthAdapter {
  getToken(): Promise<string | null>;
  setToken(token: string): Promise<void>;
  clearAll(): Promise<void>;
}

export interface NetworkStatusAdapter {
  isOnline(): Promise<boolean>;
}

export interface NotificationAdapter {
  notify(title: string, body: string, deepLink?: string): Promise<void>;
}

export interface NavigationAdapter {
  navigate(path: string): void;
}

export interface PlatformAdapter {
  platform: 'web' | 'desktop' | 'ios' | 'android';
  storage: StorageAdapter;
  secureAuth: SecureAuthAdapter;
  networkStatus: NetworkStatusAdapter;
  notifications: NotificationAdapter;
  navigation: NavigationAdapter;
}

export const queryKeys = {
  systemMeta: ['system', 'meta'] as const,
  readiness: ['system', 'readyz'] as const,
  publicConfig: ['system', 'config'] as const,
  me: ['auth', 'me'] as const,
  sessions: ['auth', 'sessions'] as const,
  identities: ['auth', 'identities'] as const,
  exportJob: (jobId: string) => ['account', 'export', jobId] as const,
  workspaces: ['workspaces'] as const,
  workspace: (wid: string) => ['workspaces', wid] as const,
  workspaceItems: (wid: string) => ['workspaces', wid, 'items'] as const,
  workspaceTrash: (wid: string) => ['workspaces', wid, 'trash'] as const,
  itemComments: (wid: string, itemId: string) => ['workspaces', wid, 'items', itemId, 'comments'] as const,
  changelog: ['system', 'changelog'] as const,
  adminAuditLogs: ['admin', 'audit-logs'] as const,
} as const;
