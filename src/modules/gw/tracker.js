import { LIMITS } from './config.js';

// Suivi en mémoire, par giveaway actif : présence vocale de début à fin
// et nombre de messages envoyés pendant le giveaway.
const trackers = new Map();

export function initTracker(giveawayId, voiceMemberIdsAtStart) {
  trackers.set(giveawayId, {
    voiceAtStart: new Set(voiceMemberIdsAtStart),
    voiceLeftAt: new Map(),
    messageCounts: new Map(),
  });
}

export function clearTracker(giveawayId) {
  trackers.delete(giveawayId);
}

export function getTracker(giveawayId) {
  return trackers.get(giveawayId) ?? null;
}

export function recordMessage(giveawayIds, userId) {
  for (const giveawayId of giveawayIds) {
    const tracker = trackers.get(giveawayId);
    if (!tracker) continue;
    tracker.messageCounts.set(userId, (tracker.messageCounts.get(userId) ?? 0) + 1);
  }
}

export function recordVoiceState(giveawayIds, userId, oldChannelId, newChannelId) {
  for (const giveawayId of giveawayIds) {
    const tracker = trackers.get(giveawayId);
    if (!tracker) continue;
    if (oldChannelId && !newChannelId) {
      tracker.voiceLeftAt.set(userId, Date.now());
    } else if (newChannelId) {
      tracker.voiceLeftAt.delete(userId);
    }
  }
}

export function voiceConditionSatisfied(tracker, userId, { inVoiceNow, now = Date.now() } = {}) {
  if (!tracker) return true;
  if (!tracker.voiceAtStart.has(userId)) return false;
  if (!inVoiceNow) return false;
  const leftAt = tracker.voiceLeftAt.get(userId);
  // Une déconnexion brève (rejoint dans la foulée) ne bloque pas :
  // voiceLeftAt est effacé au retour en vocal, il ne reste donc ici
  // qu'un départ jamais revenu, déjà couvert par inVoiceNow.
  if (leftAt && now - leftAt > LIMITS.graceMs) return false;
  return true;
}

export function messageCount(tracker, userId) {
  return tracker?.messageCounts.get(userId) ?? 0;
}
