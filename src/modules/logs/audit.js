import { AuditLogEvent } from 'discord.js';

export async function findAudit(guild, type, targetId, maxAgeMs = 15_000) {
  try {
    const logs = await guild.fetchAuditLogs({ type, limit: 10 });
    return logs.entries.find((entry) =>
      entry.target?.id === targetId && Date.now() - entry.createdTimestamp <= maxAgeMs,
    ) ?? null;
  } catch {
    return null;
  }
}

export function formatActor(entry) {
  return entry?.executorId ? `<@${entry.executorId}>` : 'inconnu';
}

export function formatReason(entry) {
  return entry?.reason ? entry.reason.replace(/[\r\n`*_<>]/g, ' ').slice(0, 200) : 'aucune';
}

export { AuditLogEvent };
