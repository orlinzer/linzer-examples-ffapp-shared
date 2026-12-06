import type { ItemDto } from '@ffapp/contracts';
import type { StorageAdapter } from '../adapters/platform';

export interface OutboxMutation {
  idempotencyKey: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
  createdAt: string;
  retries: number;
}

export interface WorkspaceCacheState {
  cachedItems: Record<string, ItemDto[]>;
  outbox: OutboxMutation[];
  drafts: Record<string, { title: string; body_markdown: string; updatedAt: string }>;
  dismissedCoachMarks: string[];
}

const CACHE_STORAGE_KEY = 'ffapp-workspace-cache-v1';

export function createWorkspaceCacheStore(storage?: Pick<StorageAdapter, 'getItem' | 'setItem' | 'purgeAllUserData'>) {
  let state: WorkspaceCacheState = {
    cachedItems: {},
    outbox: [],
    drafts: {},
    dismissedCoachMarks: [],
  };

  async function persist(): Promise<void> {
    if (storage) {
      await storage.setItem(CACHE_STORAGE_KEY, JSON.stringify(state));
    }
  }

  async function hydrate(): Promise<WorkspaceCacheState> {
    if (!storage) {
      return state;
    }
    const raw = await storage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<WorkspaceCacheState>;
        state = {
          cachedItems: parsed.cachedItems ?? {},
          outbox: parsed.outbox ?? [],
          drafts: parsed.drafts ?? {},
          dismissedCoachMarks: parsed.dismissedCoachMarks ?? [],
        };
      } catch {
        // Ignore corrupt local cache entries cleanly.
      }
    }
    return state;
  }

  async function cacheWorkspaceItems(tenantId: string, items: ItemDto[]): Promise<void> {
    state = {
      ...state,
      cachedItems: { ...state.cachedItems, [tenantId]: items },
    };
    await persist();
  }

  async function enqueueMutation(mutation: Omit<OutboxMutation, 'createdAt' | 'retries'>): Promise<void> {
    if (state.outbox.some((m) => m.idempotencyKey === mutation.idempotencyKey)) {
      return;
    }
    state = {
      ...state,
      outbox: [
        ...state.outbox,
        {
          ...mutation,
          createdAt: new Date().toISOString(),
          retries: 0,
        },
      ],
    };
    await persist();
  }

  async function flushOutbox(
    sender: (m: OutboxMutation) => Promise<boolean>,
  ): Promise<{ sent: number; remaining: number }> {
    let sent = 0;
    const remaining: OutboxMutation[] = [];
    for (const item of state.outbox) {
      try {
        const ok = await sender(item);
        if (ok) {
          sent += 1;
        } else {
          remaining.push({ ...item, retries: item.retries + 1 });
        }
      } catch {
        remaining.push({ ...item, retries: item.retries + 1 });
      }
    }
    state = { ...state, outbox: remaining };
    await persist();
    return { sent, remaining: remaining.length };
  }

  async function saveDraft(key: string, title: string, bodyMarkdown: string): Promise<void> {
    state = {
      ...state,
      drafts: {
        ...state.drafts,
        [key]: { title, body_markdown: bodyMarkdown, updatedAt: new Date().toISOString() },
      },
    };
    await persist();
  }

  async function clearDraft(key: string): Promise<void> {
    const nextDrafts = { ...state.drafts };
    delete nextDrafts[key];
    state = { ...state, drafts: nextDrafts };
    await persist();
  }

  async function dismissCoachMark(id: string): Promise<void> {
    if (!state.dismissedCoachMarks.includes(id)) {
      state = { ...state, dismissedCoachMarks: [...state.dismissedCoachMarks, id] };
      await persist();
    }
  }

  async function purgeAllUserData(): Promise<void> {
    state = { cachedItems: {}, outbox: [], drafts: {}, dismissedCoachMarks: [] };
    if (storage) {
      await storage.purgeAllUserData();
    }
  }

  return {
    getState: (): WorkspaceCacheState => state,
    hydrate,
    cacheWorkspaceItems,
    enqueueMutation,
    flushOutbox,
    saveDraft,
    clearDraft,
    dismissCoachMark,
    purgeAllUserData,
  };
}
