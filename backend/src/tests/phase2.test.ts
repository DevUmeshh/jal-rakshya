import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import * as repo from '../repositories/waterRepository';
import { createApp, type JalRakshyaApp } from '../app';
import { createReportSchema, reportListQuerySchema } from '../routes/reportRoutes';
import { sanitizeFileName } from '../routes/adminRoutes';

describe('Phase 2 bugfix regressions', () => {
  let app: JalRakshyaApp;

  beforeEach(async () => {
    await repo.loadInitialData();
    app = createApp();
  });

  it('rejects partial coordinates and future dates in createReportSchema', () => {
    const partial = createReportSchema.safeParse({
      villageName: 'Abhona',
      depthMeters: 12.5,
      observedDate: '2025-05-01',
      latitude: 20.0,
    });
    expect(partial.success).toBe(false);

    const future = createReportSchema.safeParse({
      villageName: 'Abhona',
      depthMeters: 12.5,
      observedDate: '2099-01-01',
    });
    expect(future.success).toBe(false);

    const valid = createReportSchema.safeParse({
      villageName: 'Abhona',
      depthMeters: 12.5,
      observedDate: '2025-05-01',
      latitude: 20.0,
      longitude: 73.8,
      notes: 'Measured at village borewell',
    });
    expect(valid.success).toBe(true);
  });

  it('validates report status query filter strictly', () => {
    expect(reportListQuerySchema.safeParse({ status: '' }).success).toBe(true);
    expect(reportListQuerySchema.safeParse({ status: 'pending' }).success).toBe(true);
    expect(reportListQuerySchema.safeParse({ status: 'approved' }).success).toBe(true);
    expect(reportListQuerySchema.safeParse({ status: 'rejected' }).success).toBe(true);
    expect(reportListQuerySchema.safeParse({ status: 'bogus' }).success).toBe(false);
  });

  it('sanitizes uploaded CSV filenames against path traversal and control chars', () => {
    expect(sanitizeFileName('../../etc/passwd.csv')).toBe('passwd.csv');
    expect(sanitizeFileName('..hidden/nashik data (2025).csv')).toBe('nashik_data__2025_.csv');
    expect(sanitizeFileName('....csv')).toBe('csv');
    expect(sanitizeFileName('')).toBe('upload.csv');
  });

  it('applies stricter rate limit headers to auth endpoints', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com',
      password: 'password123',
    });
    expect(res.status).toBe(503);
    expect(res.headers['ratelimit-limit']).toBe('20');
  });
});
