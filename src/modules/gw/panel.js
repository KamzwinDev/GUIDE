import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  RoleSelectMenuBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { CUSTOM_ID_PREFIX, PANEL_EMOJIS, PARTICIPATE_EMOJI } from './config.js';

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

export function conditionsSummary(giveaway, guild) {
  const parts = [];
  if (giveaway.conditions.requiredRoleId) {
    parts.push(`rôle <@&${giveaway.conditions.requiredRoleId}>`);
  }
  if (giveaway.conditions.requireVoice) parts.push('en vocal du début à la fin');
  if (giveaway.conditions.minMessages > 0) {
    parts.push(`${giveaway.conditions.minMessages} message(s) minimum dans le chat`);
  }
  return parts.length ? parts.join(', conditions : ') : 'aucune condition particulière';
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
    'Clique sur « Créer un giveaway », indique la récompense et la durée, puis choisis les conditions : rôle requis, présence en vocal du début à la fin, nombre minimum de messages dans le chat pendant le giveaway.',
    '',
    '### Conditions',
    'Au tirage, le bot vérifie chaque personne tirée au sort. Si les conditions ne sont pas remplies, un message « tu n’as pas rempli les conditions » s’affiche avec deux boutons :',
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
  const voiceLine = `En vocal du début à la fin : ${pending.requireVoice ? 'oui' : 'non'}`;
  const chatLine = pending.minMessages > 0
    ? `Messages minimum dans le chat : ${pending.minMessages}`
    : 'Messages minimum dans le chat : aucune condition';

  const content = [
    `## Créer un giveaway`,
    `Récompense : **${clean(pending.prize, 80)}**`,
    `Durée : ${pending.durationMinutes} minute(s) · 1 gagnant`,
    roleLine,
    voiceLine,
    chatLine,
    '',
    'Lance le giveaway pour le publier dans ce salon.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xf5c451)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId(customId('create', 'role'))
          .setPlaceholder('Rôle requis (optionnel)'),
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('create', 'voice'))
          .setLabel(pending.requireVoice ? 'Vocal obligatoire : activé' : 'Vocal obligatoire : désactivé')
          .setStyle(pending.requireVoice ? ButtonStyle.Success : ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('create', 'norole'))
          .setLabel('Sans rôle requis')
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

export function participateButton(giveaway) {
  const button = new ButtonBuilder()
    .setCustomId(customId('join', giveaway.id))
    .setLabel(`Participer (${giveaway.entries.length})`)
    .setStyle(ButtonStyle.Primary);
  if (PARTICIPATE_EMOJI) button.setEmoji(PARTICIPATE_EMOJI);
  return new ActionRowBuilder().addComponents(button);
}

export function giveawayContent(giveaway, guild) {
  return [
    `## Giveaway — ${clean(giveaway.prize, 100)}`,
    `Organisé par <@${giveaway.hostId}>`,
    `Fin : <t:${Math.floor(giveaway.endsAt / 1000)}:R>`,
    `Conditions : ${conditionsSummary(giveaway, guild)}`,
    'Clique sur le bouton pour participer. À la fin, le bot vérifie les conditions de chaque personne tirée au sort.',
  ].join('\n');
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
