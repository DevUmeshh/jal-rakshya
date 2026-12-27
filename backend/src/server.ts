import 'dotenv/config';
import { env } from './config/env';
import * as repo from './repositories/waterRepository';
import { createApp } from './app';

const app = createApp();

async function start() {
  const stats = await repo.loadInitialData();
  console.log(
    `Loaded ${stats.acceptedRows} real CSV row(s) (${stats.rejectedRows} rejected) from ${stats.dataset}`
  );

  const server = app.listen(env.PORT, () => {
    console.log(`Jal-Rakshya API v1 listening on http://localhost:${env.PORT}/api/v1`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Startup error:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}

export default app;
