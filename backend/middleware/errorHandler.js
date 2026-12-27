class AppError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

function notFoundHandler(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
  }
  return next();
}

function errorHandler(err, req, res, _next) {
  // Handle multer errors cleanly
  if (err && err.name === 'MulterError') {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({
      success: false,
      message: err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds the 5 MB limit' : err.message,
      error: {
        code: err.code || 'UPLOAD_ERROR',
        message: err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds the 5 MB limit' : err.message,
      },
      requestId: req.requestId || null,
    });
  }

  // Handle CORS rejection
  if (err && err.code === 'CORS_ORIGIN_DENIED') {
    return res.status(403).json({
      success: false,
      message: err.message,
      error: { code: 'CORS_ORIGIN_DENIED', message: err.message },
      requestId: req.requestId || null,
    });
  }

  // Handle malformed JSON body
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
      error: { code: 'INVALID_JSON', message: 'Malformed JSON request body' },
      requestId: req.requestId || null,
    });
  }

  const statusCode = err instanceof AppError ? err.statusCode : (err.status || err.statusCode || 500);
  const code = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
  const message = statusCode >= 500 && process.env.NODE_ENV === 'production'
    ? 'An unexpected internal error occurred'
    : (err.message || 'Internal Server Error');

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(`[${req.requestId || 'no-id'}]`, err);
  }

  const payload = {
    success: false,
    message,
    error: {
      code,
      message,
      ...(err.details ? { details: err.details } : {}),
    },
    requestId: req.requestId || null,
  };

  res.status(statusCode).json(payload);
}

module.exports = { AppError, asyncHandler, notFoundHandler, errorHandler };
