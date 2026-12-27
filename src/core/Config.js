import dotenv from 'dotenv';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

dotenv.config({ path: join(root, '.env') });

function idList(value) {
  return String(value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export const config = Object.freeze({
  root,
  token: process.env.DISCORD_TOKEN ?? '',
  prefix: process.env.BOT_PREFIX || '-',
  ownerIds: idList(process.env.OWNER_IDS),
  adminRoleIds: idList(process.env.ADMIN_ROLE_IDS),
  dataDir: join(root, 'data'),
  iconsDir: join(root, 'assets', 'icons'),
  modulesDir: join(root, 'src', 'modules'),
  eventsDir: join(root, 'src', 'events'),
  commandsDir: join(root, 'src', 'commands'),
});
