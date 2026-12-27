import { PermissionFlagsBits } from 'discord.js';
import { BotError } from './Errors.js';

const CHANNEL_PERMISSIONS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.EmbedLinks,
  PermissionFlagsBits.AttachFiles,
];

export class Permissions {
  constructor(settings) {
    this.ownerIds = settings.ownerIds;
    this.adminRoleIds = settings.adminRoleIds;
  }

  isOwner(user) {
    return Boolean(user && this.ownerIds.includes(user.id));
  }

  isAdmin(member) {
    if (!member) return false;
    if (this.isOwner(member.user)) return true;
    if (member.permissions?.has(PermissionFlagsBits.Administrator)) return true;
    if (member.permissions?.has(PermissionFlagsBits.ManageGuild)) return true;
    return member.roles?.cache?.some((role) => this.adminRoleIds.includes(role.id)) ?? false;
  }

  assertAdmin(member, message = 'Seuls les administrateurs du serveur peuvent utiliser cette commande.') {
    if (!this.isAdmin(member)) throw new BotError(message);
  }

  assertBotChannel(channel, guild) {
    const me = guild?.members?.me ?? channel?.client?.user;
    if (!channel?.permissionsFor) {
      throw new BotError('Salon introuvable ou inaccessible.');
    }
    const permissions = channel.permissionsFor(me);
    if (!permissions?.has(CHANNEL_PERMISSIONS)) {
      throw new BotError(
        "GUIDE doit pouvoir voir ce salon, envoyer des messages, intégrer des liens et joindre des fichiers.",
      );
    }
  }
}
