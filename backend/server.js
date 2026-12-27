require('dotenv').config();
const env = require('./config/env');
const repo = require('./repositories/waterRepository');
const { createApp } = require('./app');

const app = createApp();

async function start() {
  const stats = await repo.loadInitialData();
  console.log(
    `Loaded ${stats.acceptedRows} real CSV row(s) (${stats.rejectedRows} rejected) from ${stats.dataset}`
  );

  const server = app.listen(env.PORT, () => {
    console.log(`Jal-Rakshya API listening on http://localhost:${env.PORT}/api`);
  });

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(() => {
      console.log('HTTP server closed.');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Startup error:', err.message);
    process.exit(1);
  });
}

module.exports = app;
