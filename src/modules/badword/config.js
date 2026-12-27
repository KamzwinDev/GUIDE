export const MODULE_ID = 'badword';
export const CUSTOM_ID_PREFIX = 'guide:badword';

// Emojis personnalisés du serveur, générés depuis les SVG Lucide de assets/icons/.
export const PANEL_EMOJIS = Object.freeze({
  shield: '<:guide_shield:1586814884996456509>',
  book: '<:guide_book:1586801458299535504>',
  download: '<:guide_download:1586801460304416930>',
  settings: '<:guide_settings:1586801462447575174>',
});

export const WORD_MODES = Object.freeze({
  'Mot ou expression': 'word',
  'Expression régulière': 'regex',
});

export const SANCTION_LABELS = Object.freeze({
  delete: 'Suppression du message',
  warn: 'Avertissement au membre',
  timeout: 'Timeout temporaire',
  log: 'Journalisation',
});

export const LIMITS = Object.freeze({
  maxWords: 100,
  maxValueLength: 120,
  maxRegexLength: 200,
  minTimeoutMinutes: 1,
  maxTimeoutMinutes: 1440,
  cooldownMs: 45_000,
  page_size: 15,
});

export const DEFAULT_SANCTIONS = Object.freeze({
  delete: false,
  warn: false,
  timeout: false,
  timeoutMinutes: 10,
  log: true,
});

export const LOG_CHANNEL_PERMISSIONS = Object.freeze(['ViewChannel', 'SendMessages', 'EmbedLinks']);
