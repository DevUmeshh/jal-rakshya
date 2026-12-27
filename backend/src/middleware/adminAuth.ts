import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { AppError } from './errorHandler';

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function requireAdminUploadToken(req: Request, _res: Response, next: NextFunction): void {
  const configuredToken = env.ADMIN_UPLOAD_TOKEN;
  if (!configuredToken) {
    next(
      new AppError(
        503,
        'UPLOAD_DISABLED',
        'CSV upload is disabled in read-only mode. Set ADMIN_UPLOAD_TOKEN and connect PostgreSQL for persistent uploads.'
      )
    );
    return;
  }

  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken =
    typeof req.headers['x-admin-token'] === 'string' ? req.headers['x-admin-token'].trim() : '';
  const provided = headerToken || bearerToken;

  if (!provided || !timingSafeMatch(provided, configuredToken)) {
    next(new AppError(401, 'UNAUTHORIZED', 'Valid admin upload token required'));
    return;
  }

  next();
}
