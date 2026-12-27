import { AuditLogEvent, findAudit, formatActor, formatReason } from '../audit.js';
import { PANEL_EMOJIS } from '../config.js';
import { timestamp } from '../format.js';
import { emitCategory } from '../helpers.js';

export default {
  event: 'guildMemberUpdate',
  async execute(client, oldMember, newMember) {
    const guild = newMember.guild;
    const oldUntil = oldMember.communicationDisabledUntilTimestamp ?? null;
    const newUntil = newMember.communicationDisabledUntilTimestamp ?? null;
    const now = Date.now();

    if (newUntil && newUntil > (oldUntil ?? 0) && newUntil > now) {
      const audit = await findAudit(guild, AuditLogEvent.MemberUpdate, newMember.id);
      const minutes = Math.max(1, Math.round((newUntil - now) / 60_000));
      await emitCategory(client, guild, 'moderation', [
        `## ${PANEL_EMOJIS.shield} Timeout appliqué`,
        `Membre : <@${newMember.id}> (\`${newMember.id}\`)`,
        `Durée : environ ${minutes} minute(s)`,
        `Modérateur : ${formatActor(audit)}`,
        `Motif : ${formatReason(audit)}`,
        `Fin : <t:${Math.floor(newUntil / 1000)}:f>`,
        `Date : ${timestamp()}`,
      ]);
    } else if (oldUntil && oldUntil > now && (!newUntil || newUntil <= now)) {
      const audit = await findAudit(guild, AuditLogEvent.MemberUpdate, newMember.id);
      await emitCategory(client, guild, 'moderation', [
        `## ${PANEL_EMOJIS.shield} Timeout levé`,
        `Membre : <@${newMember.id}> (\`${newMember.id}\`)`,
        `Modérateur : ${formatActor(audit)}`,
        `Motif : ${formatReason(audit)}`,
        `Date : ${timestamp()}`,
      ]);
    }

    const oldRoles = new Set(oldMember.roles.cache.keys());
    const newRoles = new Set(newMember.roles.cache.keys());
    const added = [...newRoles].filter((id) => !oldRoles.has(id));
    const removed = [...oldRoles].filter((id) => !newRoles.has(id));
    if (!added.length && !removed.length) return;

    const nameOf = (id) => guild.roles.cache.get(id)?.name ?? id;
    await emitCategory(client, guild, 'roles', [
      `## ${PANEL_EMOJIS.settings} Rôles modifiés`,
      `Membre : <@${newMember.id}> (\`${newMember.id}\`)`,
      added.length ? `Ajoutés : ${added.map(nameOf).join(', ')}` : '',
      removed.length ? `Retirés : ${removed.map(nameOf).join(', ')}` : '',
      `Date : ${timestamp()}`,
    ].filter(Boolean));
  },
};
