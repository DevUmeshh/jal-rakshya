import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import type { UserRole } from '@prisma/client';
import { isDatabaseConfigured } from '../db/prisma';
import { AppError } from './errorHandler';

export const AUTH_COOKIE = 'jr_session';
export const CSRF_COOKIE = 'jr_csrf';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 24) {
    throw new AppError(
      503,
      'AUTH_NOT_CONFIGURED',
      'JWT_SECRET (at least 24 chars) is not configured on this server.'
    );
  }
  return secret;
}

export function signSessionToken(user: AuthUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    getJwtSecret(),
    { expiresIn: '2h' }
  );
}

export function setAuthCookies(res: Response, token: string, req?: Request): string {
  const secure =
    process.env.NODE_ENV === 'production' &&
    (Boolean(process.env.VERCEL) ||
      process.env.FORCE_SECURE_COOKIES === 'true' ||
      Boolean(req?.secure));
  const csrfToken = crypto.randomBytes(24).toString('hex');

  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 2 * 60 * 60 * 1000,
  });
  res.cookie(CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 2 * 60 * 60 * 1000,
  });
  return csrfToken;
}

export function clearAuthCookies(res: Response, req?: Request): void {
  const secure =
    process.env.NODE_ENV === 'production' &&
    (Boolean(process.env.VERCEL) ||
      process.env.FORCE_SECURE_COOKIES === 'true' ||
      Boolean(req?.secure));
  res.clearCookie(AUTH_COOKIE, { path: '/', httpOnly: true, sameSite: 'lax', secure });
  res.clearCookie(CSRF_COOKIE, { path: '/', httpOnly: false, sameSite: 'lax', secure });
}

export function requireDatabase(_req: Request, _res: Response, next: NextFunction): void {
  if (!isDatabaseConfigured()) {
    next(
      new AppError(
        503,
        'DATABASE_REQUIRED',
        'PostgreSQL (DATABASE_URL) is not configured on this deployment. Add Neon DATABASE_URL, DIRECT_URL, and JWT_SECRET in Vercel Environment Variables to enable accounts, reports, and officer review.'
      )
    );
    return;
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[AUTH_COOKIE];
  if (!token || typeof token !== 'string') {
    next(new AppError(401, 'UNAUTHENTICATED', 'Sign in required.'));
    return;
  }
  try {
    const payload = jwt.verify(token, getJwtSecret()) as {
      sub: string;
      email: string;
      name: string;
      role: UserRole;
    };
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    };
    next();
  } catch {
    next(new AppError(401, 'INVALID_SESSION', 'Your session has expired. Please sign in again.'));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'UNAUTHENTICATED', 'Sign in required.'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission for this action.'));
      return;
    }
    next();
  };
}

function timingSafeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/** Double-submit CSRF check for cookie-authenticated state-changing routes. */
export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }
  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];
  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !cookieToken ||
    !timingSafeEqual(cookieToken, headerToken)
  ) {
    next(new AppError(403, 'CSRF_INVALID', 'Invalid or missing CSRF token.'));
    return;
  }
  next();
}
