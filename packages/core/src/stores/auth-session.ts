import type { UserProfile } from '@ffapp/contracts';
import type { PlatformAdapter } from '../adapters/platform';

export interface AuthSessionState {
  user: UserProfile | null;
  accessToken: string | null;
  csrfToken: string | null;
  lastEvent: 'init' | 'authenticated' | 'logged_out';
}

export interface SyncMessage {
  type: 'LOGOUT' | 'THEME_CHANGE';
  value?: string;
}

export function createCrossTabSyncChannel(onMessage?: (msg: SyncMessage) => void): {
  broadcast: (msg: SyncMessage) => void;
  close: () => void;
} {
  if (typeof BroadcastChannel === 'undefined') {
    return {
      broadcast: () => undefined,
      close: () => undefined,
    };
  }
  const channel = new BroadcastChannel('ffapp-sync');
  if (onMessage) {
    channel.onmessage = (event: MessageEvent<SyncMessage>) => {
      if (event.data && typeof event.data.type === 'string') {
        onMessage(event.data);
      }
    };
  }
  return {
    broadcast: (msg) => channel.postMessage(msg),
    close: () => channel.close(),
  };
}

export function createAuthSessionStore(adapter?: Pick<PlatformAdapter, 'secureAuth' | 'storage'>) {
  let state: AuthSessionState = {
    user: null,
    accessToken: null,
    csrfToken: null,
    lastEvent: 'init',
  };
  const listeners = new Set<(s: AuthSessionState) => void>();

  const emit = () => {
    for (const listener of listeners) {
      listener(state);
    }
  };

  const sync = createCrossTabSyncChannel((msg) => {
    if (msg.type === 'LOGOUT') {
      void clearSession(false);
    }
  });

  async function setSession(input: {
    user: UserProfile;
    accessToken: string | null;
    csrfToken?: string | null;
  }): Promise<void> {
    if (input.accessToken && adapter?.secureAuth) {
      await adapter.secureAuth.setToken(input.accessToken);
    }
    state = {
      user: input.user,
      accessToken: input.accessToken,
      csrfToken: input.csrfToken ?? state.csrfToken,
      lastEvent: 'authenticated',
    };
    emit();
  }

  async function clearSession(broadcast = true): Promise<void> {
    if (adapter?.secureAuth) {
      await adapter.secureAuth.clearAll();
    }
    if (adapter?.storage) {
      await adapter.storage.purgeAllUserData();
    }
    state = {
      user: null,
      accessToken: null,
      csrfToken: null,
      lastEvent: 'logged_out',
    };
    if (broadcast) {
      sync.broadcast({ type: 'LOGOUT' });
    }
    emit();
  }

  return {
    getState: (): AuthSessionState => state,
    subscribe: (listener: (s: AuthSessionState) => void): (() => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setSession,
    clearSession,
    destroy: () => sync.close(),
  };
}
