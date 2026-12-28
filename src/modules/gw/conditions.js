import { messageCount, voiceConditionSatisfied } from './tracker.js';

export function getCustomStatus(presence) {
  const activity = presence?.activities?.find((item) => item.type === 4);
  if (!activity) return null;
  const text = String(activity.state ?? '').trim();
  return text || null;
}

function foldStatus(text) {
  return String(text ?? '').trim().toLowerCase();
}

export function evaluateConditions(giveaway, { inVoiceNow, tracker, userId, hasServerTag, customStatusText }) {
  const reasons = [];
  const { conditions } = giveaway;

  if (conditions.requiredStatusText && foldStatus(customStatusText) !== foldStatus(conditions.requiredStatusText)) {
    reasons.push(`statut de profil requis : ${conditions.requiredStatusText}`);
  }
  if (conditions.requireServerTag && !hasServerTag) {
    reasons.push("tag du serveur manquant");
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
