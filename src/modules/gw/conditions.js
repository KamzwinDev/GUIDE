import { messageCount, voiceConditionSatisfied } from './tracker.js';

const DAY_MS = 86_400_000;

export function evaluateConditions(giveaway, { memberRoleIds, inVoiceNow, tracker, userId, joinedTimestamp, createdTimestamp }) {
  const reasons = [];
  const { conditions } = giveaway;

  if (conditions.requiredRoleId && !(memberRoleIds?.has(conditions.requiredRoleId) ?? false)) {
    reasons.push('rôle requis manquant');
  }
  if (conditions.forbiddenRoleId && (memberRoleIds?.has(conditions.forbiddenRoleId) ?? false)) {
    reasons.push('rôle interdit possédé');
  }

  const voiceMode = conditions.voiceMode ?? (conditions.requireVoice ? 'whole' : 'none');
  if (voiceMode === 'whole' && !voiceConditionSatisfied(tracker, userId, { inVoiceNow })) {
    reasons.push('présence en vocal du début à la fin requise');
  }
  if (voiceMode === 'end' && !inVoiceNow) {
    reasons.push('présence en vocal à la fin du giveaway requise');
  }

  if (conditions.minMessages > 0 && messageCount(tracker, userId) < conditions.minMessages) {
    reasons.push(`au moins ${conditions.minMessages} message(s) dans le chat pendant le giveaway`);
  }

  if (conditions.minServerDays > 0) {
    const ageDays = joinedTimestamp ? (Date.now() - joinedTimestamp) / DAY_MS : -1;
    if (ageDays < conditions.minServerDays) {
      reasons.push(`membre du serveur depuis au moins ${conditions.minServerDays} jour(s)`);
    }
  }
  if (conditions.minAccountDays > 0) {
    const ageDays = createdTimestamp ? (Date.now() - createdTimestamp) / DAY_MS : -1;
    if (ageDays < conditions.minAccountDays) {
      reasons.push(`compte Discord datant d’au moins ${conditions.minAccountDays} jour(s)`);
    }
  }

  return { pass: reasons.length === 0, reasons };
}

export function pickRandom(pool, random = Math.random) {
  if (!pool.length) return null;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

export function remainingPool(giveaway) {
  const tried = new Set(giveaway.tried);
  return giveaway.entries.filter((id) => !tried.has(id));
}
