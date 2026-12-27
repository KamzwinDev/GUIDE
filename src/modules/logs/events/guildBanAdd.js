import { AuditLogEvent, findAudit, formatActor, formatReason } from '../audit.js';
import { PANEL_EMOJIS } from '../config.js';
import { timestamp } from '../format.js';
import { emitCategory } from '../helpers.js';

export default {
  event: 'guildBanAdd',
  async execute(client, ban) {
    const audit = await findAudit(ban.guild, AuditLogEvent.MemberBanAdd, ban.user.id);
    await emitCategory(client, ban.guild, 'moderation', [
      `## ${PANEL_EMOJIS.shield} Bannissement`,
      `Membre : <@${ban.user.id}> (\`${ban.user.id}\`)`,
      `Modérateur : ${formatActor(audit)}`,
      `Motif : ${formatReason(audit) !== 'aucune' ? formatReason(audit) : (ban.reason ?? 'aucun')}`,
      `Date : ${timestamp()}`,
    ]);
  },
};
