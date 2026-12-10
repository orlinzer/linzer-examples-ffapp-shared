import * as React from 'react';
import type {
  AiCitation,
  AiMessageDto,
  AiProvenance,
  AiSettingsResponse,
  AiThreadDto,
  AiToolApprovalDto,
  UserProfile,
} from '@ffapp/contracts';
import {
  EU_AI_ACT_ART50_NOTICE,
  createFfappI18n,
  formatCitationLabel,
  parseSseChunk,
  type SupportedLocale,
} from '@ffapp/core';
import { apiRequestJson, readCookie } from '../lib/http';
import { Button } from './Button';
import { Card } from './SystemStatusDashboard';

export interface AiAssistantPanelProps {
  apiBaseUrl: string;
  mode: 'cookie' | 'bearer';
  locale: SupportedLocale;
  user: UserProfile | null;
  accessToken: string | null;
}

export function AiAssistantPanel({
  apiBaseUrl,
  mode,
  locale,
  user,
  accessToken,
}: AiAssistantPanelProps) {
  const i18n = createFfappI18n(locale);
  const t = i18n.t.bind(i18n);

  const workspaces = user?.workspaces ?? [];
  const [selectedWid, setSelectedWid] = React.useState<string>('');
  const [settings, setSettings] = React.useState<AiSettingsResponse | null>(null);
  const [threads, setThreads] = React.useState<AiThreadDto[]>([]);
  const [activeThreadId, setActiveThreadId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<AiMessageDto[]>([]);
  const [approvals, setApprovals] = React.useState<AiToolApprovalDto[]>([]);
  const [prompt, setPrompt] = React.useState('');
  const [lastPrompt, setLastPrompt] = React.useState('');
  const [streamingText, setStreamingText] = React.useState('');
  const [streamingCitations, setStreamingCitations] = React.useState<AiCitation[]>([]);
  const [streamingProvenance, setStreamingProvenance] = React.useState<AiProvenance | null>(null);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    if (workspaces.length > 0 && !workspaces.some((w) => w.id === selectedWid)) {
      setSelectedWid(workspaces[0]!.id);
    }
  }, [workspaces, selectedWid]);

  const call = React.useCallback(
    <T,>(path: string, init?: RequestInit) => apiRequestJson<T>(apiBaseUrl, mode, accessToken, path, init),
    [apiBaseUrl, mode, accessToken],
  );

  const loadWorkspaceAi = React.useCallback(async () => {
    if (!user || !selectedWid) return;
    try {
      const [cfg, th, ap] = await Promise.all([
        call<AiSettingsResponse>(`/api/v1/workspaces/${selectedWid}/ai/settings`),
        call<AiThreadDto[]>(`/api/v1/workspaces/${selectedWid}/ai/threads`),
        call<AiToolApprovalDto[]>(`/api/v1/workspaces/${selectedWid}/ai/approvals`),
      ]);
      setSettings(cfg);
      setThreads(th);
      setApprovals(ap);
      if (activeThreadId) {
        const msgs = await call<AiMessageDto[]>(
          `/api/v1/workspaces/${selectedWid}/ai/threads/${activeThreadId}`,
        ).catch(() => []);
        setMessages(msgs);
      }
    } catch {
      // Ignore transient errors during login/switch
    }
  }, [user, selectedWid, activeThreadId, call]);

  React.useEffect(() => {
    void loadWorkspaceAi();
  }, [loadWorkspaceAi]);

  const runChat = async (textToSend: string, regenerate = false) => {
    if (!user || !selectedWid || !textToSend.trim()) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setIsStreaming(true);
    setStreamingText('');
    setStreamingCitations([]);
    setStreamingProvenance(null);
    setLastPrompt(textToSend);

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const base = apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : '');
      const headers: Record<string, string> = {
        accept: 'text/event-stream',
        'content-type': 'application/json',
      };
      if (mode === 'bearer' && accessToken) {
        headers['authorization'] = `Bearer ${accessToken}`;
      }
      if (mode === 'cookie') {
        const csrf = readCookie('ffapp_csrf');
        if (csrf) headers['x-csrf-token'] = csrf;
      }

      const res = await fetch(`${base}/api/v1/workspaces/${selectedWid}/ai/chat`, {
        method: 'POST',
        headers,
        credentials: mode === 'cookie' ? 'include' : 'omit',
        signal: ac.signal,
        body: JSON.stringify({
          thread_id: activeThreadId ?? undefined,
          message: textToSend,
          regenerate,
          acknowledge_disclosure: true,
        }),
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { detail?: string; message?: string };
        throw new Error(errJson.detail || errJson.message || `HTTP ${res.status}`);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let resolvedTid = activeThreadId;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const parsed = parseSseChunk(buf);
          buf = parsed.rest;
          for (const ev of parsed.events) {
            const payload = JSON.parse(ev.data) as Record<string, unknown>;
            if (ev.event === 'provenance') {
              setStreamingProvenance(payload as unknown as AiProvenance);
            } else if (ev.event === 'token') {
              setStreamingText((prev) => prev + String(payload['text'] ?? ''));
            } else if (ev.event === 'citations') {
              setStreamingCitations((payload['citations'] as AiCitation[] | undefined) ?? []);
            } else if (ev.event === 'refusal') {
              setStreamingText(String(payload['reason'] ?? 'Insufficient grounded evidence in workspace.'));
            } else if (ev.event === 'tool_approval_required') {
              const appr = payload['approval'] as AiToolApprovalDto | undefined;
              if (appr) {
                setApprovals((prev) => [appr, ...prev.filter((a) => a.id !== appr.id)]);
              }
            } else if (ev.event === 'done') {
              if (typeof payload['thread_id'] === 'string') {
                resolvedTid = payload['thread_id'];
                setActiveThreadId(resolvedTid);
              }
            }
          }
        }
      }

      if (!regenerate) {
        setPrompt('');
      }
      await loadWorkspaceAi();
      setStreamingText('');
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setStatusMsg('Generation stopped.');
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'AI request failed');
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleDeleteThread = async (tid: string) => {
    if (!selectedWid) return;
    try {
      await call(`/api/v1/workspaces/${selectedWid}/ai/threads/${tid}`, { method: 'DELETE' });
      if (activeThreadId === tid) {
        setActiveThreadId(null);
        setMessages([]);
      }
      setStatusMsg('AI thread permanently deleted (NFR-PRV-002).');
      await loadWorkspaceAi();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleApprovalDecision = async (aid: string, decision: 'approve' | 'reject') => {
    if (!selectedWid) return;
    try {
      await call(`/api/v1/workspaces/${selectedWid}/ai/approvals/${aid}`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      setStatusMsg(decision === 'approve' ? 'Tool action approved and executed.' : 'Tool action rejected.');
      await loadWorkspaceAi();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Decision failed');
    }
  };

  const handleFeedback = async (mid: string, rating: 1 | -1) => {
    if (!selectedWid) return;
    try {
      await call(`/api/v1/workspaces/${selectedWid}/ai/messages/${mid}/feedback`, {
        method: 'POST',
        body: JSON.stringify({ rating }),
      });
      setStatusMsg(rating === 1 ? 'Feedback saved (+1).' : 'Feedback saved (-1).');
      await loadWorkspaceAi();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Feedback failed');
    }
  };

  return (
    <Card title={`${t('ai.heading')} (Stage 7A · FR-AI-001–006)`}>
      <div style={{ display: 'grid', gap: '10px', fontSize: '12px' }}>
        <div
          role="note"
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid var(--ffapp-border-default, #cbd5e1)',
            backgroundColor: 'var(--ffapp-bg-elevated, #f8fafc)',
          }}
        >
          <strong>EU AI Act Art. 50:</strong> {settings?.eu_ai_act_art50_notice || EU_AI_ACT_ART50_NOTICE}
          <div style={{ marginTop: '4px', color: 'var(--ffapp-text-muted, #475569)' }}>
            {t('ai.zeroTrainingBadge')}
            {settings ? ` · Model: ${settings.model} (${settings.provider_mode})` : ''}
            {settings?.ai_tokens_quota
              ? ` · Tokens: ${settings.ai_tokens_quota.used_value}/${settings.ai_tokens_quota.limit_value} (${settings.ai_tokens_quota.percent_used}%)`
              : ''}
          </div>
        </div>

        {!user ? (
          <p style={{ margin: 0, color: 'var(--ffapp-text-muted, #475569)' }}>
            Sign in above to query workspace-scoped documents with grounded citations and HITL tool approvals.
          </p>
        ) : (
          <>
            {errorMsg ? (
              <p role="alert" style={{ margin: 0, color: 'var(--ffapp-status-danger, #b91c1c)' }}>
                {errorMsg}
              </p>
            ) : null}
            {statusMsg ? (
              <p role="status" style={{ margin: 0, color: 'var(--ffapp-status-success, #047857)' }}>
                {statusMsg}
              </p>
            ) : null}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <label>
                Workspace:{' '}
                <select
                  aria-label="AI Workspace Selector"
                  value={selectedWid}
                  onChange={(e) => {
                    setSelectedWid(e.target.value);
                    setActiveThreadId(null);
                    setMessages([]);
                  }}
                >
                  {workspaces.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.role})
                    </option>
                  ))}
                </select>
              </label>
              {threads.map((th) => (
                <span key={th.id} style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                  <Button
                    variant={activeThreadId === th.id ? 'primary' : 'secondary'}
                    onClick={() => setActiveThreadId(th.id)}
                  >
                    {th.title.slice(0, 24)} ({th.message_count})
                  </Button>
                  <Button variant="secondary" onClick={() => void handleDeleteThread(th.id)}>
                    {t('ai.deleteThread')}
                  </Button>
                </span>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runChat(prompt, false);
              }}
              style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
            >
              <input
                type="text"
                aria-label="AI Chat Prompt"
                placeholder={t('ai.promptPlaceholder')}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                style={{ flex: 1, minWidth: '220px', padding: '6px 8px' }}
              />
              <Button type="submit" disabled={isStreaming || !selectedWid}>
                {t('ai.send')}
              </Button>
              {isStreaming ? (
                <Button type="button" variant="secondary" onClick={handleStop}>
                  {t('ai.stop')}
                </Button>
              ) : lastPrompt ? (
                <Button type="button" variant="secondary" onClick={() => void runChat(lastPrompt, true)}>
                  {t('ai.regenerate')}
                </Button>
              ) : null}
            </form>

            {approvals.filter((a) => a.status === 'pending').length > 0 ? (
              <div style={{ display: 'grid', gap: '6px' }}>
                <strong>Pending HITL Tool Approvals (FR-AI-003):</strong>
                {approvals
                  .filter((a) => a.status === 'pending')
                  .map((a) => (
                    <div
                      key={a.id}
                      style={{
                        padding: '8px',
                        borderRadius: '6px',
                        border: '1px solid var(--ffapp-status-warn, #d97706)',
                      }}
                    >
                      <div>
                        Tool: <code>{a.tool_name}</code> · Args: <code>{JSON.stringify(a.arguments)}</code>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                        <Button onClick={() => void handleApprovalDecision(a.id, 'approve')}>
                          {t('ai.approveTool')}
                        </Button>
                        <Button variant="secondary" onClick={() => void handleApprovalDecision(a.id, 'reject')}>
                          {t('ai.rejectTool')}
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            ) : null}

            {streamingText ? (
              <div style={{ padding: '8px', border: '1px dashed var(--ffapp-border-default, #cbd5e1)' }}>
                <strong>Streaming:</strong> {streamingText}
                {streamingProvenance ? (
                  <div style={{ fontSize: '11px', color: 'var(--ffapp-text-muted, #475569)' }}>
                    Model: {streamingProvenance.model} · zero_retention={String(streamingProvenance.zero_retention)}
                  </div>
                ) : null}
                {streamingCitations.length > 0 ? (
                  <div>
                    Sources:{' '}
                    {streamingCitations.map((c) => formatCitationLabel(c.index, c.title, c.score)).join(' · ')}
                  </div>
                ) : null}
              </div>
            ) : null}

            {messages.length > 0 ? (
              <div style={{ display: 'grid', gap: '6px' }}>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid var(--ffapp-border-default, #cbd5e1)',
                    }}
                  >
                    <div>
                      <strong>{m.role}:</strong> {m.content}
                    </div>
                    {m.citations.length > 0 ? (
                      <div style={{ marginTop: '4px', color: 'var(--ffapp-text-muted, #475569)' }}>
                        Citations:{' '}
                        {m.citations.map((c) => formatCitationLabel(c.index, c.title, c.score)).join(' · ')}
                      </div>
                    ) : null}
                    {m.role === 'assistant' ? (
                      <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                        <Button variant="secondary" onClick={() => void handleFeedback(m.id, 1)}>
                          Helpful ({m.rating === 1 ? 'Selected' : '+1'})
                        </Button>
                        <Button variant="secondary" onClick={() => void handleFeedback(m.id, -1)}>
                          Unhelpful ({m.rating === -1 ? 'Selected' : '-1'})
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
    </Card>
  );
}
