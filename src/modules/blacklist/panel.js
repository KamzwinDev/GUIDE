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
import { CUSTOM_ID_PREFIX, PAGE_SIZE, PANEL_EMOJIS } from './config.js';

const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

export function customId(...parts) {
  return [CUSTOM_ID_PREFIX, ...parts].join(':');
}

export function panelFlags() {
  return MessageFlags.IsComponentsV2;
}

function clean(text, max = 70) {
  return String(text ?? '').replace(/[\r\n`*_<>@]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) || '—';
}

export async function buildListPanel(data, { page = 0, note = '' } = {}) {
  const sorted = [...data.entries].sort((a, b) => b.addedAt - a.addedAt);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const items = sorted.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  const lines = items.map((entry) =>
    [
      `- <@${entry.userId}> (${clean(entry.username, 40)})`,
      `  Raison : ${clean(entry.reason, 100) || 'aucune'}`,
      `  Ajouté${entry.addedBy ? ` par <@${entry.addedBy}>` : ''} le <t:${Math.floor(entry.addedAt / 1000)}:d>`,
    ].join('\n'),
  );

  const content = [
    `## ${PANEL_EMOJIS.shield} Blacklist`,
    `**${sorted.length}** personne(s) blacklistée(s) · page ${current + 1} / ${pages}`,
    '',
    lines.length ? lines.join('\n') : 'Aucune personne blacklistée.',
    '',
    'Pour ajouter : `-bl @membre raison` (raison optionnelle).',
    'Pour retirer : sélectionne une personne ci-dessous, ou `-bl remove @membre`.',
    note ? `**${note}**` : '',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xef4444)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider());

  if (items.length) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('list', 'remove'))
          .setPlaceholder('Retirer une personne de la blacklist')
          .addOptions(items.map((entry) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(clean(entry.username, 90))
              .setDescription(clean(entry.reason, 90) || 'Aucune raison')
              .setValue(entry.userId),
          )),
      ),
    );
  }

  const nav = [];
  if (current > 0) {
    nav.push(new ButtonBuilder()
      .setCustomId(customId('list', 'page', String(current - 1)))
      .setLabel('Précédent')
      .setStyle(ButtonStyle.Secondary));
  }
  if (current + 1 < pages) {
    nav.push(new ButtonBuilder()
      .setCustomId(customId('list', 'page', String(current + 1)))
      .setLabel('Suivant')
      .setStyle(ButtonStyle.Secondary));
  }
  if (nav.length) container.addActionRowComponents(new ActionRowBuilder().addComponents(...nav));

  return { components: [container], files: [], flags: panelFlags() };
}
