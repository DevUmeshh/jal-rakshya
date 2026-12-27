/**
 * Vercel Serverless Entry Point
 * Loads the compiled TypeScript Express app from backend/dist/.
 */
const { createApp } = require('../backend/dist/backend/src/app');

const app = createApp();

module.exports = async (req, res) => {
  await app._ensureData();
  return app(req, res);
};
