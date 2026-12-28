import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { getPrisma } from '../db/prisma';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import {
  clearAuthCookies,
  requireAuth,
  requireDatabase,
  setAuthCookies,
  signSessionToken,
  verifyCsrf,
} from '../middleware/auth';

const router = Router();

const authAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
    error: {
      code: 'AUTH_RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
  },
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(80),
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(1, 'Password is required').max(128),
});

router.post(
  '/register',
  authAttemptLimiter,
  requireDatabase,
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'INVALID_INPUT', 'Invalid registration details', parsed.error.issues);
    }
    const prisma = getPrisma()!;
    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) {
      throw new AppError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        role: 'citizen',
      },
      select: { id: true, email: true, name: true, role: true },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'user.register',
        entityType: 'User',
        entityId: user.id,
      },
    });

    const token = signSessionToken(user);
    const csrfToken = setAuthCookies(res, token, req);
    res.status(201).json({ success: true, user, csrfToken });
  })
);

router.post(
  '/login',
  authAttemptLimiter,
  requireDatabase,
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'INVALID_INPUT', 'Invalid email or password', parsed.error.issues);
    }
    const prisma = getPrisma()!;
    const found = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (!found || !(await bcrypt.compare(parsed.data.password, found.passwordHash))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    const user = { id: found.id, email: found.email, name: found.name, role: found.role };
    const token = signSessionToken(user);
    const csrfToken = setAuthCookies(res, token, req);
    res.json({ success: true, user, csrfToken });
  })
);

router.post('/logout', verifyCsrf, (req, res) => {
  clearAuthCookies(res, req);
  res.json({ success: true, message: 'Signed out.' });
});

router.get(
  '/me',
  requireDatabase,
  requireAuth,
  (req, res) => {
    res.json({ success: true, user: req.user });
  }
);

export default router;
