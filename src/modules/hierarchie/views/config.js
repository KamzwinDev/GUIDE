import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  RoleSelectMenuBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ContainerBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import {
  ACCENT_COLORS,
  CATEGORY_EMOJI_PRESETS,
  PANEL_EMOJIS,
  ROLE_EMOJI_PRESETS,
} from '../config.js';
import { orderedCategories } from '../builder.js';
import { customId, panelFlags, backButton } from '../panel.js';

function truncate(text, max) {
  const cleaned = String(text ?? '').replace(/[\r\n]+/g, ' ').trim();
  return cleaned.length > max ? `${cleaned.slice(0, max - 1)}…` : cleaned;
}

function roleLabel(guild, roleId) {
  return truncate(guild?.roles?.cache?.get(roleId)?.name ?? `Rôle ${roleId}`, 90);
}

function categoryOptions(data) {
  return orderedCategories(data).slice(0, 25).map((category) =>
    new StringSelectMenuOptionBuilder()
      .setLabel(truncate(category.name, 90))
      .setDescription(`Priorité ${category.priority} · ${category.roles.length} rôle(s)`)
      .setValue(category.id),
  );
}

function roleOptions(guild, category) {
  return category.roles.slice(0, 25).map((role) =>
    new StringSelectMenuOptionBuilder()
      .setLabel(truncate(`${role.emoji} ${roleLabel(guild, role.id)}`, 95))
      .setValue(role.id),
  );
}

export async function buildConfigPanel(_iconsDir, data, { ephemeral = true, note = '' } = {}) {
  const categories = orderedCategories(data);
  const summary = categories.length
    ? categories.map((c) => `${c.emoji} ${c.name} · priorité ${c.priority} · ${c.roles.length} rôle(s)`).join('\n')
    : 'Aucune catégorie configurée.';

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${PANEL_EMOJIS.settings} Configuration — Hiérarchie\n\n${summary}\n\nSélectionne une catégorie pour gérer ses rôles, ou utilise les boutons ci-dessous.${note ? `\n\n**${note}**` : ''}`,
      ),
    )
    .addActionRowComponents(
      ...(categoryOptions(data).length
        ? [new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId(customId('config', 'select'))
              .setPlaceholder('Gérer une catégorie')
              .addOptions(categoryOptions(data)),
          )]
        : []),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('config', 'newcat'))
          .setLabel('Ajouter une catégorie')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(customId('config', 'appearance'))
          .setLabel('Apparence')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('config', 'refresh'))
          .setLabel('Actualiser')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(customId('panel'))
          .setLabel('Panneau')
          .setStyle(ButtonStyle.Secondary),
      ),
    );

  return {
    components: [container],
    files: [],
    flags: panelFlags(ephemeral),
  };
}

export async function buildCategoryPanel(iconsDir, guild, data, categoryId, { ephemeral = true, note = '', confirmDelete = false } = {}) {
  const category = data.categories.find((entry) => entry.id === categoryId);
  if (!category) return buildConfigPanel(iconsDir, data, { ephemeral, note });

  const rolesList = category.roles.length
    ? category.roles.map((role) => `${role.emoji} <@&${role.id}>`).join('\n')
    : 'Aucun rôle associé.';

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${category.emoji} ${category.name}\nPriorité : ${category.priority}\n\n### Rôles\n${rolesList}${note ? `\n\n**${note}**` : ''}`,
      ),
    )
    .addSeparatorComponents(new SeparatorBuilder().setDivider(true))
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId(customId('config', 'addroles', categoryId))
          .setPlaceholder('Associer des rôles à cette catégorie')
          .setMaxValues(10),
      ),
    );

  const options = roleOptions(guild, category);
  if (options.length) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('config', 'removeroles', categoryId))
          .setPlaceholder('Retirer des rôles')
          .setMinValues(1)
          .setMaxValues(Math.min(options.length, 10))
          .addOptions(options),
      ),
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('config', 'roleemoji', categoryId))
          .setPlaceholder('Changer l’emoji d’un rôle')
          .addOptions(options),
      ),
    );
  }

  if (confirmDelete) {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('config', 'deletecat', categoryId, 'yes'))
          .setLabel('Confirmer la suppression')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId(customId('config', 'category', categoryId))
          .setLabel('Annuler')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
  } else {
    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(customId('modal', 'rename', categoryId)).setLabel('Renommer').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('config', 'catemoji', categoryId)).setLabel('Emoji catégorie').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('modal', 'priority', categoryId)).setLabel('Priorité').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('config', 'deletecat', categoryId)).setLabel('Supprimer').setStyle(ButtonStyle.Danger),
      ),
    );
  }
  container.addActionRowComponents(backButton('config', 'Configuration'));

  return {
    components: [container],
    files: [],
    flags: panelFlags(ephemeral),
  };
}

export async function buildRoleEmojiPanel(iconsDir, guild, data, categoryId, roleId, { ephemeral = true, note = '' } = {}) {
  const category = data.categories.find((entry) => entry.id === categoryId);
  const role = category?.roles.find((entry) => entry.id === roleId);
  if (!role) return buildConfigPanel(iconsDir, data, { ephemeral });

  const options = Object.entries(ROLE_EMOJI_PRESETS).map(([name, emoji]) =>
    new StringSelectMenuOptionBuilder()
      .setLabel(`${emoji} ${name}`)
      .setValue(emoji),
  );

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## Emoji du rôle\n${roleLabel(guild, roleId)}\nEmoji actuel : ${role.emoji}${note ? `\n\n**${note}**` : ''}`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('config', 'setroleemoji', categoryId, roleId))
          .setPlaceholder('Choisir un emoji du serveur')
          .addOptions(options),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('modal', 'roleemoji', categoryId, roleId))
          .setLabel('Saisir un autre emoji')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(backButton(`config:category:${categoryId}`, 'Catégorie'));

  return {
    components: [container],
    files: [],
    flags: panelFlags(ephemeral),
  };
}

export async function buildCategoryEmojiPanel(iconsDir, data, categoryId, { ephemeral = true, note = '' } = {}) {
  const category = data.categories.find((entry) => entry.id === categoryId);
  if (!category) return buildConfigPanel(iconsDir, data, { ephemeral });

  const options = Object.entries(CATEGORY_EMOJI_PRESETS).map(([name, emoji]) =>
    new StringSelectMenuOptionBuilder()
      .setLabel(`${emoji} ${name}`)
      .setValue(emoji),
  );

  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## Emoji de la catégorie\n${category.name}\nEmoji actuel : ${category.emoji}${note ? `\n\n**${note}**` : ''}`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('config', 'setcatemoji', categoryId))
          .setPlaceholder('Choisir un emoji du serveur')
          .addOptions(options),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(customId('modal', 'catemoji', categoryId))
          .setLabel('Saisir un autre emoji')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(backButton(`config:category:${categoryId}`, 'Catégorie'));

  return {
    components: [container],
    files: [],
    flags: panelFlags(ephemeral),
  };
}

export async function buildAppearancePanel(iconsDir, data, { ephemeral = true, note = '' } = {}) {
  const a = data.appearance;
  const container = new ContainerBuilder()
    .setAccentColor(0xc084fc)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          '## Apparence de l’embed',
          '',
          `Titre : ${a.title || 'Aucun'}`,
          `Pied de page : ${a.footer || 'Aucun'}`,
          `Traits horizontaux : ${a.showDividers ? 'affichés' : 'masqués'}`,
          `Catégories vides : ${a.showEmptyCategories ? 'affichées' : 'masquées'}`,
          `Titres en gras : ${a.boldHeadings ? 'oui' : 'non'}`,
          `Couleur d’accent : ${a.accentColor === null ? 'aucune' : `#${a.accentColor.toString(16).padStart(6, '0')}`}`,
          note ? `**${note}**` : '',
        ].filter(Boolean).join('\n'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(customId('modal', 'title')).setLabel('Titre').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('modal', 'footer')).setLabel('Pied de page').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('config', 'appear', 'dividers')).setLabel('Traits').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('config', 'appear', 'empty')).setLabel('Catégories vides').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(customId('config', 'appear', 'bold')).setLabel('Titres en gras').setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(customId('config', 'appear', 'color'))
          .setPlaceholder('Couleur d’accent')
          .addOptions(
            Object.keys(ACCENT_COLORS).map((name) =>
              new StringSelectMenuOptionBuilder().setLabel(name).setValue(name),
            ),
          ),
      ),
    )
    .addActionRowComponents(backButton('config', 'Configuration'));

  return {
    components: [container],
    files: [],
    flags: panelFlags(ephemeral),
  };
}
