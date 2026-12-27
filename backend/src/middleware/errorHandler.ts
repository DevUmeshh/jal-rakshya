import type { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details: unknown;

  constructor(statusCode: number, code: string, message: string, details: unknown = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  if (req.path.startsWith('/api/')) {
    next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
    return;
  }
  next();
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const maybeErr = err as {
    name?: string;
    code?: string;
    type?: string;
    status?: number;
    statusCode?: number;
    message?: string;
    details?: unknown;
  };

  if (maybeErr?.name === 'MulterError') {
    const status = maybeErr.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message =
      maybeErr.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB limit'
        : maybeErr.message || 'Upload error';
    res.status(status).json({
      success: false,
      message,
      error: { code: maybeErr.code || 'UPLOAD_ERROR', message },
      requestId: req.requestId || null,
    });
    return;
  }

  if (maybeErr?.code === 'CORS_ORIGIN_DENIED') {
    res.status(403).json({
      success: false,
      message: maybeErr.message || 'Origin denied',
      error: { code: 'CORS_ORIGIN_DENIED', message: maybeErr.message || 'Origin denied' },
      requestId: req.requestId || null,
    });
    return;
  }

  if (maybeErr?.type === 'entity.parse.failed') {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
      error: { code: 'INVALID_JSON', message: 'Malformed JSON request body' },
      requestId: req.requestId || null,
    });
    return;
  }

  const statusCode =
    err instanceof AppError ? err.statusCode : maybeErr?.status || maybeErr?.statusCode || 500;
  const code = err instanceof AppError ? err.code : 'INTERNAL_ERROR';
  const rawMessage = maybeErr?.message || 'Internal Server Error';
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred'
      : rawMessage;

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(`[${req.requestId || 'no-id'}]`, err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    error: {
      code,
      message,
      ...(err instanceof AppError && err.details ? { details: err.details } : {}),
    },
    requestId: req.requestId || null,
  });
}
