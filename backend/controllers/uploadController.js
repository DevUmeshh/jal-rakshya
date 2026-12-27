const waterService = require('../services/waterService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.uploadCsv = asyncHandler(async (req, res, next) => {
  if (!req.file || !req.file.buffer) {
    return next(new AppError(400, 'FILE_REQUIRED', 'No CSV file uploaded under field name "csvFile"'));
  }

  const report = await waterService.ingestCsvBuffer(req.file.buffer, req.file.originalname);

  if (report.rejectedCount > 0) {
    return res.status(400).json({
      success: false,
      message: `CSV validation failed: ${report.rejectedCount} invalid row(s) rejected. Nothing was committed.`,
      error: {
        code: 'CSV_VALIDATION_FAILED',
        message: `${report.rejectedCount} row(s) failed schema or range validation`,
      },
      report,
    });
  }

  if (report.totalRows === 0) {
    return next(new AppError(400, 'EMPTY_CSV', 'CSV file contains no valid data rows'));
  }

  res.status(200).json({
    success: true,
    message: `Validated and loaded ${report.acceptedCount} record(s) into memory.`,
    report,
  });
});
