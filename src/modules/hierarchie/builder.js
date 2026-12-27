import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';
import { EMBED_DESCRIPTION_LIMIT } from './config.js';

export function orderedCategories(data) {
  return data.categories
    .map((category, index) => ({ category, index }))
    .sort((a, b) => (b.category.priority - a.category.priority) || (a.index - b.index))
    .map((entry) => entry.category);
}

export async function computeAssignments(guild, data) {
  const categories = orderedCategories(data);
  const configuredRoleIds = new Set(
    categories.flatMap((category) => category.roles.map((role) => role.id)),
  );
  const assignments = new Map();
  if (configuredRoleIds.size === 0) return assignments;

  const members = await guild.members.fetch().catch(() => guild.members.cache);
  for (const member of members.values()) {
    for (const category of categories) {
      const role = category.roles.find((entry) => member.roles.cache.has(entry.id));
      if (role) {
        assignments.set(member.id, { member, category, role });
        break;
      }
    }
  }
  return assignments;
}

function splitText(text, max = 1900) {
  const chunks = [];
  let current = '';
  for (const line of text.split('\n')) {
    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length > max && current) {
      chunks.push(current);
      current = line;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function fitBlocks(entries) {
  const result = [];
  let used = 0;
  for (const entry of entries) {
    if (entry.separator) {
      result.push(entry);
      continue;
    }
    const remaining = EMBED_DESCRIPTION_LIMIT - used;
    if (remaining <= 0) break;
    if (entry.text.length > remaining) {
      result.push({ text: `${entry.text.slice(0, Math.max(0, remaining - 24)).trimEnd()}\n… (liste tronquée)` });
      break;
    }
    result.push(entry);
    used += entry.text.length;
  }
  return result;
}

export async function buildHierarchyPayload(client, guild, data) {
  const categories = orderedCategories(data);
  const assignments = await computeAssignments(guild, data);
  const { appearance } = data;

  const grouped = new Map();
  for (const entry of assignments.values()) {
    const key = `${entry.category.id}:${entry.role.id}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(entry.member);
  }

  const entries = [];
  const addText = (text) => entries.push({ text });
  const addSeparator = () => entries.push({ separator: true });

  if (appearance.title) addText(`# ${appearance.title}`);
  if (appearance.title && appearance.showDividers) addSeparator();

  const visibleCategories = appearance.showEmptyCategories
    ? categories
    : categories.filter((category) => category.roles.length > 0);

  visibleCategories.forEach((category, index) => {
    if (index > 0 && appearance.showDividers) addSeparator();

    const heading = appearance.boldHeadings ? `**${category.name}**` : category.name;
    addText(`## ${category.emoji} ${heading}`);
    if (appearance.showDividers) addSeparator();

    const lines = [];
    for (const role of category.roles) {
      const members = (grouped.get(`${category.id}:${role.id}`) ?? []).sort((a, b) =>
        a.displayName.localeCompare(b.displayName, 'fr'),
      );
      const mentions = members.length
        ? members.map((member) => `<@${member.id}>`).join(' ')
        : '_Aucun membre_';
      lines.push(`${role.emoji} <@&${role.id}> :\n${mentions}\n`);
    }
    addText(lines.join('\n') || '_Aucun rôle configuré._');
  });

  if (appearance.footer) addText(`*${appearance.footer}*`);

  const container = new ContainerBuilder();
  if (appearance.accentColor !== null && appearance.accentColor !== undefined) {
    container.setAccentColor(appearance.accentColor);
  }

  for (const entry of fitBlocks(entries)) {
    if (entry.separator) {
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      );
    } else {
      for (const chunk of splitText(entry.text)) {
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(chunk));
      }
    }
  }

  if (!container.components.length) {
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent('Aucune catégorie configurée.'));
  }

  return {
    components: [container],
    files: [],
    flags: MessageFlags.IsComponentsV2,
    assignments,
    memberCount: assignments.size,
  };
}
