const crypto = require('crypto');
const env = require('../config/env');
const { AppError } = require('./errorHandler');

function timingSafeMatch(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireAdminUploadToken(req, _res, next) {
  const configuredToken = env.ADMIN_UPLOAD_TOKEN;
  if (!configuredToken) {
    return next(
      new AppError(
        503,
        'UPLOAD_DISABLED',
        'CSV upload is disabled in this read-only deployment. Set ADMIN_UPLOAD_TOKEN (and use persistent Postgres in production) to enable admin uploads.'
      )
    );
  }

  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = typeof req.headers['x-admin-token'] === 'string'
    ? req.headers['x-admin-token'].trim()
    : '';
  const provided = headerToken || bearerToken;

  if (!provided || !timingSafeMatch(provided, configuredToken)) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Valid admin upload token required'));
  }

  return next();
}

module.exports = { requireAdminUploadToken };
