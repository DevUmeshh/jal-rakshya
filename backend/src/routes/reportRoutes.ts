import { Router } from 'express';
import { z } from 'zod';
import { VALIDATION_BOUNDS } from '../../../shared/thresholds';
import { getPrisma } from '../db/prisma';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { requireAuth, requireDatabase, requireRole, verifyCsrf } from '../middleware/auth';

const router = Router();

export const createReportSchema = z
  .object({
    villageName: z.string().trim().min(2, 'Village name is required').max(120),
    depthMeters: z.coerce
      .number()
      .finite()
      .min(VALIDATION_BOUNDS.groundwaterLevel.min, 'Depth must be >= 0 m')
      .max(VALIDATION_BOUNDS.groundwaterLevel.max, 'Depth must be <= 300 m'),
    observedDate: z.string().refine((s) => {
      const ms = Date.parse(s);
      if (Number.isNaN(ms)) return false;
      const minMs = Date.UTC(1950, 0, 1);
      const maxMs = Date.now() + 24 * 60 * 60 * 1000;
      return ms >= minMs && ms <= maxMs;
    }, 'Observed date must be between 1950-01-01 and today'),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    notes: z.string().trim().max(500).optional().default(''),
  })
  .refine(
    (data) => (data.latitude === undefined) === (data.longitude === undefined),
    {
      message: 'Provide both latitude and longitude together, or omit both.',
      path: ['latitude'],
    }
  );

export const reportListQuerySchema = z.object({
  status: z.enum(['', 'pending', 'approved', 'rejected']).optional().default(''),
});

const reviewSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  officerNote: z.string().trim().max(500).optional().default(''),
});

// Citizen submits a new well water-level report (unverified until officer approves).
router.post(
  '/',
  requireDatabase,
  requireAuth,
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'INVALID_REPORT', 'Invalid report details', parsed.error.issues);
    }
    const prisma = getPrisma()!;
    const matchedLocation = await prisma.location.findFirst({
      where: { name: { equals: parsed.data.villageName, mode: 'insensitive' } },
      select: { id: true },
    });

    const report = await prisma.citizenReport.create({
      data: {
        userId: req.user!.id,
        locationId: matchedLocation?.id ?? null,
        villageName: parsed.data.villageName,
        depthMeters: parsed.data.depthMeters,
        observedDate: new Date(parsed.data.observedDate),
        latitude: parsed.data.latitude ?? null,
        longitude: parsed.data.longitude ?? null,
        notes: parsed.data.notes,
        status: 'pending',
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'report.submit',
        entityType: 'CitizenReport',
        entityId: report.id,
        details: { villageName: report.villageName, depthMeters: report.depthMeters },
      },
    });

    res.status(201).json({ success: true, report });
  })
);

// Citizen views their own submitted reports and approval status.
router.get(
  '/mine',
  requireDatabase,
  requireAuth,
  asyncHandler(async (req, res) => {
    const prisma = getPrisma()!;
    const reports = await prisma.citizenReport.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, reports });
  })
);

// Officer/Admin views report review queue.
router.get(
  '/',
  requireDatabase,
  requireAuth,
  requireRole('officer', 'admin'),
  asyncHandler(async (req, res) => {
    const parsedQuery = reportListQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(
        400,
        'INVALID_QUERY',
        'Invalid report status filter. Use pending, approved, or rejected.',
        parsedQuery.error.issues
      );
    }
    const validStatus = parsedQuery.data.status || undefined;

    const prisma = getPrisma()!;
    const reports = await prisma.citizenReport.findMany({
      where: validStatus ? { status: validStatus } : undefined,
      include: {
        submittedBy: { select: { name: true, email: true } },
        reviewedBy: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    res.json({ success: true, reports });
  })
);

// Officer/Admin approves or rejects a pending report.
router.patch(
  '/:id/review',
  requireDatabase,
  requireAuth,
  requireRole('officer', 'admin'),
  verifyCsrf,
  asyncHandler(async (req, res) => {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'INVALID_REVIEW', 'Invalid review decision', parsed.error.issues);
    }
    const prisma = getPrisma()!;
    const existing = await prisma.citizenReport.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found.');
    }

    const updated = await prisma.citizenReport.update({
      where: { id: existing.id },
      data: {
        status: parsed.data.status,
        officerNote: parsed.data.officerNote,
        reviewedById: req.user!.id,
        reviewedAt: new Date(),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: `report.${parsed.data.status}`,
        entityType: 'CitizenReport',
        entityId: updated.id,
        details: {
          villageName: updated.villageName,
          previousStatus: existing.status,
          newStatus: updated.status,
          officerNote: parsed.data.officerNote,
        },
      },
    });

    res.json({ success: true, report: updated });
  })
);

export default router;
