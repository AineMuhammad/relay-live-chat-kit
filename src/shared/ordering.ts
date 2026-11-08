/**
 * Messages carry a gap-free, per-conversation `seq` assigned by the server.
 * Optimistic messages that have not been acknowledged yet have no seq and are
 * matched to their server copy through `clientId`.
 */
interface Orderable {
  seq?: number | null;
  clientId?: string | null;
}

export function mergeMessages<T extends Orderable>(existing: readonly T[], incoming: readonly T[]): T[] {
  const bySeq = new Map<number, T>();
  const pending: T[] = [];

  for (const message of [...existing, ...incoming]) {
    if (message.seq == null) pending.push(message);
    else bySeq.set(message.seq, message);
  }

  const confirmedClientIds = new Set<string>();
  for (const message of bySeq.values()) if (message.clientId) confirmedClientIds.add(message.clientId);

  const stillPending = pending.filter((m) => !m.clientId || !confirmedClientIds.has(m.clientId));
  const confirmed = [...bySeq.values()].sort((a, b) => (a.seq as number) - (b.seq as number));
  return [...confirmed, ...dedupeByClientId(stillPending)];
}

function dedupeByClientId<T extends Orderable>(messages: T[]): T[] {
  const seen = new Set<string>();
  return messages.filter((m) => {
    if (!m.clientId) return true;
    if (seen.has(m.clientId)) return false;
    seen.add(m.clientId);
    return true;
  });
}

export function lastSeq(messages: readonly Orderable[]): number {
  return messages.reduce((max, m) => (m.seq != null && m.seq > max ? m.seq : max), 0);
}
