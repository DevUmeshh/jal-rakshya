import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { DEFAULT_COORDS } from '../../../shared/thresholds';
import { env } from '../config/env';
import { getPrisma } from '../db/prisma';
import { parseCsvBuffer } from '../services/csvService';
import { AppError, asyncHandler } from '../middleware/errorHandler';
import { requireAuth, requireDatabase, requireRole, verifyCsrf } from '../middleware/auth';

const router = Router();

/** Strip path traversal, control chars, and overly long file names before storage/audit. */
export function sanitizeFileName(raw: string): string {
  const base = path.basename(raw || 'upload.csv');
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '');
  return (cleaned || 'upload.csv').slice(0, 120);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.UPLOAD_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const validMime =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.mimetype === 'application/octet-stream';
    if (file.originalname.toLowerCase().endsWith('.csv') && validMime) cb(null, true);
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
    const safeFileName = sanitizeFileName(req.file.originalname);
    const parsed = await parseCsvBuffer(req.file.buffer, safeFileName);
    const shouldCommit = parsed.totalRows > 0 && parsed.valid.length > 0 && parsed.rejected.length === 0;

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
              source: safeFileName,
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
              source: safeFileName,
              isDemoSnapshot: false,
            },
          });
        }
      });
    }

    const batch = await prisma.uploadBatch.create({
      data: {
        uploadedById: req.user!.id,
        fileName: safeFileName,
        totalRows: parsed.totalRows,
        acceptedCount: shouldCommit ? parsed.valid.length : 0,
        rejectedCount: parsed.rejected.length,
        committed: shouldCommit,
        errorSample:
          parsed.totalRows === 0
            ? [{ row: 1, errors: ['CSV file is empty or contains no data rows'] }]
            : parsed.rejected.slice(0, 50),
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
      const errorList =
        parsed.totalRows === 0
          ? [{ row: 1, errors: ['CSV file is empty or contains no data rows'] }]
          : parsed.rejected.slice(0, 50);
      res.status(400).json({
        success: false,
        message:
          parsed.totalRows === 0
            ? 'Import rejected: CSV file contains no data rows.'
            : `Import rejected: ${parsed.rejected.length} invalid row(s). Nothing was committed.`,
        report: {
          batchId: batch.id,
          totalRows: parsed.totalRows,
          acceptedCount: 0,
          rejectedCount: parsed.rejected.length,
          committed: false,
          errors: errorList,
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
