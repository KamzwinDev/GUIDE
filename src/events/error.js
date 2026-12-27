export default {
  event: 'error',
  async execute(client, error) {
    client.errors.describe(error, 'Discord:error');
  },
};
