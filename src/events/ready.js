export default {
  event: 'ready',
  once: true,
  async execute(client) {
    client.logger.info('GUIDE', `Connecté en tant que ${client.user.tag}.`);
    await client.startup();
  },
};
