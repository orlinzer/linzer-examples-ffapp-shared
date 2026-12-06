import * as React from 'react';
import type {
  AdminAuditLogDto,
  AdminAuditVerifyResponse,
  ChangelogEntry,
  ImportJobDto,
  ItemActivityDto,
  ItemCommentDto,
  ItemDto,
  ItemKind,
  ItemListResponse,
  ItemReactionSummary,
  MediaAssetDto,
  MediaPresignResponse,
  SavedSearchDto,
  UserProfile,
  Visibility,
  WorkspaceDto,
} from '@ffapp/contracts';
import {
  createFfappI18n,
  createWorkspaceCacheStore,
  formatRegionalDateTime,
  type SupportedLocale,
} from '@ffapp/core';
import {
  CheckCircle2,
  Command,
  FileDown,
  FolderPlus,
  History,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Wifi,
} from 'lucide-react';
import { apiRequestJson, readCookie } from '../lib/http';
import { Button } from './Button';
import { Card, StatusPill } from './SystemStatusDashboard';

export interface WorkspaceHubPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
  onSaveLocalFile?: (filename: string, bytes: Uint8Array) => Promise<void>;
  onSelectLocalFile?: () => Promise<{ name: string; bytes: Uint8Array; mime: string } | null>;
}

const STARTER_TEMPLATES: Array<{ label: string; kind: ItemKind; title: string; body: string }> = [
  {
    label: 'Design Spec',
    kind: 'doc',
    title: 'Architecture & Security Review',
    body: '## Context\n\nCollaborate with @pro and @admin.\n\n- Tenant RLS enforced\n- Audit hash chain verified',
  },
  {
    label: 'Sprint Task',
    kind: 'task',
    title: 'Verify Stage 3 Media Pipeline',
    body: 'Upload sample JPEG and verify **EXIF removal** and **BlurHash** generation.',
  },
  {
    label: 'Team Event',
    kind: 'event',
    title: 'Release v0.3.0 Readiness Sync',
    body: 'Weekly cross-platform sync across Web, Desktop, and Mobile teams.',
  },
];

export function WorkspaceHubPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
  onSaveLocalFile,
  onSelectLocalFile,
}: WorkspaceHubPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);
  const cacheRef = React.useRef(createWorkspaceCacheStore());

  const [workspaces, setWorkspaces] = React.useState<WorkspaceDto[]>([]);
  const [activeWid, setActiveWid] = React.useState<string>('');
  const [viewTab, setViewTab] = React.useState<'items' | 'trash' | 'import' | 'regional' | 'admin'>('items');
  const [items, setItems] = React.useState<ItemDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [trashItems, setTrashItems] = React.useState<ItemDto[]>([]);
  const [selectedItem, setSelectedItem] = React.useState<ItemDto | null>(null);
  const [comments, setComments] = React.useState<ItemCommentDto[]>([]);
  const [reactions, setReactions] = React.useState<ItemReactionSummary[]>([]);
  const [activities, setActivities] = React.useState<ItemActivityDto[]>([]);
  const [assets, setAssets] = React.useState<MediaAssetDto[]>([]);
  const [savedSearches, setSavedSearches] = React.useState<SavedSearchDto[]>([]);
  const [changelog, setChangelog] = React.useState<ChangelogEntry[]>([]);
  const [showChangelog, setShowChangelog] = React.useState(false);
  const [showPalette, setShowPalette] = React.useState(false);
  const [coachDismissed, setCoachDismissed] = React.useState(false);
  const [wsConnected, setWsConnected] = React.useState(false);
  const [onlineCount, setOnlineCount] = React.useState(0);
  const [loadingItems, setLoadingItems] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [conflictItem, setConflictItem] = React.useState<ItemDto | null>(null);

  // Filters synced to URL query params in browser
  const [searchQuery, setSearchQuery] = React.useState('');
  const [kindFilter, setKindFilter] = React.useState<string>('');
  const [visFilter, setVisFilter] = React.useState<string>('');

  // Workspace create & invite state
  const [newWsName, setNewWsName] = React.useState('');
  const [inviteEmail, setInviteEmail] = React.useState('');

  // Item composer/editor state
  const [draftTitle, setDraftTitle] = React.useState('');
  const [draftBody, setDraftBody] = React.useState('');
  const [draftKind, setDraftKind] = React.useState<ItemKind>('doc');
  const [draftVis, setDraftVis] = React.useState<Visibility>('private');
  const [dirty, setDirty] = React.useState(false);
  const [commentText, setCommentText] = React.useState('');
  const [undoItemId, setUndoItemId] = React.useState<string | null>(null);

  // Bulk import state
  const [importFormat, setImportFormat] = React.useState<'csv' | 'json'>('csv');
  const [importPayload, setImportPayload] = React.useState(
    'kind,title,body_markdown,visibility\ntask,Imported Checklist Item,Generated via CSV worker,private',
  );
  const [importJob, setImportJob] = React.useState<ImportJobDto | null>(null);

  // Regional prefs state
  const [timezone, setTimezone] = React.useState(user?.timezone || 'UTC');
  const [unitSystem, setUnitSystem] = React.useState<'metric' | 'imperial'>(user?.regional_prefs.unit_system ?? 'metric');
  const [clock, setClock] = React.useState<'12h' | '24h'>(user?.regional_prefs.clock ?? '24h');
  const [currency, setCurrency] = React.useState(user?.regional_prefs.currency ?? 'USD');

  // Admin state (only used when user.is_system_admin)
  const [adminTab, setAdminTab] = React.useState<'users' | 'audit'>('users');
  const [adminUsers, setAdminUsers] = React.useState<Array<{ id: string; email: string; display_name: string }>>([]);
  const [adminWorkspaces, setAdminWorkspaces] = React.useState<WorkspaceDto[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<AdminAuditLogDto[]>([]);
  const [auditVerify, setAuditVerify] = React.useState<AdminAuditVerifyResponse | null>(null);

  const apiFetch = React.useCallback(
    async <T,>(path: string, init: RequestInit = {}): Promise<T> =>
      apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  // Keyboard shortcuts: Ctrl/Cmd+K for Command Palette, Escape to close modals
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowPalette(false);
        setShowChangelog(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load workspaces + changelog on authentication change
  const loadWorkspaces = React.useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setItems([]);
      setSelectedItem(null);
      return;
    }
    try {
      const [wsList, logList] = await Promise.all([
        apiFetch<WorkspaceDto[]>('/api/v1/workspaces'),
        apiFetch<ChangelogEntry[]>('/api/v1/changelog').catch(() => []),
      ]);
      setWorkspaces(wsList);
      setChangelog(logList);
      if (wsList.length > 0 && !activeWid) {
        setActiveWid(wsList[0]!.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspaces');
    }
  }, [user, apiFetch, activeWid]);

  React.useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  // Load items + saved searches when active workspace or filters change
  const loadWorkspaceItems = React.useCallback(
    async (cursor?: string | null, append = false) => {
      if (!user || !activeWid) {
        return;
      }
      setLoadingItems(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set('q', searchQuery.trim());
        if (kindFilter) params.set('kind', kindFilter);
        if (visFilter) params.set('visibility', visFilter);
        if (cursor) params.set('cursor', cursor);
        params.set('limit', '15');

        if (typeof window !== 'undefined' && typeof window.history?.replaceState === 'function') {
          const url = new URL(window.location.href);
          searchQuery.trim() ? url.searchParams.set('q', searchQuery.trim()) : url.searchParams.delete('q');
          kindFilter ? url.searchParams.set('kind', kindFilter) : url.searchParams.delete('kind');
          visFilter ? url.searchParams.set('visibility', visFilter) : url.searchParams.delete('visibility');
          window.history.replaceState({}, '', url.toString());
        }

        const [res, saved] = await Promise.all([
          apiFetch<ItemListResponse>(`/api/v1/workspaces/${activeWid}/items?${params.toString()}`),
          apiFetch<SavedSearchDto[]>(`/api/v1/workspaces/${activeWid}/saved-searches`).catch(() => []),
        ]);
        const nextList = append ? [...items, ...res.data] : res.data;
        setItems(nextList);
        setNextCursor(res.page.next_cursor);
        setSavedSearches(saved);
        await cacheRef.current.cacheWorkspaceItems(activeWid, nextList);
        if (nextList.length > 0 && !selectedItem) {
          setSelectedItem(nextList[0]!);
        }
      } catch (err) {
        const cached = cacheRef.current.getState().cachedItems[activeWid];
        if (cached && cached.length > 0) {
          setItems(cached);
          setNotice('Loaded cached workspace items while offline.');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load items');
        }
      } finally {
        setLoadingItems(false);
      }
    },
    [user, activeWid, searchQuery, kindFilter, visFilter, apiFetch, items, selectedItem],
  );

  React.useEffect(() => {
    void loadWorkspaceItems(null, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWid, searchQuery, kindFilter, visFilter, user?.id]);

  // Real-time WebSocket connection for active workspace (FR-UX-007 / ARC-011)
  React.useEffect(() => {
    if (!user || !activeWid || typeof WebSocket === 'undefined') {
      setWsConnected(false);
      return;
    }
    let closed = false;
    let ws: WebSocket | null = null;

    void (async () => {
      try {
        let qs = `workspace_id=${encodeURIComponent(activeWid)}`;
        if (mode === 'bearer' && accessToken) {
          const ticketRes = await apiFetch<{ ticket: string }>('/api/v1/auth/ws-ticket', {
            method: 'POST',
            body: JSON.stringify({}),
          });
          qs += `&ticket=${encodeURIComponent(ticketRes.ticket)}`;
        }
        if (closed) return;
        const baseHttp = apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
        const wsBase = baseHttp.replace(/^http/i, 'ws');
        ws = new WebSocket(`${wsBase}/ws?${qs}`);
        ws.onopen = () => {
          if (!closed) {
            setWsConnected(true);
            setOnlineCount(1);
          }
        };
        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(String(ev.data)) as { type?: string; payload?: Record<string, unknown> };
            if (msg.type === 'presence.changed' && typeof msg.payload?.['online_count'] === 'number') {
              setOnlineCount(msg.payload['online_count'] as number);
            } else if (
              msg.type &&
              ['item.created', 'item.updated', 'item.deleted', 'media.ready', 'job.progress'].includes(msg.type)
            ) {
              void loadWorkspaceItems(null, false);
            }
          } catch {
            // Ignore malformed WS frames.
          }
        };
        ws.onclose = () => {
          if (!closed) setWsConnected(false);
        };
      } catch {
        setWsConnected(false);
      }
    })();

    return () => {
      closed = true;
      ws?.close();
    };
  }, [user, activeWid, apiBaseUrl, mode, accessToken, apiFetch, loadWorkspaceItems]);

  // Hydrate item detail sub-resources (comments, reactions, activity, media)
  React.useEffect(() => {
    if (!user || !activeWid || !selectedItem) {
      return;
    }
    setDraftTitle(selectedItem.title);
    setDraftBody(selectedItem.body_markdown);
    setDraftKind(selectedItem.kind);
    setDraftVis(selectedItem.visibility);
    setDirty(false);
    setConflictItem(null);

    void (async () => {
      try {
        const [cList, rList, aList, mList] = await Promise.all([
          apiFetch<ItemCommentDto[]>(`/api/v1/workspaces/${activeWid}/items/${selectedItem.id}/comments`),
          apiFetch<ItemReactionSummary[]>(`/api/v1/workspaces/${activeWid}/items/${selectedItem.id}/reactions`),
          apiFetch<ItemActivityDto[]>(`/api/v1/workspaces/${activeWid}/items/${selectedItem.id}/activity`),
          apiFetch<MediaAssetDto[]>(`/api/v1/workspaces/${activeWid}/media?item_id=${selectedItem.id}`).catch(() => []),
        ]);
        setComments(cList);
        setReactions(rList);
        setActivities(aList);
        setAssets(mList);
      } catch {
        // Ignore transient detail load failures cleanly.
      }
    })();
  }, [user, activeWid, selectedItem, apiFetch]);

  // Debounced autosave draft in @ffapp/core workspace cache (FR-UX-021)
  React.useEffect(() => {
    if (!dirty || !activeWid) return;
    const key = selectedItem ? `item:${selectedItem.id}` : `new:${activeWid}`;
    const timer = setTimeout(() => {
      void cacheRef.current.saveDraft(key, draftTitle, draftBody);
    }, 350);
    return () => clearTimeout(timer);
  }, [dirty, activeWid, selectedItem, draftTitle, draftBody]);

  // Actions
  const createWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    setError(null);
    try {
      const ws = await apiFetch<WorkspaceDto>('/api/v1/workspaces', {
        method: 'POST',
        body: JSON.stringify({ name: newWsName.trim(), description: 'Created in Hub UI', is_public_hub: true }),
      });
      setNewWsName('');
      setWorkspaces((prev) => [...prev, ws]);
      setActiveWid(ws.id);
      setNotice(`Workspace "${ws.name}" created.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workspace creation failed');
    }
  };

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWid || !inviteEmail.trim()) return;
    try {
      const res = await apiFetch<{ email: string; dev_invite_token?: string }>(
        `/api/v1/workspaces/${activeWid}/invites`,
        { method: 'POST', body: JSON.stringify({ email: inviteEmail.trim(), role: 'member' }) },
      );
      setInviteEmail('');
      setNotice(
        res.dev_invite_token
          ? `Invite sent to ${res.email} (dev token: ${res.dev_invite_token}).`
          : `Invite sent to ${res.email}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invite failed');
    }
  };

  const createItem = async (template?: { kind: ItemKind; title: string; body: string }) => {
    if (!activeWid) return;
    setError(null);
    const idempotencyKey = crypto.randomUUID();
    try {
      const created = await apiFetch<ItemDto>(`/api/v1/workspaces/${activeWid}/items`, {
        method: 'POST',
        headers: { 'idempotency-key': idempotencyKey },
        body: JSON.stringify({
          kind: template?.kind ?? draftKind,
          title: template?.title ?? (draftTitle.trim() || 'Untitled Item'),
          body_markdown: template?.body ?? draftBody,
          visibility: draftVis,
        }),
      });
      setItems((prev) => [created, ...prev]);
      setSelectedItem(created);
      setDirty(false);
      setNotice(`Created "${created.title}".`);
    } catch (err) {
      await cacheRef.current.enqueueMutation({
        idempotencyKey,
        method: 'POST',
        path: `/api/v1/workspaces/${activeWid}/items`,
        body: { kind: template?.kind ?? draftKind, title: template?.title ?? draftTitle, body_markdown: draftBody },
      });
      setError(err instanceof Error ? err.message : 'Item queued in offline outbox');
    }
  };

  const saveItemEdit = async (force = false) => {
    if (!activeWid || !selectedItem) return;
    setError(null);
    try {
      const updated = await apiFetch<ItemDto>(`/api/v1/workspaces/${activeWid}/items/${selectedItem.id}`, {
        method: 'PATCH',
        headers: force ? {} : { 'if-match': selectedItem.etag },
        body: JSON.stringify({
          kind: draftKind,
          title: draftTitle,
          body_markdown: draftBody,
          visibility: draftVis,
        }),
      });
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      setSelectedItem(updated);
      setDirty(false);
      setConflictItem(null);
      setNotice(`Saved v${updated.version}.`);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 412) {
        setConflictItem(selectedItem);
      }
      setError(e.message);
    }
  };

  const moveItemOrder = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved!);
    setItems(copy);
  };

  const softDeleteSelected = async () => {
    if (!activeWid || !selectedItem) return;
    const id = selectedItem.id;
    await apiFetch(`/api/v1/workspaces/${activeWid}/items/${id}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((it) => it.id !== id));
    setSelectedItem(null);
    setUndoItemId(id);
    setNotice('Item moved to Trash.');
  };

  const restoreItem = async (itemId: string) => {
    if (!activeWid) return;
    const restored = await apiFetch<ItemDto>(`/api/v1/workspaces/${activeWid}/items/${itemId}/restore`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    setTrashItems((prev) => prev.filter((it) => it.id !== itemId));
    setItems((prev) => [restored, ...prev]);
    setUndoItemId(null);
    setNotice(`Restored "${restored.title}".`);
  };

  const loadTrash = async () => {
    if (!activeWid) return;
    const list = await apiFetch<ItemDto[]>(`/api/v1/workspaces/${activeWid}/trash`);
    setTrashItems(list);
  };

  const emptyTrash = async () => {
    if (!activeWid) return;
    await apiFetch(`/api/v1/workspaces/${activeWid}/trash`, { method: 'DELETE' });
    setTrashItems([]);
    setNotice('Trash permanently emptied.');
  };

  const saveSearchPreset = async () => {
    if (!activeWid) return;
    const preset = await apiFetch<SavedSearchDto>(`/api/v1/workspaces/${activeWid}/saved-searches`, {
      method: 'POST',
      body: JSON.stringify({
        name: searchQuery.trim() || `Preset (${kindFilter || 'all'})`,
        query_params: { q: searchQuery, kind: kindFilter, visibility: visFilter },
      }),
    });
    setSavedSearches((prev) => [preset, ...prev]);
    setNotice(`Saved search "${preset.name}".`);
  };

  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWid || !selectedItem || !commentText.trim()) return;
    const created = await apiFetch<ItemCommentDto>(
      `/api/v1/workspaces/${activeWid}/items/${selectedItem.id}/comments`,
      { method: 'POST', body: JSON.stringify({ body_markdown: commentText.trim() }) },
    );
    setComments((prev) => [...prev, created]);
    setCommentText('');
  };

  const toggleReaction = async (emoji: string) => {
    if (!activeWid || !selectedItem) return;
    const res = await apiFetch<ItemReactionSummary[]>(
      `/api/v1/workspaces/${activeWid}/items/${selectedItem.id}/reactions`,
      { method: 'POST', body: JSON.stringify({ emoji }) },
    );
    setReactions(res);
  };

  const uploadMediaFile = async (fileObj?: File | null) => {
    if (!activeWid) return;
    let name = fileObj?.name;
    let mime = fileObj?.type || 'application/octet-stream';
    let bytes: Uint8Array | undefined;

    if (fileObj) {
      bytes = new Uint8Array(await fileObj.arrayBuffer());
    } else if (onSelectLocalFile) {
      const chosen = await onSelectLocalFile();
      if (!chosen) return;
      name = chosen.name;
      mime = chosen.mime;
      bytes = chosen.bytes;
    }
    if (!name || !bytes) return;

    const presign = await apiFetch<MediaPresignResponse>(`/api/v1/workspaces/${activeWid}/media/presign`, {
      method: 'POST',
      body: JSON.stringify({
        filename: name,
        mime_type: mime,
        size_bytes: bytes.byteLength,
        item_id: selectedItem?.id ?? null,
      }),
    });

    const base = apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    const putHeaders: Record<string, string> = { 'content-type': mime };
    if (mode === 'bearer' && accessToken) putHeaders['authorization'] = `Bearer ${accessToken}`;
    const csrf = readCookie('ffapp_csrf');
    if (mode === 'cookie' && csrf) putHeaders['x-csrf-token'] = csrf;

    await fetch(`${base}${presign.upload_path}`, {
      method: 'PUT',
      headers: putHeaders,
      body: bytes as unknown as BodyInit,
      credentials: mode === 'cookie' ? 'include' : 'omit',
    });

    const scanned = await apiFetch<MediaAssetDto>(
      `/api/v1/workspaces/${activeWid}/media/${presign.asset.id}/complete`,
      { method: 'POST', body: JSON.stringify({}) },
    );
    setAssets((prev) => [scanned, ...prev]);
    setNotice(`Uploaded ${name} (scan: ${scanned.scan_status}).`);
  };

  const downloadPdfExport = async () => {
    if (!activeWid || !selectedItem) return;
    const base = apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    const headers: Record<string, string> = {};
    if (mode === 'bearer' && accessToken) headers['authorization'] = `Bearer ${accessToken}`;
    const res = await fetch(`${base}/api/v1/workspaces/${activeWid}/items/${selectedItem.id}/pdf`, {
      headers,
      credentials: mode === 'cookie' ? 'include' : 'omit',
    });
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (onSaveLocalFile) {
      await onSaveLocalFile(`${selectedItem.title}.pdf`, bytes);
      setNotice('Saved PDF via Desktop native dialog.');
      return;
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedItem.id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const startImport = async () => {
    if (!activeWid) return;
    const job = await apiFetch<ImportJobDto>(`/api/v1/workspaces/${activeWid}/imports`, {
      method: 'POST',
      body: JSON.stringify({ format: importFormat, payload: importPayload }),
    });
    setImportJob(job);
    setTimeout(async () => {
      const updated = await apiFetch<ImportJobDto>(`/api/v1/jobs/${job.id}`);
      setImportJob(updated);
      void loadWorkspaceItems(null, false);
    }, 450);
  };

  const saveRegional = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/v1/me', {
      method: 'PATCH',
      body: JSON.stringify({
        timezone,
        regional_prefs: { unit_system: unitSystem, clock, week_start: 'mon', currency },
      }),
    });
    setNotice('Regional & timezone preferences saved.');
  };

  const loadAdmin = async () => {
    if (!user?.is_system_admin) return;
    const [uList, wList, aList] = await Promise.all([
      apiFetch<Array<{ id: string; email: string; display_name: string }>>('/api/v1/admin/users'),
      apiFetch<WorkspaceDto[]>('/api/v1/admin/workspaces'),
      apiFetch<AdminAuditLogDto[]>('/api/v1/admin/audit-logs'),
    ]);
    setAdminUsers(uList);
    setAdminWorkspaces(wList);
    setAuditLogs(aList);
  };

  const verifyAuditChain = async () => {
    const res = await apiFetch<AdminAuditVerifyResponse>('/api/v1/admin/audit-logs/verify');
    setAuditVerify(res);
  };

  if (!user) {
    return (
      <Card>
        <p className="text-sm text-[var(--ff-text-muted)]">
          Sign in above (e.g., <strong>pro@linzerhub.local</strong> or <strong>admin@linzerhub.local</strong> with{' '}
          <code>Password123!</code>) to explore Stage 3 Workspaces, Items, Media Pipeline, Realtime Sync, and Admin Console.
        </p>
      </Card>
    );
  }

  return (
    <section aria-label={t('workspace.heading')} className="space-y-4">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:inline-block focus:rounded focus:bg-[var(--ff-accent)] focus:px-3 focus:py-1 focus:text-white"
      >
        Skip to Workspace Content
      </a>

      {notice && (
        <div role="status" aria-live="polite" className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          <span>{notice}</span>
          {undoItemId && (
            <Button variant="secondary" onClick={() => void restoreItem(undoItemId)}>
              <RotateCcw className="h-3.5 w-3.5" /> {t('trash.undoDelete')}
            </Button>
          )}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {!coachDismissed && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ff-accent)]">
              <Sparkles className="me-1 inline h-3.5 w-3.5" /> {t('onboarding.heading')}
            </p>
            <p className="mt-1 text-xs text-[var(--ff-text-muted)]">
              Press <kbd className="rounded border px-1">Ctrl/Cmd+K</kbd> for quick actions, create items from templates, or drop files for EXIF stripping & AV scanning.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setShowChangelog(true)}>
              <History className="h-3.5 w-3.5" /> What&apos;s New
            </Button>
            <Button variant="secondary" onClick={() => setShowPalette(true)}>
              <Command className="h-3.5 w-3.5" /> Palette
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setCoachDismissed(true);
                void cacheRef.current.dismissCoachMark('stage3-intro');
              }}
            >
              {t('onboarding.dismissCoachMark')}
            </Button>
          </div>
        </Card>
      )}

      {/* Workspace Header Bar */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="ws-select" className="text-xs font-medium text-[var(--ff-text-muted)]">
              Workspace:
            </label>
            <select
              id="ws-select"
              value={activeWid}
              onChange={(e) => {
                setActiveWid(e.target.value);
                setSelectedItem(null);
              }}
              className="rounded-md border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2.5 py-1.5 text-sm"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({ws.role ?? 'member'})
                </option>
              ))}
            </select>
            <StatusPill
              label={`${wsConnected ? t('workspace.wsConnected') : 'WS Offline'} (${onlineCount})`}
              status={wsConnected ? 'ok' : 'degraded'}
            />
          </div>

          <nav aria-label="Workspace Sections" className="flex flex-wrap gap-1.5">
            {(['items', 'trash', 'import', 'regional'] as const).map((tabKey) => (
              <Button
                key={tabKey}
                variant={viewTab === tabKey ? 'primary' : 'secondary'}
                onClick={() => {
                  setViewTab(tabKey);
                  if (tabKey === 'trash') void loadTrash();
                }}
              >
                {tabKey === 'items' && 'Items'}
                {tabKey === 'trash' && t('trash.heading')}
                {tabKey === 'import' && 'Bulk Import'}
                {tabKey === 'regional' && 'Regional Prefs'}
              </Button>
            ))}
            {user.is_system_admin && (
              <Button
                variant={viewTab === 'admin' ? 'primary' : 'secondary'}
                onClick={() => {
                  setViewTab('admin');
                  void loadAdmin();
                }}
              >
                <Shield className="h-3.5 w-3.5" /> {t('admin.heading')}
              </Button>
            )}
          </nav>
        </div>

        <div className="mt-3 grid gap-2 border-t border-[var(--ff-border)] pt-3 md:grid-cols-2">
          <form onSubmit={createWorkspace} className="flex gap-2">
            <input
              aria-label="New Workspace Name"
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="New workspace name..."
              className="flex-1 rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2.5 py-1.5 text-xs"
            />
            <Button type="submit" variant="secondary">
              <FolderPlus className="h-3.5 w-3.5" /> {t('workspace.createWorkspace')}
            </Button>
          </form>
          <form onSubmit={sendInvite} className="flex gap-2">
            <input
              aria-label="Invite Member Email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="Invite member email..."
              className="flex-1 rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2.5 py-1.5 text-xs"
            />
            <Button type="submit" variant="secondary">
              <UserPlus className="h-3.5 w-3.5" /> {t('workspace.inviteMember')}
            </Button>
          </form>
        </div>
      </Card>

      <div id="workspace-main">
        {viewTab === 'items' && (
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Sidebar: Search + Virtualized Item List */}
            <aside aria-label="Item List" className="space-y-3 lg:col-span-5">
              <Card className="space-y-2.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute start-2.5 top-2 h-3.5 w-3.5 text-[var(--ff-text-muted)]" />
                    <input
                      aria-label="Search Workspace Items"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('workspace.searchPlaceholder')}
                      className="w-full rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] py-1.5 pe-2.5 ps-8 text-xs"
                    />
                  </div>
                  <Button variant="secondary" onClick={() => void saveSearchPreset()}>
                    Save
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Filter by Kind"
                    value={kindFilter}
                    onChange={(e) => setKindFilter(e.target.value)}
                    className="rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2 py-1 text-xs"
                  >
                    <option value="">All Kinds</option>
                    <option value="doc">Doc</option>
                    <option value="note">Note</option>
                    <option value="task">Task</option>
                    <option value="event">Event</option>
                  </select>
                  <select
                    aria-label="Filter by Visibility"
                    value={visFilter}
                    onChange={(e) => setVisFilter(e.target.value)}
                    className="rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2 py-1 text-xs"
                  >
                    <option value="">All Visibility</option>
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="followers">Followers</option>
                    <option value="public">Public</option>
                  </select>
                  {savedSearches.slice(0, 3).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery(String(s.query_params['q'] ?? ''));
                        setKindFilter(String(s.query_params['kind'] ?? ''));
                      }}
                      className="rounded-full border border-[var(--ff-border)] px-2 py-0.5 text-[11px] hover:bg-[var(--ff-accent)]/10"
                    >
                      {s.name}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 border-t border-[var(--ff-border)] pt-2">
                  {STARTER_TEMPLATES.map((tpl) => (
                    <Button key={tpl.label} variant="secondary" onClick={() => void createItem(tpl)}>
                      <Plus className="h-3 w-3" /> {tpl.label}
                    </Button>
                  ))}
                </div>

                {loadingItems ? (
                  <div className="space-y-2 py-2" aria-busy="true">
                    <div className="h-10 animate-pulse rounded bg-[var(--ff-border)]/40" />
                    <div className="h-10 animate-pulse rounded bg-[var(--ff-border)]/40" />
                  </div>
                ) : items.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--ff-text-muted)]">{t('workspace.emptyState')}</p>
                ) : (
                  <ul className="max-h-96 space-y-1.5 overflow-y-auto pe-1">
                    {items.map((item, idx) => (
                      <li
                        key={item.id}
                        className={`flex items-center justify-between rounded-md border p-2 text-xs ${
                          selectedItem?.id === item.id
                            ? 'border-[var(--ff-accent)] bg-[var(--ff-accent)]/10'
                            : 'border-[var(--ff-border)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="flex-1 text-start focus-visible:outline-none"
                        >
                          <div className="font-semibold">{item.title}</div>
                          <div className="text-[11px] text-[var(--ff-text-muted)]">
                            {item.kind} · {item.visibility} · {item.etag} ·{' '}
                            {formatRegionalDateTime(item.updated_at, {
                              locale,
                              timezone: user.timezone || 'UTC',
                              clock: user.regional_prefs.clock,
                              unit_system: user.regional_prefs.unit_system,
                              currency: user.regional_prefs.currency as 'USD' | 'EUR' | 'ILS',
                            })}
                          </div>
                        </button>
                        <div className="flex flex-col gap-0.5 ps-2">
                          <button
                            type="button"
                            aria-label={`Move ${item.title} up`}
                            onClick={() => moveItemOrder(idx, -1)}
                            className="rounded px-1 text-[10px] hover:bg-[var(--ff-border)]"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${item.title} down`}
                            onClick={() => moveItemOrder(idx, 1)}
                            className="rounded px-1 text-[10px] hover:bg-[var(--ff-border)]"
                          >
                            ↓
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {nextCursor && (
                  <Button variant="secondary" onClick={() => void loadWorkspaceItems(nextCursor, true)}>
                    Load More
                  </Button>
                )}
              </Card>
            </aside>

            {/* Editor & Collaboration Panel */}
            <main className="space-y-3 lg:col-span-7">
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSelectedItem(null);
                        setDraftTitle('');
                        setDraftBody('');
                        setDirty(false);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> {t('editor.newItem')}
                    </Button>
                    {dirty && <span className="text-[11px] text-amber-600">{t('editor.saveDraft')}</span>}
                  </div>
                  {selectedItem && (
                    <div className="flex flex-wrap gap-1.5">
                      <Button variant="secondary" onClick={() => void downloadPdfExport()}>
                        <FileDown className="h-3.5 w-3.5" /> {t('editor.exportPdf')}
                      </Button>
                      <Button variant="secondary" onClick={() => void softDeleteSelected()}>
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </div>
                  )}
                </div>

                {conflictItem && (
                  <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500 bg-amber-500/10 p-2 text-xs">
                    <span>{t('editor.conflictBanner')}</span>
                    <div className="flex gap-1.5">
                      <Button variant="secondary" onClick={() => void loadWorkspaceItems(null, false)}>
                        Reload
                      </Button>
                      <Button variant="primary" onClick={() => void saveItemEdit(true)}>
                        Force Save
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid gap-2 md:grid-cols-3">
                  <input
                    aria-label="Item Title"
                    value={draftTitle}
                    onChange={(e) => {
                      setDraftTitle(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="Item title..."
                    className="rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2.5 py-1.5 text-sm md:col-span-2"
                  />
                  <div className="flex gap-1">
                    <select
                      aria-label="Item Kind"
                      value={draftKind}
                      onChange={(e) => {
                        setDraftKind(e.target.value as ItemKind);
                        setDirty(true);
                      }}
                      className="flex-1 rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2 py-1 text-xs"
                    >
                      <option value="doc">doc</option>
                      <option value="note">note</option>
                      <option value="task">task</option>
                      <option value="event">event</option>
                    </select>
                    <select
                      aria-label="Item Visibility"
                      value={draftVis}
                      onChange={(e) => {
                        setDraftVis(e.target.value as Visibility);
                        setDirty(true);
                      }}
                      className="flex-1 rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2 py-1 text-xs"
                    >
                      <option value="private">private</option>
                      <option value="unlisted">unlisted</option>
                      <option value="followers">followers</option>
                      <option value="public">public</option>
                    </select>
                  </div>
                </div>

                <textarea
                  aria-label="Markdown Content"
                  rows={5}
                  value={draftBody}
                  onChange={(e) => {
                    setDraftBody(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Write Markdown with @mentions..."
                  className="w-full rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] p-2.5 font-mono text-xs"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer rounded border border-[var(--ff-border)] px-2.5 py-1 text-xs hover:bg-[var(--ff-accent)]/10">
                      <Paperclip className="me-1 inline h-3.5 w-3.5" /> {t('media.uploadLabel')}
                      <input
                        type="file"
                        className="sr-only"
                        onChange={(e) => void uploadMediaFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                    {onSelectLocalFile && (
                      <Button variant="secondary" onClick={() => void uploadMediaFile(null)}>
                        Native Open Dialog
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="primary"
                    onClick={() => void (selectedItem ? saveItemEdit(false) : createItem())}
                  >
                    {selectedItem ? t('editor.publish') : t('editor.newItem')}
                  </Button>
                </div>

                {selectedItem && (
                  <>
                    <div
                      className="rounded border border-[var(--ff-border)] bg-[var(--ff-bg)] p-2.5 text-xs"
                      dangerouslySetInnerHTML={{ __html: selectedItem.body_html_sanitized }}
                    />

                    {/* Reactions */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {['👍', '🚀', '✅'].map((emoji) => {
                        const match = reactions.find((r) => r.emoji === emoji);
                        return (
                          <Button key={emoji} variant="secondary" onClick={() => void toggleReaction(emoji)}>
                            {emoji} {match?.count ?? 0}
                          </Button>
                        );
                      })}
                    </div>

                    {/* Attached Media */}
                    {assets.length > 0 && (
                      <div className="space-y-1 border-t border-[var(--ff-border)] pt-2">
                        <p className="text-xs font-semibold">Attached Media</p>
                        {assets.map((a) => (
                          <div key={a.id} className="flex items-center justify-between text-xs">
                            <span>
                              {a.mime_type} ({a.size_bytes} B) · BlurHash: <code>{a.blurhash ?? 'pending'}</code>
                            </span>
                            <StatusPill
                              label={a.scan_status}
                              status={a.scan_status === 'available' ? 'ok' : a.scan_status === 'infected' ? 'down' : 'degraded'}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Comments & Activity */}
                    <div className="space-y-2 border-t border-[var(--ff-border)] pt-2">
                      <p className="text-xs font-semibold">{t('editor.commentsHeading')}</p>
                      <form onSubmit={postComment} className="flex gap-2">
                        <input
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Add comment with @mentions..."
                          className="flex-1 rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2 py-1 text-xs"
                        />
                        <Button type="submit" variant="secondary">
                          <Send className="h-3 w-3" /> Post
                        </Button>
                      </form>
                      <ul className="space-y-1 text-xs">
                        {comments.map((c) => (
                          <li key={c.id} className="rounded border border-[var(--ff-border)] p-1.5">
                            <span className="font-semibold">{c.author_name}: </span>
                            <span dangerouslySetInnerHTML={{ __html: c.body_html_sanitized }} />
                          </li>
                        ))}
                      </ul>
                      {activities.length > 0 && (
                        <p className="text-[11px] text-[var(--ff-text-muted)]">
                          Latest activity: {activities[0]?.action} ({activities[0]?.created_at})
                        </p>
                      )}
                    </div>
                  </>
                )}
              </Card>
            </main>
          </div>
        )}

        {viewTab === 'trash' && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t('trash.heading')}</h3>
              <Button variant="secondary" onClick={() => void emptyTrash()}>
                <Trash2 className="h-3.5 w-3.5" /> {t('trash.emptyTrash')}
              </Button>
            </div>
            {trashItems.length === 0 ? (
              <p className="text-xs text-[var(--ff-text-muted)]">Recycle bin is empty.</p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {trashItems.map((it) => (
                  <li key={it.id} className="flex items-center justify-between rounded border border-[var(--ff-border)] p-2">
                    <span>
                      <strong>{it.title}</strong> ({it.kind})
                    </span>
                    <Button variant="secondary" onClick={() => void restoreItem(it.id)}>
                      <RotateCcw className="h-3 w-3" /> {t('trash.restore')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {viewTab === 'import' && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">CSV / JSON Bulk Import (BullMQ Async Worker)</h3>
              <select
                value={importFormat}
                onChange={(e) => setImportFormat(e.target.value as 'csv' | 'json')}
                className="rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] px-2 py-1 text-xs"
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
            </div>
            <textarea
              rows={4}
              value={importPayload}
              onChange={(e) => setImportPayload(e.target.value)}
              className="w-full rounded border border-[var(--ff-border)] bg-[var(--ff-surface)] p-2 font-mono text-xs"
            />
            <div className="flex items-center gap-3">
              <Button variant="primary" onClick={() => void startImport()}>
                <Upload className="h-3.5 w-3.5" /> Start Import Job
              </Button>
              {importJob && (
                <span className="text-xs">
                  Status: <strong>{importJob.status}</strong> ({importJob.progress_pct}%)
                </span>
              )}
            </div>
          </Card>
        )}

        {viewTab === 'regional' && (
          <Card>
            <form onSubmit={saveRegional} className="space-y-3 text-xs">
              <h3 className="text-sm font-semibold">{t('regional.heading')}</h3>
              <div className="grid gap-2 md:grid-cols-4">
                <input value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="Timezone" className="rounded border border-[var(--ff-border)] p-1.5" />
                <select value={unitSystem} onChange={(e) => setUnitSystem(e.target.value as 'metric' | 'imperial')} className="rounded border border-[var(--ff-border)] p-1.5">
                  <option value="metric">Metric (km)</option>
                  <option value="imperial">Imperial (mi)</option>
                </select>
                <select value={clock} onChange={(e) => setClock(e.target.value as '12h' | '24h')} className="rounded border border-[var(--ff-border)] p-1.5">
                  <option value="24h">24h</option>
                  <option value="12h">12h</option>
                </select>
                <input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={3} className="rounded border border-[var(--ff-border)] p-1.5" />
              </div>
              <Button type="submit" variant="primary">
                <CheckCircle2 className="h-3.5 w-3.5" /> {t('regional.savePrefs')}
              </Button>
            </form>
          </Card>
        )}

        {viewTab === 'admin' && user.is_system_admin && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t('admin.heading')} (Stage 3 Scope Only)</h3>
              <div className="flex gap-1.5">
                <Button variant={adminTab === 'users' ? 'primary' : 'secondary'} onClick={() => setAdminTab('users')}>
                  {t('admin.usersTab')}
                </Button>
                <Button variant={adminTab === 'audit' ? 'primary' : 'secondary'} onClick={() => setAdminTab('audit')}>
                  {t('admin.auditTab')}
                </Button>
              </div>
            </div>
            {adminTab === 'users' ? (
              <div className="grid gap-3 text-xs md:grid-cols-2">
                <div>
                  <p className="mb-1 font-semibold">Users ({adminUsers.length})</p>
                  <ul className="space-y-1">
                    {adminUsers.map((u) => (
                      <li key={u.id} className="rounded border border-[var(--ff-border)] p-1.5">
                        {u.display_name} ({u.email})
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1 font-semibold">Workspaces ({adminWorkspaces.length})</p>
                  <ul className="space-y-1">
                    {adminWorkspaces.map((w) => (
                      <li key={w.id} className="rounded border border-[var(--ff-border)] p-1.5">
                        {w.name} (<code>{w.slug}</code>)
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <Button variant="secondary" onClick={() => void verifyAuditChain()}>
                    {t('admin.verifyChain')}
                  </Button>
                  {auditVerify && (
                    <StatusPill
                      label={`Chain ${auditVerify.valid ? 'VALID' : 'BROKEN'} (${auditVerify.checked_rows} rows)`}
                      status={auditVerify.valid ? 'ok' : 'down'}
                    />
                  )}
                </div>
                <ul className="max-h-64 space-y-1 overflow-y-auto">
                  {auditLogs.map((a) => (
                    <li key={a.id} className="rounded border border-[var(--ff-border)] p-1.5 font-mono text-[11px]">
                      {a.action} · {a.target_type}:{a.target_id.slice(0, 8)} · hash:{a.row_hash.slice(0, 12)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        )}
      </div>

      {/* Command Palette Modal (FR-UX-016) */}
      {showPalette && (
        <div role="dialog" aria-label={t('palette.title')} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md space-y-2">
            <div className="flex items-center justify-between">
              <strong className="text-sm">{t('palette.title')}</strong>
              <Button variant="secondary" onClick={() => setShowPalette(false)}>
                Esc
              </Button>
            </div>
            <div className="grid gap-1.5 text-xs">
              <Button variant="secondary" onClick={() => { setShowPalette(false); void createItem(STARTER_TEMPLATES[0]); }}>
                Create Design Spec from Template
              </Button>
              <Button variant="secondary" onClick={() => { setShowPalette(false); setViewTab('trash'); void loadTrash(); }}>
                Open Recycle Bin
              </Button>
              <Button variant="secondary" onClick={() => { setShowPalette(false); setShowChangelog(true); }}>
                Open Release Changelog
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Changelog Modal (FR-UX-002) */}
      {showChangelog && (
        <div role="dialog" aria-label={t('changelog.heading')} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-sm">{t('changelog.heading')}</strong>
              <Button variant="secondary" onClick={() => setShowChangelog(false)}>
                Close
              </Button>
            </div>
            <ul className="space-y-2 text-xs">
              {changelog.map((c) => (
                <li key={c.version} className="rounded border border-[var(--ff-border)] p-2">
                  <div className="font-semibold">
                    {c.version} — {c.title} ({c.date})
                  </div>
                  <ul className="mt-1 list-disc ps-4 text-[var(--ff-text-muted)]">
                    {c.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </section>
  );
}
