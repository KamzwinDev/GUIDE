import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  RoleSelectMenuBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
  UserSelectMenuBuilder,
} from 'discord.js';
import { CUSTOM_ID_PREFIX, LIMITS, PANEL_EMOJIS, SANCTION_LABELS } from './config.js';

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
  const active = data.words.filter((entry) => entry.enabled).length;
  const logs = data.logChannelId ? `<#${data.logChannelId}>` : 'non configuré';
  const content = [
    `## ${PANEL_EMOJIS.shield} Badword`,
    `État : **${data.enabled ? 'activé' : 'désactivé'}**`,
    `Mots actifs : ${active} / ${data.words.length}`,
    `Salon de logs : ${logs}`,
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xef4444)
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
    `## ${PANEL_EMOJIS.book} Aide — Badword`,
    '',
    '### Fonctionnement',
    'Badword surveille les messages du serveur et compare leur contenu à la liste configurée. La détection ignore la casse et les accents, respecte les frontières de mots et peut reconnaître quelques variantes simples.',
    '',
    '### Liste des mots',
    'Chaque entrée est soit un mot ou une expression, soit une expression régulière. Chaque mot peut être activé, désactivé, modifié ou supprimé depuis la configuration.',
    '',
    '### Exceptions',
    'Rôles, salons et membres exemptés, ainsi que les administrateurs, ne déclenchent aucune sanction.',
    '',
    '### Sanctions',
    'Suppression du message, avertissement, timeout temporaire et journalisation sont activables indépendamment. Aucune sanction non configurée n’est appliquée, et un délai protège contre les sanctions répétées.',
    '',
    '### Journaux',
    'Les infractions sont consignées dans le salon de logs : membre, salon, mot détecté, date et actions. Le contenu complet des messages n’est pas journalisé.',
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0x60a5fa)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addActionRowComponents(backButton('panel', 'Menu Badword'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildInstallPanel(data, { selectedChannelId = null, note = '' } = {}) {
  const lines = [
    `## ${PANEL_EMOJIS.download} Installation — Badword`,
    `État : **${data.enabled ? 'activé' : 'désactivé'}**`,
    `Salon de logs : ${data.logChannelId ? `<#${data.logChannelId}>` : 'non configuré'}`,
    '',
    '1. Sélectionne un salon textuel pour les journaux de modération.',
    '2. Confirme l’installation pour activer le module.',
    '',
    'Permissions requises : Voir le salon, Envoyer des messages et Intégrer des liens dans le salon de logs. Pour les sanctions actives, GUIDE doit aussi pouvoir Gérer les messages et Modérer les membres.',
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
          .setPlaceholder('Choisir le salon des journaux')
          .setChannelTypes(ChannelType.GuildText),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        actionButton(['install', 'toggle'], data.enabled ? 'Désactiver' : 'Activer', data.enabled ? ButtonStyle.Danger : ButtonStyle.Success),
        ...(selectedChannelId
          ? [actionButton(['install', 'confirm', selectedChannelId], 'Confirmer l’installation', ButtonStyle.Primary)]
          : []),
        actionButton(['install', 'uninstall'], 'Retirer le salon de logs', ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(backButton('panel', 'Menu Badword'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildConfigPanel(data, { note = '' } = {}) {
  const content = [
    `## ${PANEL_EMOJIS.settings} Configuration — Badword`,
    `Module : ${data.enabled ? 'activé' : 'désactivé'} · Mots : ${data.words.length} · Anti-contournement : ${data.antiEvasion ? 'activé' : 'désactivé'}`,
    note ? `**${note}**` : '',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        actionButton(['words'], 'Mots interdits', ButtonStyle.Primary),
        actionButton(['exceptions'], 'Exceptions', ButtonStyle.Secondary),
        actionButton(['sanctions'], 'Sanctions', ButtonStyle.Secondary),
      ),
      new ActionRowBuilder().addComponents(
        actionButton(['config', 'anti'], data.antiEvasion ? 'Désactiver l’anti-contournement' : 'Activer l’anti-contournement'),
      ),
    )
    .addActionRowComponents(backButton('panel', 'Menu Badword'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildWordsPanel(data, { page = 0, note = '' } = {}) {
  const pages = Math.max(1, Math.ceil(data.words.length / LIMITS.page_size));
  const current = Math.min(page, pages - 1);
  const items = data.words.slice(current * LIMITS.page_size, (current + 1) * LIMITS.page_size);
  const summary = items.length
    ? items.map((entry) =>
        `- \`${entry.enabled ? 'ACTIF' : 'OFF'}\` [${entry.mode === 'regex' ? 'regex' : 'mot'}] ${clean(entry.label || entry.value, 60)}`,
      ).join('\n')
    : 'Aucun mot configuré.';

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `## Mots interdits\nPage ${current + 1} / ${pages} · ${data.words.length} entrée(s)\n\n${summary}${note ? `\n\n**${note}**` : ''}`,
    ))
    .addSeparatorComponents(divider());

  if (items.length) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('words', 'select'))
          .setPlaceholder('Gérer une entrée')
          .addOptions(items.slice(0, 25).map((entry) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(clean(entry.label || entry.value, 90))
              .setDescription(`${entry.enabled ? 'Actif' : 'Inactif'} · ${entry.mode === 'regex' ? 'Regex' : 'Mot'}`)
              .setValue(entry.id),
          )),
      ),
    );
  }

  const nav = [];
  if (current > 0) nav.push(actionButton(['words', 'page', String(current - 1)], 'Précédent'));
  if (current + 1 < pages) nav.push(actionButton(['words', 'page', String(current + 1)], 'Suivant'));
  if (nav.length) container.addActionRowComponents(new ActionRowBuilder().addComponents(...nav));

  container.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      actionButton(['words', 'add', 'word'], 'Ajouter un mot', ButtonStyle.Primary),
      actionButton(['words', 'add', 'regex'], 'Ajouter une regex', ButtonStyle.Secondary),
    ),
  )
    .addActionRowComponents(backButton('config', 'Configuration'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildWordPanel(data, entryId, { note = '', confirmDelete = false } = {}) {
  const entry = data.words.find((item) => item.id === entryId);
  if (!entry) return buildWordsPanel(data, { note: 'Entrée introuvable.' });

  const content = [
    `## ${clean(entry.label || entry.value, 60)}`,
    `Mode : ${entry.mode === 'regex' ? 'expression régulière' : 'mot ou expression'}`,
    `Valeur : \`${clean(entry.value, 100)}\``,
    `État : **${entry.enabled ? 'actif' : 'désactivé'}**`,
    note ? `**${note}**` : '',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider());

  if (confirmDelete) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        actionButton(['words', 'delete', entryId, 'yes'], 'Confirmer la suppression', ButtonStyle.Danger),
        actionButton(['words', 'manage', entryId], 'Annuler'),
      ),
    );
  } else {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        actionButton(['words', 'toggle', entryId], entry.enabled ? 'Désactiver' : 'Activer'),
        actionButton(['words', 'edit', entryId], 'Modifier'),
        actionButton(['words', 'delete', entryId], 'Supprimer', ButtonStyle.Danger),
      ),
    );
  }
  container.addActionRowComponents(backButton('words', 'Liste des mots'));

  return { components: [container], files: [], flags: panelFlags() };
}

function removeSelect(custom, placeholder, values) {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(customId(...custom))
      .setPlaceholder(placeholder)
      .addOptions(values.slice(0, 25).map((value) =>
        new StringSelectMenuOptionBuilder().setLabel(clean(value.label, 90)).setValue(value.id),
      )),
  );
}

export async function buildExceptionsPanel(guild, data, { note = '' } = {}) {
  const roles = data.exemptRoles.map((id) => ({ label: guild?.roles?.cache?.get(id)?.name ?? id, id }));
  const channels = data.exemptChannels.map((id) => ({ label: guild?.channels?.cache?.get(id)?.name ?? id, id }));
  const members = data.exemptMembers.map((id) => ({ label: guild?.members?.cache?.get(id)?.displayName ?? id, id }));

  const content = [
    `## Exceptions — Badword`,
    `Administrateurs exemptés : ${data.exemptAdmins ? 'oui' : 'non'}`,
    `Rôles : ${roles.length} · Salons : ${channels.length} · Membres : ${members.length}`,
    note ? `**${note}**` : '',
  ].filter(Boolean).join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(content))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder().setCustomId(customId('exceptions', 'addrole')).setPlaceholder('Ajouter un rôle exempté'),
      ),
      new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(customId('exceptions', 'addchannel'))
          .setPlaceholder('Ajouter un salon exempté')
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
      new ActionRowBuilder().addComponents(
        new UserSelectMenuBuilder().setCustomId(customId('exceptions', 'addmember')).setPlaceholder('Ajouter un membre exempté'),
      ),
    );

  if (roles.length) container.addActionRowComponents(removeSelect(['exceptions', 'removerole'], 'Retirer un rôle exempté', roles));
  if (channels.length) container.addActionRowComponents(removeSelect(['exceptions', 'removechannel'], 'Retirer un salon exempté', channels));
  if (members.length) container.addActionRowComponents(removeSelect(['exceptions', 'removemember'], 'Retirer un membre exempté', members));

  container.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      actionButton(['exceptions', 'admins'], data.exemptAdmins ? 'Ne pas exempter les admins' : 'Exempter les admins'),
    ),
  )
    .addActionRowComponents(backButton('config', 'Configuration'));

  return { components: [container], files: [], flags: panelFlags() };
}

export async function buildSanctionsPanel(data, { note = '' } = {}) {
  const s = data.sanctions;
  const lines = Object.entries(SANCTION_LABELS).map(([key, label]) =>
    `- ${label} : **${s[key] ? 'activée' : 'désactivée'}**${key === 'timeout' && s.timeout ? ` (${s.timeoutMinutes} min)` : ''}`,
  );

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `## Sanctions — Badword\n\n${lines.join('\n')}${note ? `\n\n**${note}**` : ''}`,
    ))
    .addSeparatorComponents(divider())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        actionButton(['sanctions', 'toggle', 'delete'], 'Suppression', s.delete ? ButtonStyle.Success : ButtonStyle.Secondary),
        actionButton(['sanctions', 'toggle', 'warn'], 'Avertissement', s.warn ? ButtonStyle.Success : ButtonStyle.Secondary),
        actionButton(['sanctions', 'toggle', 'timeout'], 'Timeout', s.timeout ? ButtonStyle.Success : ButtonStyle.Secondary),
        actionButton(['sanctions', 'toggle', 'log'], 'Journalisation', s.log ? ButtonStyle.Success : ButtonStyle.Secondary),
      ),
      new ActionRowBuilder().addComponents(
        actionButton(['sanctions', 'minutes'], 'Durée du timeout'),
      ),
    )
    .addActionRowComponents(backButton('config', 'Configuration'));

  return { components: [container], files: [], flags: panelFlags() };
}
