export default {
  event: 'messageCreate',
  async execute(client, message) {
    if (message.author.bot || !message.inGuild()) return;
    try {
      await client.commands.handleMessage(message);
    } catch (error) {
      await client.errors.respond(message, error, 'Commande');
    }
  },
};
