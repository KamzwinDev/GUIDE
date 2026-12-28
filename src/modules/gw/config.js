export const MODULE_ID = 'gw';
export const CUSTOM_ID_PREFIX = 'guide:gw';

// Emoji personnalisé du serveur pour le panneau (SVG Lucide crown de assets/icons/).
export const PANEL_EMOJIS = Object.freeze({
  crown: '<:guide_crown:1586801456428753038>',
  book: '<:guide_book:1586801458299535504>',
});

// Emoji du serveur utilisé sur le bouton de participation du giveaway.
export const PARTICIPATE_EMOJI = '<a:BOOST:1587222468198670607>';

export const LIMITS = Object.freeze({
  maxPrizeLength: 100,
  minDurationMinutes: 1,
  maxDurationMinutes: 10_080,
  maxMinMessages: 500,
  maxDays: 3650,
  graceMs: 60_000,
});

export const EMBED_COLOR = 0xf5c451;
