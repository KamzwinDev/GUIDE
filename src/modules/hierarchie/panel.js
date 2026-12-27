import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { CUSTOM_ID_PREFIX, PANEL_EMOJIS } from './config.js';

export function customId(...parts) {
  return [CUSTOM_ID_PREFIX, ...parts].join(':');
}

export function panelFlags(ephemeral = false) {
  return MessageFlags.IsComponentsV2 | (ephemeral ? MessageFlags.Ephemeral : 0);
}

export function backButton(target = 'panel', label = 'Retour') {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(customId(target))
      .setLabel(label)
      .setStyle(ButtonStyle.Secondary),
  );
}

export async function buildMainPanel(_iconsDir, { ephemeral = false } = {}) {
  const container = new ContainerBuilder()
    .setAccentColor(0xf5c451)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`## ${PANEL_EMOJIS.crown} Hiérarchie`),
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true))
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('aide'))
          .setEmoji(PANEL_EMOJIS.book)
          .setLabel('Aide')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('install'))
          .setEmoji(PANEL_EMOJIS.download)
          .setLabel('Installation')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('config'))
          .setEmoji(PANEL_EMOJIS.settings)
          .setLabel('Configuration')
          .setStyle(ButtonStyle.Secondary),
      ),
    );

  return {
    components: [container],
    files: [],
    flags: panelFlags(ephemeral),
  };
}

export async function buildHelpPanel(_iconsDir) {
  const content = [
    `## ${PANEL_EMOJIS.book} Aide — Hiérarchie`,
    '',
    '### Principe',
    'Le panneau liste les membres selon les rôles configurés. Un membre n’apparaît qu’une seule fois : si plusieurs rôles de la hiérarchie lui sont attribués, seul son rôle le plus élevé est affiché.',
    '',
    '### Catégories',
    'Les catégories (Owner et Staff par défaut) regroupent des rôles Discord. Leur nom, leur emoji et leur priorité sont personnalisables.',
    '',
    '### Priorité des rôles',
    'Plus la priorité d’une catégorie est élevée, plus elle prime sur les autres. Dans une catégorie, l’ordre des rôles détermine lequel est affiché en premier.',
    '',
    '### Actualisation automatique',
    'Arrivées, départs, attribution ou retrait de rôle, changement de pseudo et modification de la configuration déclenchent une mise à jour du message existant, sans créer de doublon.',
    '',
    '### Installation et configuration',
    'Choisis « Installation » pour publier le panneau dans un salon, puis « Configuration » pour gérer les catégories, les rôles, les emojis et l’apparence de l’embed.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0x60a5fa)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addActionRowComponents(backButton('panel'));

  return {
    components: [container],
    files: [],
    flags: panelFlags(false),
  };
}
