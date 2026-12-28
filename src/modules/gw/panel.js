import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  EmbedBuilder,
  MessageFlags,
  RoleSelectMenuBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { CUSTOM_ID_PREFIX, EMBED_COLOR, PANEL_EMOJIS, PARTICIPATE_EMOJI } from './config.js';

const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

export function customId(...parts) {
  return [CUSTOM_ID_PREFIX, ...parts].join(':');
}

export function panelFlags() {
  return MessageFlags.IsComponentsV2;
}

export function backButton(target, label = 'Retour') {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(customId(target)).setLabel(label).setStyle(ButtonStyle.Secondary),
  );
}

function clean(text, max = 70) {
  return String(text ?? '').replace(/[\r\n`*_<>@]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) || '—';
}

export const VOICE_MODE_LABELS = Object.freeze({
  none: 'Aucune condition vocale',
  whole: 'En vocal du début à la fin',
  end: 'En vocal seulement à la fin',
});

export function conditionsLines(giveaway) {
  const { conditions } = giveaway;
  const lines = [];
  if (conditions.requiredRoleId) lines.push(`Rôle requis : <@&${conditions.requiredRoleId}>`);
  if (conditions.forbiddenRoleId) lines.push(`Rôle interdit : <@&${conditions.forbiddenRoleId}>`);
  const voiceMode = conditions.voiceMode ?? (conditions.requireVoice ? 'whole' : 'none');
  if (voiceMode !== 'none') lines.push(VOICE_MODE_LABELS[voiceMode] ?? VOICE_MODE_LABELS.whole);
  if (conditions.minMessages > 0) lines.push(`${conditions.minMessages} message(s) minimum dans le chat pendant le giveaway`);
  if (conditions.minServerDays > 0) lines.push(`Sur le serveur depuis au moins ${conditions.minServerDays} jour(s)`);
  if (conditions.minAccountDays > 0) lines.push(`Compte Discord datant d’au moins ${conditions.minAccountDays} jour(s)`);
  return lines;
}

export function conditionsSummary(giveaway) {
  const lines = conditionsLines(giveaway);
  return lines.length ? lines.join(', ') : 'aucune condition particulière';
}

function emojiImageUrl() {
  const match = String(PARTICIPATE_EMOJI ?? '').match(/^<(a?):[^:]+:(\d{17,20})>$/);
  if (!match) return null;
  return `https://cdn.discordapp.com/emojis/${match[2]}.${match[1] === 'a' ? 'gif' : 'png'}`;
}

export async function buildMainPanel(data) {
  const active = data.giveaways.filter((gw) => gw.status === 'active');
  const content = [
    `## ${PANEL_EMOJIS.crown} Giveaways — GUIDE`,
    `En cours : **${active.length}**`,
    active.length
      ? active.map((gw) => `- ${clean(gw.prize, 50)} (<@${gw.hostId}>)`).join('\n')
      : 'Aucun giveaway en cours.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xf5c451)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('create', 'start'))
          .setLabel('Créer un giveaway')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(customId('aide'))
          .setEmoji(PANEL_EMOJIS.book)
          .setLabel('Aide')
          .setStyle(ButtonStyle.Secondary),
      ),
    );

  if (active.length) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('stopselect'))
          .setPlaceholder('Terminer un giveaway maintenant')
          .addOptions(active.slice(0, 25).map((gw) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(clean(gw.prize, 90))
              .setValue(gw.id),
          )),
      ),
    );
  }

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildHelpPanel() {
  const content = [
    `## ${PANEL_EMOJIS.book} Aide — Giveaways`,
    '',
    '### Créer',
    'Clique sur « Créer un giveaway », indique la récompense et la durée, puis choisis les conditions et le salon de publication. Le giveaway est publié sous forme d’embed dans le salon choisi.',
    '',
    '### Conditions disponibles',
    '- Rôle requis (à posséder) et rôle interdit (à ne pas posséder).',
    '- Vocal : aucune condition, en vocal du début à la fin, ou en vocal seulement au moment du tirage.',
    '- Nombre minimum de messages envoyés dans le chat pendant le giveaway.',
    '- Ancienneté minimum sur le serveur et âge minimum du compte Discord (en jours).',
    '',
    '### Au tirage',
    'Le bot vérifie chaque personne tirée au sort. Si les conditions ne sont pas remplies, un message « tu n’as pas rempli les conditions » s’affiche avec deux boutons :',
    '- **Reroll** : cette personne est écartée et le bot retient quelqu’un d’autre.',
    '- **Nuke le salon** : le salon est recréé et le bot y annonce « Prochain giveaway bientôt ! ».',
    'Si les conditions sont remplies, le gagnant doit contacter l’hôte du giveaway en MP pour réclamer sa récompense.',
    '',
    '### Terminer avant la fin',
    'Depuis le panneau principal, sélectionne un giveaway en cours pour lancer le tirage immédiatement.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0x60a5fa)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addActionRowComponents(backButton('panel', 'Menu Giveaways'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildCreatePanel(pending) {
  const roleLine = pending.requiredRoleId ? `Rôle requis : <@&${pending.requiredRoleId}>` : 'Rôle requis : aucun';
  const forbiddenLine = pending.forbiddenRoleId ? `Rôle interdit : <@&${pending.forbiddenRoleId}>` : 'Rôle interdit : aucun';
  const voiceMode = pending.voiceMode ?? (pending.requireVoice ? 'whole' : 'none');
  const voiceLine = `Condition vocale : ${VOICE_MODE_LABELS[voiceMode]}`;
  const chatLine = pending.minMessages > 0
    ? `Messages minimum dans le chat : ${pending.minMessages}`
    : 'Messages minimum dans le chat : aucune condition';
  const daysLine = pending.minServerDays > 0 || pending.minAccountDays > 0
    ? `Anciennetés : serveur ${pending.minServerDays || 0} j · compte ${pending.minAccountDays || 0} j`
    : 'Ancienneté / âge du compte : aucune condition';
  const channelLine = pending.channelId ? `Salon de publication : <#${pending.channelId}>` : 'Salon de publication : celui-ci';

  const content = [
    `## Créer un giveaway`,
    `Récompense : **${clean(pending.prize, 80)}**`,
    `Durée : ${pending.durationMinutes} minute(s) · 1 gagnant`,
    channelLine,
    roleLine,
    forbiddenLine,
    voiceLine,
    chatLine,
    daysLine,
    '',
    'Lance le giveaway pour le publier dans le salon choisi.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xf5c451)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId(customId('create', 'role'))
          .setPlaceholder('Rôle requis (à posséder)'),
      ),
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId(customId('create', 'forbiddenrole'))
          .setPlaceholder('Rôle interdit (à ne pas posséder)'),
      ),
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(customId('create', 'channel'))
          .setPlaceholder('Salon de publication du giveaway')
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('create', 'voice'))
          .setLabel(`Vocal : ${VOICE_MODE_LABELS[voiceMode]}`)
          .setStyle(voiceMode === 'none' ? ButtonStyle.Secondary : ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(customId('create', 'days'))
          .setLabel('Ancienneté / âge du compte')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('create', 'norole'))
          .setLabel('Sans rôles')
          .setStyle(ButtonStyle.Secondary),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('create', 'launch'))
          .setLabel('Lancer le giveaway')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(customId('create', 'cancel'))
          .setLabel('Annuler')
          .setStyle(ButtonStyle.Danger),
      ),
    );

  return { components: [container], files: [], flags: panelFlags() };
}

export function participateButton(giveaway, { disabled = false } = {}) {
  const button = new ButtonBuilder()
    .setCustomId(customId('join', giveaway.id))
    .setLabel(disabled ? 'Terminé' : `Participer (${giveaway.entries.length})`)
    .setStyle(ButtonStyle.Primary)
    .setDisabled(disabled);
  if (PARTICIPATE_EMOJI) button.setEmoji(PARTICIPATE_EMOJI);
  return new ActionRowBuilder().addComponents(button);
}

export function giveawayEmbed(giveaway, { closed = false } = {}) {
  const lines = conditionsLines(giveaway);
  const description = [
    `Organisé par <@${giveaway.hostId}>`,
    `Fin : <t:${Math.floor(giveaway.endsAt / 1000)}:R>`,
    '',
    'Conditions :',
    ...(lines.length ? lines.map((line) => `- ${line}`) : ['- Aucune condition particulière']),
    '',
    closed
      ? (giveaway.winnerId ? `Gagnant : <@${giveaway.winnerId}>` : 'Aucun gagnant.')
      : 'Clique sur le bouton pour participer.',
  ].join('\n');

  const embed = new EmbedBuilder()
    .setTitle(`Giveaway — ${clean(giveaway.prize, 80)}`)
    .setDescription(description)
    .setColor(EMBED_COLOR)
    .setFooter({ text: closed ? 'Giveaway terminé' : `Participants : ${giveaway.entries.length}` });

  const thumbnail = emojiImageUrl();
  if (thumbnail) embed.setThumbnail(thumbnail);
  return embed;
}

export function failureComponents(giveaway, userId) {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(customId('fail', giveaway.id, 'reroll'))
        .setLabel('Reroll')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(customId('fail', giveaway.id, 'nuke'))
        .setLabel('Nuke le salon')
        .setStyle(ButtonStyle.Danger),
    ),
  ];
}
