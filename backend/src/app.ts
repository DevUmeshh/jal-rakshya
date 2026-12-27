import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import morgan from 'morgan';
import path from 'path';

import { env } from './config/env';
import { requestId } from './middleware/requestId';
import { AppError, errorHandler, notFoundHandler } from './middleware/errorHandler';
import * as repo from './repositories/waterRepository';

import metaRoutes from './routes/metaRoutes';
import locationRoutes from './routes/locationRoutes';
import waterRoutes from './routes/waterRoutes';
import uploadRoutes from './routes/uploadRoutes';
import authRoutes from './routes/authRoutes';
import reportRoutes from './routes/reportRoutes';
import adminRoutes from './routes/adminRoutes';

export interface JalRakshyaApp extends express.Express {
  _ensureData: () => Promise<void>;
}

export function createApp(): JalRakshyaApp {
  const app = express() as JalRakshyaApp;

  app.set('trust proxy', 1);
  app.use(requestId);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://*.tile.openstreetmap.org',
            'https://*.basemaps.cartocdn.com',
            'https://cdnjs.cloudflare.com',
          ],
          connectSrc: ["'self'"],
          upgradeInsecureRequests: env.IS_VERCEL ? [] : null,
        },
      },
    })
  );

  // Scope CORS to /api only so same-origin static assets are never blocked.
  app.use('/api', (req, res, next) => {
    const corsMiddleware = cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        try {
          if (new URL(origin).host === req.get('host')) return callback(null, true);
        } catch {
          // Malformed Origin falls through to allow-list rejection.
        }
        if (env.CORS_ORIGINS.includes(origin)) return callback(null, true);
        if (env.IS_VERCEL && origin.endsWith('.vercel.app')) return callback(null, true);
        return callback(new AppError(403, 'CORS_ORIGIN_DENIED', `Origin not allowed: ${origin}`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Token', 'X-CSRF-Token', 'X-Request-Id'],
    });
    return corsMiddleware(req, res, next);
  });

  app.use(
    '/api',
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: 'Too many requests, please try again later.',
        error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' },
      },
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('short'));
  }

  app.use('/api', async (_req, _res, next) => {
    try {
      await repo.ensureLoaded();
      next();
    } catch (err) {
      next(err);
    }
  });

  // Versioned REST API (/api/v1)
  const v1 = express.Router();
  v1.use('/', metaRoutes);
  v1.use('/auth', authRoutes);
  v1.use('/reports', reportRoutes);
  v1.use('/admin', adminRoutes);
  v1.use('/locations', locationRoutes);
  v1.use('/water', waterRoutes);
  v1.use('/upload', uploadRoutes);
  app.use('/api/v1', v1);

  // Convenience unversioned system routes
  app.use('/api', metaRoutes);

  // Local production static serving (Vercel serves frontend/dist directly)
  if (env.NODE_ENV === 'production' && !env.IS_VERCEL) {
    const candidates = [
      path.resolve(__dirname, '../../../frontend/dist'),
      path.resolve(__dirname, '../../../../frontend/dist'),
      path.resolve(process.cwd(), 'frontend/dist'),
      path.resolve(process.cwd(), '../frontend/dist'),
    ];
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fs = require('fs') as typeof import('fs');
    const distDir = candidates.find((p) => fs.existsSync(p)) || candidates[0];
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
