import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { CATEGORIES, CUSTOM_ID_PREFIX, PANEL_EMOJIS } from './config.js';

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

function actionButton(id, label, style = ButtonStyle.Secondary, emoji = null) {
  const button = new ButtonBuilder().setCustomId(customId(...id)).setLabel(label).setStyle(style);
  if (emoji) button.setEmoji(emoji);
  return button;
}

function clean(text, max = 70) {
  return String(text ?? '').replace(/[\r\n`*_<>@]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) || '—';
}

export async function buildMainPanel(data) {
  const active = Object.entries(CATEGORIES)
    .filter(([key]) => data.categories[key])
    .map(([, label]) => label)
    .join(', ') || 'aucune';

  const content = [
    `## ${PANEL_EMOJIS.logs} Logs — GUIDE`,
    `État : **${data.enabled ? 'activé' : 'désactivé'}**`,
    `Salon : ${data.channelId ? `<#${data.channelId}>` : 'non configuré'}`,
    `Catégories : ${active}`,
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xf59e0b)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        actionButton(['aide'], 'Aide', ButtonStyle.Secondary, PANEL_EMOJIS.book),
        actionButton(['install'], 'Installation', ButtonStyle.Secondary, PANEL_EMOJIS.download),
        actionButton(['config'], 'Configuration', ButtonStyle.Secondary, PANEL_EMOJIS.settings),
      ),
    );

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildHelpPanel() {
  const content = [
    `## ${PANEL_EMOJIS.book} Aide — Logs`,
    '',
    '### Catégories',
    '- **Messages** : modifications du contenu, suppressions et suppressions en masse.',
    '- **Ban / Kick / Timeout** : bannissements, débannissements, expulsions et timeouts, avec modérateur et motif lorsque l’historique d’audit est accessible.',
    '- **Départs** : membres qui quittent le serveur, avec date d’arrivée et rôles.',
    '- **Rôles** : attribution et retrait de rôles aux membres, création, suppression et modification des rôles du serveur.',
    '',
    '### Confidentialité',
    'Les contenus sont tronqués, les mentions et invitations sont masquées, et aucun ping n’est déclenché dans le salon de logs.',
    'Les messages du bot, les webhooks et les salons ignorés peuvent être exclus depuis la configuration.',
    '',
    '### Permissions',
    'GUIDE doit voir le salon de logs, y envoyer des messages et intégrer des liens. « Voir l’historique d’audit » permet d’identifier le modérateur et le motif.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0x60a5fa)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addActionRowComponents(backButton('panel', 'Menu Logs'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildInstallPanel(data, { selectedChannelId = null, note = '' } = {}) {
  const lines = [
    `## ${PANEL_EMOJIS.download} Installation — Logs`,
    `État : **${data.enabled ? 'activé' : 'désactivé'}**`,
    `Salon : ${data.channelId ? `<#${data.channelId}>` : 'non configuré'}`,
    '',
    '1. Sélectionne un salon textuel pour recevoir les journaux.',
    '2. Confirme l’installation pour activer les logs.',
    '',
    'Permissions requises : Voir le salon, Envoyer des messages, Intégrer des liens. Voir l’historique d’audit est recommandé pour les actions de modération.',
    'Désactiver le module conserve toute la configuration.',
    note ? `**${note}**` : '',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0x4ade80)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(customId('install', 'select'))
          .setPlaceholder('Choisir le salon des logs')
          .setChannelTypes(ChannelType.GuildText),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        actionButton(['install', 'toggle'], data.enabled ? 'Désactiver' : 'Activer', data.enabled ? ButtonStyle.Danger : ButtonStyle.Success),
        ...(selectedChannelId
          ? [actionButton(['install', 'confirm', selectedChannelId], 'Confirmer l’installation', ButtonStyle.Primary)]
          : []),
        actionButton(['install', 'uninstall'], 'Retirer le salon', ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(backButton('panel', 'Menu Logs'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildConfigPanel(guild, data, { note = '' } = {}) {
  const statusLines = Object.entries(CATEGORIES).map(([key, label]) =>
    `- ${label} : **${data.categories[key] ? 'activé' : 'désactivé'}**`,
  );

  const content = [
    `## ${PANEL_EMOJIS.settings} Configuration — Logs`,
    '',
    ...statusLines,
    '',
    `Ignorer les bots : ${data.ignoreBots ? 'oui' : 'non'} · Ignorer les admins : ${data.ignoreAdmins ? 'oui' : 'non'}`,
    `Salons ignorés (messages) : ${data.ignoredChannels.length}`,
    note ? `**${note}**` : '',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        ...Object.entries(CATEGORIES).map(([key, label]) =>
          actionButton(['config', 'category', key], label, data.categories[key] ? ButtonStyle.Success : ButtonStyle.Secondary),
        ),
      ),
      new ActionRowBuilder().addComponents(
        actionButton(['config', 'ignorebots'], data.ignoreBots ? 'Ne pas ignorer les bots' : 'Ignorer les bots'),
        actionButton(['config', 'ignoreadmins'], data.ignoreAdmins ? 'Ne pas ignorer les admins' : 'Ignorer les admins'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(customId('config', 'ignorechannel'))
          .setPlaceholder('Ajouter un salon ignoré')
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
    );

  if (data.ignoredChannels.length) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('config', 'unignorechannel'))
          .setPlaceholder('Retirer un salon ignoré')
          .addOptions(data.ignoredChannels.slice(0, 25).map((id) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(clean(guild?.channels?.cache?.get(id)?.name ?? id, 90))
              .setValue(id),
          )),
      ),
    );
  }

  container.addActionRowComponents(backButton('panel', 'Menu Logs'));
  return { components: [container], files: [], flags: panelFlags() };
}
