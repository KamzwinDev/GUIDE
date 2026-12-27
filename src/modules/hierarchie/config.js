export const MODULE_ID = 'hierarchie';
export const CUSTOM_ID_PREFIX = 'guide:hierarchie';

export const ROLE_EMOJI_PRESETS = Object.freeze({
  ensoleillement: '<a:ensoleillement:1586562127030915233>',
  saillant: '<a:saillant:1586562139878072532>',
  eclipse: '<a:eclipse:1586562072370741478>',
  soleil: '<a:soleil:1586562151969984572>',
});

export const ROLE_EMOJI_ORDER = Object.freeze(Object.values(ROLE_EMOJI_PRESETS));

export const CATEGORY_EMOJI_PRESETS = Object.freeze({
  owner: '<:whitecrown:1586563319429464187>',
  staff: '<:shielddisc:1586563439248154718>',
});

// Emojis personnalisés créés sur le serveur à partir des icônes Lucide de assets/icons/.
export const PANEL_EMOJIS = Object.freeze({
  crown: '<:guide_crown:1586801456428753038>',
  book: '<:guide_book:1586801458299535504>',
  download: '<:guide_download:1586801460304416930>',
  settings: '<:guide_settings:1586801462447575174>',
});

export const EMOJI_PATTERN = /^<a?:[A-Za-z0-9_]{2,32}:\d{17,20}>$/;

export const ACCENT_COLORS = Object.freeze({
  Aucune: null,
  Or: 0xf5c451,
  Bleu: 0x60a5fa,
  Vert: 0x4ade80,
  Violet: 0xc084fc,
  Gris: 0x4e5058,
});

export const DEFAULT_APPEARANCE = Object.freeze({
  title: '',
  footer: '',
  showDividers: true,
  showEmptyCategories: true,
  boldHeadings: false,
  accentColor: null,
});

export const EMBED_DESCRIPTION_LIMIT = 4096;
