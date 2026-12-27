export const MODULE_ID = 'rpc';
export const CUSTOM_ID_PREFIX = 'guide:rpc';

export const PANEL_EMOJIS = Object.freeze({
  crown: '<:guide_crown:1586801456428753038>',
  book: '<:guide_book:1586801458299535504>',
  download: '<:guide_download:1586801460304416930>',
  settings: '<:guide_settings:1586801462447575174>',
});

export const STATUSES = Object.freeze({
  'En ligne': 'online',
  Inactif: 'idle',
  'Ne pas déranger': 'dnd',
  Invisible: 'invisible',
});

export const ACTIVITY_TYPES = Object.freeze({
  'Jouer à': 0,
  Diffuser: 1,
  Écouter: 2,
  Regarder: 3,
  'Statut personnalisé': 4,
  'Concourir à': 5,
});

export const DEFAULT_RPC = Object.freeze({
  status: 'online',
  activity: {
    name: '',
    type: 0,
    details: '',
    state: '',
    emoji: '',
    url: '',
    buttons: [],
    timestampStart: null,
  },
});

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);
