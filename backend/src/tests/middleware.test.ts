import { describe, it, expect, vi, afterEach } from 'vitest';
import type { Request, Response } from 'express';
import { requestId } from '../middleware/requestId';
import { AppError, errorHandler, notFoundHandler } from '../middleware/errorHandler';

function mockRes() {
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    setHeader: vi.fn((k: string, v: string) => {
      headers[k] = v;
    }),
    status: vi.fn(function (this: { statusCode: number }, code: number) {
      this.statusCode = code;
      return this;
    }),
    json: vi.fn(function (this: { body: unknown }, payload: unknown) {
      this.body = payload;
      return this;
    }),
    headers,
  };
  return res;
}

describe('requestId and errorHandler middleware', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it('echoes valid incoming x-request-id and generates UUID otherwise', () => {
    const req1 = { headers: { 'x-request-id': 'trace-abc-123' } } as unknown as Request;
    const res1 = mockRes();
    const next1 = vi.fn();
    requestId(req1, res1 as unknown as Response, next1);
    expect(req1.requestId).toBe('trace-abc-123');
    expect(res1.headers['X-Request-Id']).toBe('trace-abc-123');
    expect(next1).toHaveBeenCalledTimes(1);

    const req2 = { headers: { 'x-request-id': 'x'.repeat(200) } } as unknown as Request;
    const res2 = mockRes();
    requestId(req2, res2 as unknown as Response, vi.fn());
    expect(req2.requestId).toBeTruthy();
    expect(req2.requestId).not.toBe('x'.repeat(200));
  });

  it('forwards 404 AppError only for /api/ routes', () => {
    const nextApi = vi.fn();
    notFoundHandler(
      { path: '/api/v1/missing', method: 'GET', originalUrl: '/api/v1/missing' } as Request,
      {} as Response,
      nextApi
    );
    expect(nextApi.mock.calls[0][0]).toBeInstanceOf(AppError);
    expect((nextApi.mock.calls[0][0] as AppError).statusCode).toBe(404);

    const nextPage = vi.fn();
    notFoundHandler({ path: '/priority', method: 'GET', originalUrl: '/priority' } as Request, {} as Response, nextPage);
    expect(nextPage).toHaveBeenCalledWith();
  });

  it('formats Multer, CORS, JSON parse, and production 500 errors consistently', () => {
    const req = { requestId: 'req-1' } as Request;

    const resMulter = mockRes();
    errorHandler({ name: 'MulterError', code: 'LIMIT_FILE_SIZE' }, req, resMulter as unknown as Response, vi.fn());
    expect(resMulter.statusCode).toBe(413);
    expect((resMulter.body as { error: { code: string } }).error.code).toBe('LIMIT_FILE_SIZE');

    const resCors = mockRes();
    errorHandler({ code: 'CORS_ORIGIN_DENIED', message: 'Blocked origin' }, req, resCors as unknown as Response, vi.fn());
    expect(resCors.statusCode).toBe(403);

    const resJson = mockRes();
    errorHandler({ type: 'entity.parse.failed' }, req, resJson as unknown as Response, vi.fn());
    expect(resJson.statusCode).toBe(400);
    expect((resJson.body as { error: { code: string } }).error.code).toBe('INVALID_JSON');

    process.env.NODE_ENV = 'production';
    const resProd = mockRes();
    errorHandler(new Error('secret stack info'), req, resProd as unknown as Response, vi.fn());
    expect(resProd.statusCode).toBe(500);
    expect((resProd.body as { message: string }).message).toBe('An unexpected internal error occurred');
  });
});
