import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { env } from '../config/env';
import * as repo from '../repositories/waterRepository';
import { createApp, type JalRakshyaApp } from '../app';
import { validateCsvRow } from '../validators/waterSchema';
import {
  calculateDepletionIndex,
  calculateSustainabilityScore,
  calculateWaterScore,
  calculateWQI,
  linearRegression,
  predictFuture,
} from '../services/waterScoreService';
import {
  getPriorityReasons,
  getStatus,
  haversineKm,
  STATUS_BANDS,
} from '../../../shared/thresholds';

describe('Jal-Rakshya API v1 (TypeScript)', () => {
  let app: JalRakshyaApp;

  beforeEach(async () => {
    env.ADMIN_UPLOAD_TOKEN = '';
    await repo.loadInitialData();
    app = createApp();
  });

  it('serves only real CSV rows with zero synthetic inflation', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.loadedRecords).toBe(314);
    expect(health.headers['x-request-id']).toBeTruthy();

    const locs = await request(app).get('/api/v1/locations?limit=500');
    expect(locs.body.pagination.total).toBe(314);

    const sampleLoc = encodeURIComponent(locs.body.data[0].name);
    const rows = await request(app).get(`/api/v1/water/${sampleLoc}`);
    expect(rows.status).toBe(200);
    expect(rows.body.count).toBe(1);
    expect(rows.body.hasMultiYearHistory).toBe(false);
  });

  it('agrees on Safe/Warning/Critical counts across stats, alerts, and priority list', async () => {
    const [statsRes, alertsRes, priorityRes] = await Promise.all([
      request(app).get('/api/v1/water/stats/district'),
      request(app).get('/api/v1/water/district-alerts'),
      request(app).get('/api/v1/water/priority?limit=1'),
    ]);

    const s = statsRes.body.stats;
    const a = alertsRes.body.summary;
    const p = priorityRes.body.summary;

    expect(s.safeCount).toBe(a.safeCount);
    expect(s.warningCount).toBe(a.warningCount);
    expect(s.criticalCount).toBe(a.criticalCount);
    expect(p.safeCount).toBe(s.safeCount);
    expect(p.warningCount).toBe(s.warningCount);
    expect(p.criticalCount).toBe(s.criticalCount);
    expect(s.safeCount + s.warningCount + s.criticalCount).toBe(314);
  });

  it('hides forecasts and YoY changes when history is too short', async () => {
    const pred = await request(app).get('/api/v1/water/Abhona/predictions');
    expect(pred.status).toBe(200);
    expect(pred.body.available).toBe(false);
    expect(pred.body.predictions).toEqual([]);

    const changes = await request(app).get('/api/v1/water/Abhona/yearly-changes');
    expect(changes.status).toBe(200);
    expect(changes.body.available).toBe(false);

    const summary = await request(app).get('/api/v1/water/Abhona/summary');
    expect(summary.status).toBe(200);
    expect(summary.body.summary.trendAvailable).toBe(false);
    expect(summary.body.summary.recommendedActions).toHaveLength(3);
  });

  it('computes forecast when >= 3 real points exist', () => {
    const result = predictFuture(
      [
        { year: 2020, groundwaterLevel: 10, rainfall: 900, depletionRate: 3 },
        { year: 2021, groundwaterLevel: 11, rainfall: 850, depletionRate: 3.5 },
        { year: 2022, groundwaterLevel: 12, rainfall: 800, depletionRate: 4 },
      ],
      2
    );
    expect(result.available).toBe(true);
    expect(result.predictions).toHaveLength(2);
  });

  it('serves verified official links and omits fake gov updates', async () => {
    const res = await request(app).get('/api/v1/resources/official');
    expect(res.status).toBe(200);
    expect(res.body.links.length).toBeGreaterThanOrEqual(4);
    for (const l of res.body.links) {
      expect(l.url.startsWith('https://')).toBe(true);
    }
    const fake = await request(app).get('/api/v1/water/district-gov-updates');
    expect(fake.status).toBe(404);
  });

  it('computes Haversine nearby stations and village-vs-district comparison', async () => {
    const near = await request(app).get('/api/v1/locations/nearby?lat=19.9975&lng=73.7898&limit=4');
    expect(near.status).toBe(200);
    expect(near.body.data).toHaveLength(4);
    expect(haversineKm(19.9975, 73.7898, 19.9975, 73.7898)).toBe(0);

    const cmp = await request(app).get('/api/v1/water/compare?location=Abhona&nearbyLimit=3');
    expect(cmp.status).toBe(200);
    expect(cmp.body.comparison.districtAverage.totalLocations).toBe(314);
    expect(cmp.body.comparison.nearby).toHaveLength(3);

    // Invalid numeric query params must return 400 rather than silently coercing
    expect((await request(app).get('/api/v1/water/compare?location=Abhona&nearbyLimit=-5')).status).toBe(400);
    expect((await request(app).get('/api/v1/water/compare?location=Abhona&nearbyLimit=abc')).status).toBe(400);
    expect((await request(app).get('/api/v1/water/Abhona/predictions?years=-2')).status).toBe(400);
    expect((await request(app).get('/api/v1/water/Abhona/predictions?years=abc')).status).toBe(400);
    expect((await request(app).get('/api/v1/water/Abhona/predictions?years=99')).status).toBe(400);
  });

  it('protects CSV upload and rejects invalid values like -999', async () => {
    const disabled = await request(app).post('/api/v1/upload/csv');
    expect(disabled.status).toBe(503);

    env.ADMIN_UPLOAD_TOKEN = 'secret-test-token';
    const unauth = await request(app).post('/api/v1/upload/csv').set('x-admin-token', 'wrong');
    expect(unauth.status).toBe(401);

    const badCsv = [
      'Location,Year,Consumption (Ml),Per Capita Water Usage (l/d),Agricultural Water Usage (Ml),Industrial Water Usage (Ml),Household Water Usage (Ml),Rainfall (mm),Groundwater Depletion Rate (%),Water Scarcity Level,pH,Groundwater Level (m),Latitude,Longitude',
      'BadStation,2022,500,120,200,100,200,800,3.5,Moderate,7.1,-999,20.0,73.8',
    ].join('\n');

    const badUpload = await request(app)
      .post('/api/v1/upload/csv')
      .set('x-admin-token', 'secret-test-token')
      .attach('csvFile', Buffer.from(badCsv), 'bad.csv');

    expect(badUpload.status).toBe(400);
    expect(badUpload.body.report.rejectedCount).toBe(1);
    expect(repo.findLocation('BadStation')).toBeNull();
  });

  it('enforces shared score bounds and CORS rules', async () => {
    expect(calculateWaterScore({ groundwaterLevel: 4, rainfall: 1500, depletionRate: 0, ph: 7 })).toBe(100);
    expect(getStatus(STATUS_BANDS.safeMin)).toBe('Safe');
    expect(getStatus(STATUS_BANDS.warningMin)).toBe('Warning');
    expect(getStatus(STATUS_BANDS.warningMin - 1)).toBe('Critical');

    const check = validateCsvRow({ Location: 'X', Year: '2022', 'Groundwater Level (m)': '-999' });
    expect(check.ok).toBe(false);

    const denied = await request(app).get('/api/v1/health').set('Origin', 'https://evil.example');
    expect(denied.status).toBe(403);

    const allowed = await request(app)
      .get('/api/v1/health')
      .set('Host', 'app.example.com')
      .set('Origin', 'https://app.example.com');
    expect(allowed.status).toBe(200);
  });

  it('guards auth, citizen report, officer, and admin endpoints cleanly', async () => {
    const prevDb = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    // Without DATABASE_URL, DB-backed routes return explicit 503 DATABASE_REQUIRED
    const regNoDb = await request(app).post('/api/v1/auth/register').send({
      name: 'Test Citizen',
      email: 'citizen@example.com',
      password: 'password123',
    });
    expect(regNoDb.status).toBe(503);
    expect(regNoDb.body.error.code).toBe('DATABASE_REQUIRED');

    const reportsNoDb = await request(app).get('/api/v1/reports/mine');
    expect(reportsNoDb.status).toBe(503);

    // With DATABASE_URL set, unauthenticated requests are refused with 401 and logout enforces CSRF 403
    process.env.DATABASE_URL = 'postgresql://placeholder:placeholder@localhost:5432/test';
    const meUnauth = await request(app).get('/api/v1/auth/me');
    expect(meUnauth.status).toBe(401);

    const officerUnauth = await request(app).get('/api/v1/reports');
    expect(officerUnauth.status).toBe(401);

    const adminUnauth = await request(app).get('/api/v1/admin/audit-logs');
    expect(adminUnauth.status).toBe(401);

    const logoutNoCsrf = await request(app).post('/api/v1/auth/logout');
    expect(logoutNoCsrf.status).toBe(403);
    expect(logoutNoCsrf.body.error.code).toBe('CSRF_INVALID');

    if (prevDb) process.env.DATABASE_URL = prevDb;
    else delete process.env.DATABASE_URL;
  });

  it('computes WQI, depletion index, sustainability score, and linear regression', () => {
    expect(calculateWQI(7.0)).toEqual({ index: 'Excellent', value: 95 });
    expect(calculateWQI(7.8)).toEqual({ index: 'Good', value: 75 });
    expect(calculateWQI(8.3)).toEqual({ index: 'Fair', value: 55 });
    expect(calculateWQI(9.0)).toEqual({ index: 'Poor', value: 30 });

    expect(calculateDepletionIndex(1.5).index).toBe('Sustainable');
    expect(calculateDepletionIndex(3.0).index).toBe('Moderate');
    expect(calculateDepletionIndex(5.0).index).toBe('Concerning');
    expect(calculateDepletionIndex(7.5).index).toBe('Critical');

    const sustainability = calculateSustainabilityScore({
      location: 'TestVillage',
      year: 2022,
      consumption: 100,
      perCapitaUsage: 100,
      agriculturalUsage: 50,
      industrialUsage: 20,
      householdUsage: 30,
      rainfall: 1500,
      depletionRate: 0,
      scarcityLevel: 'Low',
      ph: 7.0,
      groundwaterLevel: 5,
      latitude: 20,
      longitude: 73.8,
      source: 'test',
      isDemoSnapshot: true,
      lastUpdated: new Date().toISOString(),
    });
    expect(sustainability).toBe(100);

    expect(linearRegression([{ x: 2020, y: 5 }])).toEqual({ slope: 0, intercept: 0 });
    const reg = linearRegression([
      { x: 1, y: 2 },
      { x: 2, y: 4 },
      { x: 3, y: 6 },
    ]);
    expect(reg.slope).toBeCloseTo(2, 5);
    expect(reg.intercept).toBeCloseTo(0, 5);

    const reasons = getPriorityReasons({
      groundwaterLevel: 16,
      rainfall: 550,
      depletionRate: 8,
      ph: 8.5,
    });
    expect(reasons).toHaveLength(4);
  });

  it('serves metadata, OpenAPI JSON/HTML docs, and 404 for unknown stations', async () => {
    const meta = await request(app).get('/api/v1/meta');
    expect(meta.status).toBe(200);
    expect(meta.body.thresholds.statusBands.safe.min).toBe(STATUS_BANDS.safeMin);

    const spec = await request(app).get('/api/v1/openapi.json');
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe('3.1.0');

    const docs = await request(app).get('/api/v1/docs');
    expect(docs.status).toBe(200);
    expect(docs.text).toContain('Jal-Rakshya API');

    const missing = await request(app).get('/api/v1/water/DoesNotExistVillage123');
    expect(missing.status).toBe(404);
  });
});
