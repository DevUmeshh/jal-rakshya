const path = require('path');

function parseCorsOrigins(raw) {
  if (!raw || !raw.trim()) {
    return [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ];
  }
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,
  IS_VERCEL: Boolean(process.env.VERCEL),
  ADMIN_UPLOAD_TOKEN: process.env.ADMIN_UPLOAD_TOKEN || '',
  CORS_ORIGINS: parseCorsOrigins(process.env.CORS_ORIGINS),
  CSV_PATH: process.env.CSV_PATH
    ? path.resolve(process.env.CSV_PATH)
    : path.resolve(__dirname, '..', '..', 'data', 'raw', 'new_nsk_gwater.csv'),
  DATASET_SOURCE: 'Bundled snapshot CSV (data/raw/new_nsk_gwater.csv)',
  DATASET_NAME: 'new_nsk_gwater.csv',
  RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX) || 300,
  UPLOAD_MAX_BYTES: 5 * 1024 * 1024, // 5 MB
};

module.exports = env;
