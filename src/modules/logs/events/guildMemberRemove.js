import { AuditLogEvent, findAudit, formatActor, formatReason } from '../audit.js';
import { PANEL_EMOJIS } from '../config.js';
import { timestamp } from '../format.js';
import { emitCategory } from '../helpers.js';

export default {
  event: 'guildMemberRemove',
  async execute(client, member) {
    const kick = await findAudit(member.guild, AuditLogEvent.MemberKick, member.id);
    if (kick) {
      await emitCategory(client, member.guild, 'moderation', [
        `## ${PANEL_EMOJIS.shield} Expulsion`,
        `Membre : <@${member.id}> (\`${member.id}\`)`,
        `Modérateur : ${formatActor(kick)}`,
        `Motif : ${formatReason(kick)}`,
        `Date : ${timestamp()}`,
      ]);
      return;
    }

    const roles = member.roles.cache
      .filter((role) => role.id !== member.guild.id)
      .map((role) => role.name)
      .slice(0, 10)
      .join(', ') || 'aucun';

    await emitCategory(client, member.guild, 'leaves', [
      `## ${PANEL_EMOJIS.logs} Départ du serveur`,
      `Membre : <@${member.id}> (\`${member.id}\`)`,
      `Arrivé le : ${member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:f>` : 'inconnue'}`,
      `Rôles : ${roles}`,
      `Date : ${timestamp()}`,
    ]);
  },
};
