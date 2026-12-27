import { Router } from 'express';
import multer from 'multer';
import { DEFAULT_COORDS } from '../../../shared/thresholds';
import { env } from '../config/env';
import { getPrisma } from '../db/prisma';
import { parseCsvBuffer } from '../services/csvService';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { requireAuth, requireDatabase, requireRole, verifyCsrf } from '../middleware/auth';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith('.csv')) cb(null, true);
    else cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only .csv files are allowed'));
  },
});

router.get(
  '/audit-logs',
  requireDatabase,
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const prisma = getPrisma()!;
    const logs = await prisma.auditLog.findMany({
      include: { actor: { select: { name: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ success: true, logs });
  })
);

router.get(
  '/uploads',
  requireDatabase,
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const prisma = getPrisma()!;
    const uploads = await prisma.uploadBatch.findMany({
      include: { uploadedBy: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ success: true, uploads });
  })
);

router.post(
  '/import-csv',
  requireDatabase,
  requireAuth,
  requireRole('admin'),
  verifyCsrf,
  upload.single('csvFile'),
  asyncHandler(async (req, res) => {
    if (!req.file?.buffer) {
      throw new AppError(400, 'FILE_REQUIRED', 'Upload a CSV file under field name "csvFile".');
    }

    const prisma = getPrisma()!;
    const parsed = await parseCsvBuffer(req.file.buffer, req.file.originalname);
    const shouldCommit = parsed.valid.length > 0 && parsed.rejected.length === 0;

    if (shouldCommit) {
      await prisma.$transaction(async (tx) => {
        for (const row of parsed.valid) {
          const hasCoords = row.latitude !== null && row.longitude !== null;
          const loc = await tx.location.upsert({
            where: { name: row.location },
            update: hasCoords
              ? { latitude: row.latitude!, longitude: row.longitude!, hasVerifiedCoords: true }
              : {},
            create: {
              name: row.location,
              latitude: hasCoords ? row.latitude! : DEFAULT_COORDS.latitude,
              longitude: hasCoords ? row.longitude! : DEFAULT_COORDS.longitude,
              hasVerifiedCoords: hasCoords,
            },
          });

          await tx.waterReading.upsert({
            where: { locationId_year: { locationId: loc.id, year: row.year } },
            update: {
              consumption: row.consumption,
              perCapitaUsage: row.perCapitaUsage,
              agriculturalUsage: row.agriculturalUsage,
              industrialUsage: row.industrialUsage,
              householdUsage: row.householdUsage,
              rainfall: row.rainfall,
              depletionRate: row.depletionRate,
              scarcityLevel: row.scarcityLevel,
              ph: row.ph,
              groundwaterLevel: row.groundwaterLevel,
              source: req.file!.originalname,
              isDemoSnapshot: false,
            },
            create: {
              locationId: loc.id,
              year: row.year,
              consumption: row.consumption,
              perCapitaUsage: row.perCapitaUsage,
              agriculturalUsage: row.agriculturalUsage,
              industrialUsage: row.industrialUsage,
              householdUsage: row.householdUsage,
              rainfall: row.rainfall,
              depletionRate: row.depletionRate,
              scarcityLevel: row.scarcityLevel,
              ph: row.ph,
              groundwaterLevel: row.groundwaterLevel,
              source: req.file!.originalname,
              isDemoSnapshot: false,
            },
          });
        }
      });
    }

    const batch = await prisma.uploadBatch.create({
      data: {
        uploadedById: req.user!.id,
        fileName: req.file.originalname,
        totalRows: parsed.totalRows,
        acceptedCount: shouldCommit ? parsed.valid.length : 0,
        rejectedCount: parsed.rejected.length,
        committed: shouldCommit,
        errorSample: parsed.rejected.slice(0, 50),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: shouldCommit ? 'csv.import.committed' : 'csv.import.rejected',
        entityType: 'UploadBatch',
        entityId: batch.id,
        details: {
          fileName: batch.fileName,
          acceptedCount: batch.acceptedCount,
          rejectedCount: batch.rejectedCount,
        },
      },
    });

    if (!shouldCommit) {
      res.status(400).json({
        success: false,
        message: `Import rejected: ${parsed.rejected.length} invalid row(s). Nothing was committed.`,
        report: {
          batchId: batch.id,
          totalRows: parsed.totalRows,
          acceptedCount: 0,
          rejectedCount: parsed.rejected.length,
          committed: false,
          errors: parsed.rejected.slice(0, 50),
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Imported ${parsed.valid.length} validated row(s).`,
      report: {
        batchId: batch.id,
        totalRows: parsed.totalRows,
        acceptedCount: parsed.valid.length,
        rejectedCount: 0,
        committed: true,
        errors: [],
      },
    });
  })
);

export default router;
