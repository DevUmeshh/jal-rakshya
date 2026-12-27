import type { Request, Response, NextFunction } from 'express';
import * as waterService from '../services/waterService';
import { AppError, asyncHandler } from '../middleware/errorHandler';

export const uploadCsv = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  if (!req.file || !req.file.buffer) {
    next(new AppError(400, 'FILE_REQUIRED', 'No CSV file uploaded under field name "csvFile"'));
    return;
  }

  const report = await waterService.ingestCsvBuffer(req.file.buffer, req.file.originalname);

  if (report.rejectedCount > 0) {
    res.status(400).json({
      success: false,
      message: `CSV validation failed: ${report.rejectedCount} invalid row(s) rejected. Nothing was committed.`,
      error: {
        code: 'CSV_VALIDATION_FAILED',
        message: `${report.rejectedCount} row(s) failed schema or range validation`,
      },
      report,
    });
    return;
  }

  if (report.totalRows === 0) {
    next(new AppError(400, 'EMPTY_CSV', 'CSV file contains no valid data rows'));
    return;
  }

  res.status(200).json({
    success: true,
    message: `Validated and loaded ${report.acceptedCount} record(s) into memory.`,
    report,
  });
});
