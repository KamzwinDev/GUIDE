import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { ACTIVITY_TYPES, CUSTOM_ID_PREFIX, PANEL_EMOJIS, STATUSES } from './config.js';

const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

export function customId(...parts) {
  return [CUSTOM_ID_PREFIX, ...parts].join(':');
}

export function panelFlags() {
  return MessageFlags.IsComponentsV2;
}

export function backButton(target = 'panel', label = 'Retour', emoji = null) {
  const button = new ButtonBuilder()
    .setCustomId(customId(target))
    .setLabel(label)
    .setStyle(ButtonStyle.Secondary);
  if (emoji) button.setEmoji(emoji);
  return new ActionRowBuilder().addComponents(button);
}

export async function buildMainPanel(data) {
  const activity = data.activity?.name
    ? `${data.activity.name}${data.activity.details ? ` — ${data.activity.details}` : ''}`
    : 'aucune activité';

  const container = new ContainerBuilder()
    .setAccentColor(0xf5c451)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${PANEL_EMOJIS.settings} RPC — GUIDE\nStatut : ${data.status} · Activité : ${activity}`,
      ),
    )
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('presence'))
          .setEmoji(PANEL_EMOJIS.book)
          .setLabel('Présence')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('profile'))
          .setEmoji(PANEL_EMOJIS.settings)
          .setLabel('Profil')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('aide'))
          .setEmoji(PANEL_EMOJIS.crown)
          .setLabel('Aide')
          .setStyle(ButtonStyle.Secondary),
      ),
    );

  return {
    components: [container],
    files: [],
    flags: panelFlags(),
  };
}

export async function buildPresencePanel(data, { note = '' } = {}) {
  const a = data.activity;
  const summary = [
    `## ${PANEL_EMOJIS.book} Présence`,
    `Statut : **${data.status}**`,
    a.name
      ? `Activité : **${a.name}** (type ${ACTIVITY_TYPES[Object.keys(ACTIVITY_TYPES).find((k) => ACTIVITY_TYPES[k] === a.type)] ?? a.type})`
      : 'Activité : aucune',
    a.details ? `Détails : ${a.details}` : '',
    a.state ? `État : ${a.state}` : '',
    a.emoji ? `Emoji : ${a.emoji}` : '',
    a.buttons?.length ? `Boutons : ${a.buttons.length}` : '',
    note ? `**${note}**` : '',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0x60a5fa)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(summary))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('status'))
          .setPlaceholder('Choisir un statut')
          .addOptions(Object.entries(STATUSES).map(([label, value]) =>
            new StringSelectMenuOptionBuilder().setLabel(label).setValue(value),
          )),
      ),
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('type'))
          .setPlaceholder('Type d’activité')
          .addOptions(Object.entries(ACTIVITY_TYPES).map(([label, value]) =>
            new StringSelectMenuOptionBuilder().setLabel(label).setValue(String(value)),
          )),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('modal', 'activitymain'))
          .setLabel('Texte de l’activité')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(customId('modal', 'activityextra'))
          .setLabel('Options avancées')
          .setStyle(ButtonStyle.Secondary),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('clearactivity'))
          .setLabel('Effacer l’activité')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId(customId('reset'))
          .setLabel('Réinitialiser')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(backButton('panel', 'Menu RPC'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildProfilePanel(client, data, { note = '' } = {}) {
  const me = client.user;
  const summary = [
    `## ${PANEL_EMOJIS.settings} Profil de GUIDE`,
    `Pseudo : **${me?.username ?? '—'}**`,
    `Surnom sur ce serveur : ${me ? 'modifiable' : '—'}`,
    `Avatar : ${me?.avatar ? 'défini' : 'par défaut'}`,
    `Bannière : ${me?.banner ? 'définie' : 'aucune'}`,
    note ? `**${note}**` : '',
    '',
    'Pour l’avatar ou la bannière, colle une URL ou fais `-rpc avatar` / `-rpc banner` avec une image jointe.',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(summary))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(customId('modal', 'avatar')).setLabel('Avatar').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('modal', 'banner')).setLabel('Bannière').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('modal', 'username')).setLabel('Pseudo').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('modal', 'nickname')).setLabel('Surnom').setStyle(ButtonStyle.Secondary),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(customId('modal', 'description')).setLabel('Bio').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('modal', 'accentColor')).setLabel('Couleur').setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(backButton('panel', 'Menu RPC'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildHelpPanel() {
  const content = [
    `## ${PANEL_EMOJIS.crown} Aide — RPC`,
    '',
    'Le module RPC pilote la présence et le profil de GUIDE.',
    '',
    '### Présence',
    'Statut (en ligne, inactif, ne pas déranger, invisible) et activité : nom, type, détails, état, emoji, URL de stream, minuteur et jusqu’à deux boutons.',
    'La configuration est restaurée à chaque démarrage du bot.',
    '',
    '### Profil',
    'Avatar, bannière, pseudo du compte, surnom sur le serveur, bio et couleur d’accent.',
    'Commandes rapides : `-rpc avatar`, `-rpc banner`, `-rpc status <statut>`, `-rpc activity <texte>`, `-rpc reset`.',
    '',
    '### Limites Discord',
    'Le changement de pseudo est limité à deux fois par heure. Certains champs de profil (bio, couleur) et les boutons d’activité peuvent nécessiter un bot vérifié ; si Discord les refuse, un message d’erreur précis est affiché.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0x4ade80)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addActionRowComponents(backButton('panel', 'Menu RPC'));

  return { components: [container], files: [], flags: panelFlags() };
}
