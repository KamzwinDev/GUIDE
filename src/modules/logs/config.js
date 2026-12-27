export const MODULE_ID = 'logs';
export const CUSTOM_ID_PREFIX = 'guide:logs';

// Emojis personnalisés du serveur, générés depuis les SVG Lucide de assets/icons/.
export const PANEL_EMOJIS = Object.freeze({
  logs: '<:guide_logs:1586844639477104771>',
  book: '<:guide_book:1586801458299535504>',
  download: '<:guide_download:1586801460304416930>',
  settings: '<:guide_settings:1586801462447575174>',
  shield: '<:guide_shield:1586814884996456509>',
});

export const CATEGORIES = Object.freeze({
  messages: 'Messages',
  moderation: 'Ban / Kick / Timeout',
  leaves: 'Départs',
  roles: 'Rôles',
});

export const CATEGORY_COLORS = Object.freeze({
  messages: 0x60a5fa,
  moderation: 0xef4444,
  leaves: 0xf59e0b,
  roles: 0xc084fc,
});

export const LOG_PERMISSIONS = Object.freeze(['ViewChannel', 'SendMessages', 'EmbedLinks']);
export const MAX_LOG_CONTENT = 400;
