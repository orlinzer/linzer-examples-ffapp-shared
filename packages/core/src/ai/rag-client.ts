export const EU_AI_ACT_ART50_NOTICE =
  'EU AI Act Article 50 Notice: You are interacting with an AI assistant. Responses carry machine-readable provenance and stay strictly inside your authorized workspace with zero third-party training.';

export interface ParsedSseEvent {
  event: string;
  data: string;
}

/**
 * Incrementally parses Server-Sent Events (SSE) text frames into `{ event, data }` pairs.
 */
export function parseSseChunk(
  buffer: string,
): { events: ParsedSseEvent[]; rest: string } {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  const rest = blocks.pop() ?? '';
  const events: ParsedSseEvent[] = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed || trimmed.startsWith(':')) {
      continue;
    }
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length > 0) {
      events.push({ event: eventName, data: dataLines.join('\n') });
    }
  }

  return { events, rest };
}

export function formatCitationLabel(index: number, title: string, score: number): string {
  return `[${index}] ${title} (${Math.round(score * 100)}%)`;
}
