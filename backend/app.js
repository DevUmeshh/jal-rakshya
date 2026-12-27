const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');

const env = require('./config/env');
const requestId = require('./middleware/requestId');
const { notFoundHandler, errorHandler, AppError } = require('./middleware/errorHandler');
const repo = require('./repositories/waterRepository');

const metaRoutes = require('./routes/metaRoutes');
const locationRoutes = require('./routes/locationRoutes');
const waterRoutes = require('./routes/waterRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Request correlation ID
  app.use(requestId);

  // Security headers (allow Leaflet map tile & marker image hosts)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https:'],
          fontSrc: ["'self'", 'https:', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://*.tile.openstreetmap.org',
            'https://*.tile.opentopomap.org',
            'https://server.arcgisonline.com',
            'https://*.basemaps.cartocdn.com',
            'https://tiles.stadiamaps.com',
            'https://cdnjs.cloudflare.com',
          ],
          connectSrc: ["'self'"],
          upgradeInsecureRequests: env.IS_VERCEL ? [] : null,
        },
      },
    })
  );

  // CORS allow-list scoped to /api only, always allowing same-origin requests
  app.use('/api', (req, res, next) => {
    const corsMiddleware = cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        try {
          if (new URL(origin).host === req.get('host')) return callback(null, true);
        } catch {
          // Malformed Origin header falls through to allow-list rejection
        }
        if (env.CORS_ORIGINS.includes(origin)) return callback(null, true);
        if (env.IS_VERCEL && origin.endsWith('.vercel.app')) return callback(null, true);
        return callback(new AppError(403, 'CORS_ORIGIN_DENIED', `Origin not allowed: ${origin}`));
      },
      credentials: false,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Token', 'X-Request-Id'],
    });
    return corsMiddleware(req, res, next);
  });

  // Rate limiting for API endpoints
  const apiLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests, please try again later.',
      error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' },
    },
  });
  app.use('/api', apiLimiter);

  // Body parsing limits
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('short'));
  }

  // Ensure CSV data is loaded before API handlers execute
  app.use('/api', async (_req, _res, next) => {
    try {
      await repo.ensureLoaded();
      next();
    } catch (err) {
      next(err);
    }
  });

  // API routes
  app.use('/api', metaRoutes);
  app.use('/api/locations', locationRoutes);
  app.use('/api/water', waterRoutes);
  app.use('/api/upload', uploadRoutes);

  // Static serving in local production mode (Vercel serves frontend/dist directly)
  if (env.NODE_ENV === 'production' && !env.IS_VERCEL) {
    const distDir = path.join(__dirname, '../frontend/dist');
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  app._ensureData = () => repo.ensureLoaded();
  return app;
}

module.exports = { createApp };
