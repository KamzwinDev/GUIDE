import { AuditLogEvent, findAudit, formatActor, formatReason } from '../audit.js';
import { PANEL_EMOJIS } from '../config.js';
import { timestamp } from '../format.js';
import { emitCategory } from '../helpers.js';

export default {
  event: 'guildBanRemove',
  async execute(client, ban) {
    const audit = await findAudit(ban.guild, AuditLogEvent.MemberBanRemove, ban.user.id);
    await emitCategory(client, ban.guild, 'moderation', [
      `## ${PANEL_EMOJIS.shield} Débannissement`,
      `Membre : <@${ban.user.id}> (\`${ban.user.id}\`)`,
      `Modérateur : ${formatActor(audit)}`,
      `Motif : ${formatReason(audit)}`,
      `Date : ${timestamp()}`,
    ]);
  },
};
