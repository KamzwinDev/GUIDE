export default {
  event: 'interactionCreate',
  async execute(client, interaction) {
    await client.router.handle(interaction);
  },
};
