import { createApp } from './api.ts';

const app = createApp({
  send: async (messages) => console.log(messages.join('\n')),
});

const port = await app.start(Number(process.env.PORT ?? 3000));
console.log(`Order desk listening on port ${port}`);

process.once('SIGINT', () => void app.stop());
process.once('SIGTERM', () => void app.stop());
