const LEET = Object.freeze({
  0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '+': 't',
});

export function fold(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function normalizePhrase(text) {
  return fold(text)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function validateRegex(pattern) {
  if (!pattern || pattern.length > 200) return 'L’expression régulière doit faire entre 1 et 200 caractères.';
  try {
    new RegExp(pattern, 'iu');
    return null;
  } catch {
    return 'Expression régulière invalide.';
  }
}

function deleet(text) {
  return text.replace(/[013457@$!+]/g, (char) => LEET[char] ?? char);
}

function joinSpacedLetters(text) {
  // Regroupe les suites d'au moins 3 lettres isolées : "m.o.t" ou "m o t" -> "mot".
  return text.replace(
    /(?<![\p{L}\p{N}])((?:[\p{L}\p{N}][ ._*~-]{1,2}){2,}[\p{L}\p{N}])(?![\p{L}\p{N}])/gu,
    (run) => run.replace(/[ ._*~-]+/g, ''),
  );
}

function candidates(content, antiEvasion) {
  const plain = normalizePhrase(content);
  const variants = [plain];
  if (antiEvasion && plain) {
    const spaced = joinSpacedLetters(plain);
    variants.push(
      deleet(plain),
      spaced,
      deleet(spaced),
      spaced.replace(/\s+/g, ''),
      deleet(spaced).replace(/\s+/g, ''),
    );
  }
  return [...new Set(variants.filter(Boolean))];
}

function wordPattern(phrase) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegex(phrase)}(?![\\p{L}\\p{N}])`, 'u');
}

export function detectInfraction(content, data) {
  const enabledWords = data.words.filter((entry) => entry.enabled);
  if (!enabledWords.length || !content) return null;

  const folded = fold(content);
  const variants = candidates(content, data.antiEvasion);

  for (const entry of enabledWords) {
    if (entry.mode === 'regex') {
      let pattern;
      try {
        pattern = new RegExp(entry.value, 'iu');
      } catch {
        continue;
      }
      if (pattern.test(folded)) {
        return { entry, matched: entry.label || entry.value };
      }
      continue;
    }

    const phrase = normalizePhrase(entry.value);
    if (!phrase) continue;
    const phrases = [phrase];
    if (data.antiEvasion && phrase.includes(' ')) phrases.push(phrase.replace(/\s+/g, ''));
    let patterns;
    try {
      patterns = phrases.map(wordPattern);
    } catch {
      continue;
    }
    if (variants.some((variant) => patterns.some((pattern) => pattern.test(variant)))) {
      return { entry, matched: entry.label || entry.value };
    }
  }
  return null;
}
