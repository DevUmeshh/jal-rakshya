/**
 * Vercel Serverless Function Entry Point
 * Wraps the Express app and ensures the bundled CSV is loaded on cold starts.
 */
const { createApp } = require('../backend/app');

const app = createApp();

module.exports = async (req, res) => {
  await app._ensureData();
  return app(req, res);
};
