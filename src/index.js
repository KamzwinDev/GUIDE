import { GUIDEClient } from './core/Client.js';

const client = new GUIDEClient();

process.on('unhandledRejection', (reason) => {
  client.errors.describe(reason, 'Process:unhandledRejection');
});

process.on('uncaughtException', (error) => {
  client.errors.describe(error, 'Process:uncaughtException');
});

async function main() {
  if (!client.settings.token) {
    client.logger.error('GUIDE', 'DISCORD_TOKEN manquant dans .env (voir .env.example).');
    process.exitCode = 1;
    return;
  }

  await client.load();
  await client.login(client.settings.token);
}

function shutdown(signal) {
  client.logger.info('GUIDE', `Arrêt demandé (${signal}).`);
  client.destroy();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

await main();
