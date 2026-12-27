import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const env = require('../config/env');
const repo = require('../repositories/waterRepository');
const { createApp } = require('../app');
const { validateCsvRow } = require('../validators/waterSchema');
const { calculateWaterScore, predictFuture } = require('../services/waterScoreService');
const { getStatus, STATUS_BANDS } = require('../config/thresholds');
const { haversineKm } = require('../services/waterService');

describe('Jal-Rakshya Backend API & Data Integrity', () => {
  let app;

  beforeEach(async () => {
    env.ADMIN_UPLOAD_TOKEN = '';
    await repo.loadInitialData();
    app = createApp();
  });

  it('loads ONLY real CSV rows with zero synthetic multi-year inflation', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('OK');
    expect(health.body.loadedRecords).toBe(314);
    expect(health.body.dataMode).toBe('readonly-csv');
    expect(health.headers['x-request-id']).toBeTruthy();
    expect(health.headers['x-content-type-options']).toBe('nosniff');

    const locs = await request(app).get('/api/locations?limit=500');
    expect(locs.body.pagination.total).toBe(314);

    // Every station in the bundled snapshot has exactly 1 real row
    const sampleLoc = locs.body.data[0].name;
    const rows = await request(app).get(`/api/water/${encodeURIComponent(sampleLoc)}`);
    expect(rows.status).toBe(200);
    expect(rows.body.count).toBe(1);
    expect(rows.body.hasMultiYearHistory).toBe(false);
    expect(rows.body.data[0].isDemoSnapshot).toBe(true);
    expect(rows.body.data[0].source).toContain('new_nsk_gwater.csv');
  });

  it('guarantees district stats and district alerts report identical status counts', async () => {
    const [statsRes, alertsRes, priorityRes] = await Promise.all([
      request(app).get('/api/water/stats/district'),
      request(app).get('/api/water/district-alerts'),
      request(app).get('/api/water/priority?limit=1'),
    ]);

    expect(statsRes.status).toBe(200);
    expect(alertsRes.status).toBe(200);
    expect(priorityRes.status).toBe(200);

    const s = statsRes.body.stats;
    const a = alertsRes.body.summary;
    const p = priorityRes.body.summary;

    expect(s.safeCount).toBe(a.safeCount);
    expect(s.warningCount).toBe(a.warningCount);
    expect(s.criticalCount).toBe(a.criticalCount);
    expect(s.totalLocations).toBe(a.totalLocations);

    expect(p.safeCount).toBe(s.safeCount);
    expect(p.warningCount).toBe(s.warningCount);
    expect(p.criticalCount).toBe(s.criticalCount);
    expect(s.safeCount + s.warningCount + s.criticalCount).toBe(s.totalLocations);
  });

  it('hides forecasts and yearly changes when a station lacks enough real history', async () => {
    const locs = await request(app).get('/api/locations?limit=1');
    const name = encodeURIComponent(locs.body.data[0].name);

    const pred = await request(app).get(`/api/water/${name}/predictions`);
    expect(pred.status).toBe(200);
    expect(pred.body.available).toBe(false);
    expect(pred.body.predictions).toEqual([]);
    expect(pred.body.reason).toMatch(/Not enough real historical data/i);

    const changes = await request(app).get(`/api/water/${name}/yearly-changes`);
    expect(changes.status).toBe(200);
    expect(changes.body.available).toBe(false);
    expect(changes.body.changes).toEqual([]);

    const summary = await request(app).get(`/api/water/${name}/summary`);
    expect(summary.status).toBe(200);
    expect(summary.body.summary.trendAvailable).toBe(false);
    expect(summary.body.summary.trend).toBeNull();
    expect(summary.body.summary.recommendedActions).toHaveLength(3);
  });

  it('computes forecast only when >= 3 real points are provided to the service', () => {
    const result = predictFuture([
      { year: 2020, groundwaterLevel: 10, rainfall: 900, depletionRate: 3 },
      { year: 2021, groundwaterLevel: 11, rainfall: 850, depletionRate: 3.5 },
      { year: 2022, groundwaterLevel: 12, rainfall: 800, depletionRate: 4 },
    ], 2);
    expect(result.available).toBe(true);
    expect(result.predictions).toHaveLength(2);
    expect(result.predictions[0].year).toBe(2023);
    expect(result.predictions[0].isEstimate).toBe(true);
  });

  it('serves verified official links and removes fabricated gov-updates endpoints', async () => {
    const res = await request(app).get('/api/resources/official');
    expect(res.status).toBe(200);
    expect(res.body.links.length).toBeGreaterThanOrEqual(4);
    for (const link of res.body.links) {
      expect(link.url.startsWith('https://')).toBe(true);
    }

    const fake1 = await request(app).get('/api/water/district-gov-updates');
    expect(fake1.status).toBe(404);
    expect(fake1.body.error.code).toBe('LOCATION_NOT_FOUND');

    const fake2 = await request(app).get('/api/water/Abhona/gov-updates');
    expect(fake2.status).toBe(404);
  });

  it('finds nearby stations sorted by Haversine distance and supports compare mode', async () => {
    const near = await request(app).get('/api/locations/nearby?lat=19.9975&lng=73.7898&limit=4');
    expect(near.status).toBe(200);
    expect(near.body.data).toHaveLength(4);
    for (let i = 1; i < near.body.data.length; i++) {
      expect(near.body.data[i].distanceKm).toBeGreaterThanOrEqual(near.body.data[i - 1].distanceKm);
    }
    expect(haversineKm(19.9975, 73.7898, 19.9975, 73.7898)).toBe(0);

    const bad = await request(app).get('/api/locations/nearby?lat=999&lng=73.78');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_COORDINATES');

    const cmp = await request(app).get('/api/water/compare?location=Abhona&nearbyLimit=3');
    expect(cmp.status).toBe(200);
    expect(cmp.body.mode).toBe('district-and-nearby');
    expect(cmp.body.comparison.districtAverage.totalLocations).toBe(314);
    expect(cmp.body.comparison.nearby).toHaveLength(3);
  });

  it('filters and sorts priority list with clear reasons', async () => {
    const res = await request(app).get('/api/water/priority?status=Critical&sort=score_asc&limit=20');
    expect(res.status).toBe(200);
    for (const item of res.body.items) {
      expect(item.status).toBe('Critical');
      expect(item.waterScore).toBeLessThan(STATUS_BANDS.warningMin);
      expect(Array.isArray(item.reasons)).toBe(true);
    }
    for (let i = 1; i < res.body.items.length; i++) {
      expect(res.body.items[i].waterScore).toBeGreaterThanOrEqual(res.body.items[i - 1].waterScore);
    }
  });

  it('protects CSV upload and rejects invalid rows like water level -999', async () => {
    // 1. Disabled when ADMIN_UPLOAD_TOKEN unset
    const disabled = await request(app).post('/api/upload/csv');
    expect(disabled.status).toBe(503);
    expect(disabled.body.error.code).toBe('UPLOAD_DISABLED');

    // 2. Unauthorized on missing/wrong token
    env.ADMIN_UPLOAD_TOKEN = 'test-secret-token-value';
    const unauth = await request(app)
      .post('/api/upload/csv')
      .set('x-admin-token', 'wrong-token');
    expect(unauth.status).toBe(401);

    // 3. Reject water level -999 without mutating store
    const badCsv = [
      'Location,Year,Consumption (Ml),Per Capita Water Usage (l/d),Agricultural Water Usage (Ml),Industrial Water Usage (Ml),Household Water Usage (Ml),Rainfall (mm),Groundwater Depletion Rate (%),Water Scarcity Level,pH,Groundwater Level (m),Latitude,Longitude',
      'BadStation,2022,500,120,200,100,200,800,3.5,Moderate,7.1,-999,20.0,73.8',
    ].join('\n');

    const badUpload = await request(app)
      .post('/api/upload/csv')
      .set('x-admin-token', 'test-secret-token-value')
      .attach('csvFile', Buffer.from(badCsv), 'bad.csv');

    expect(badUpload.status).toBe(400);
    expect(badUpload.body.report.rejectedCount).toBe(1);
    expect(badUpload.body.report.committed).toBe(false);
    expect(badUpload.body.report.errors[0].errors.join(' ')).toMatch(/Groundwater Level/i);
    expect(repo.findLocation('BadStation')).toBeNull();

    // 4. Accepts valid CSV row
    const goodCsv = [
      'Location,Year,Consumption (Ml),Per Capita Water Usage (l/d),Agricultural Water Usage (Ml),Industrial Water Usage (Ml),Household Water Usage (Ml),Rainfall (mm),Groundwater Depletion Rate (%),Water Scarcity Level,pH,Groundwater Level (m),Latitude,Longitude',
      'TestStation,2023,400,110,180,80,140,950,2.5,Low,7.2,8.5,20.01,73.79',
    ].join('\n');

    const goodUpload = await request(app)
      .post('/api/upload/csv')
      .set('x-admin-token', 'test-secret-token-value')
      .attach('csvFile', Buffer.from(goodCsv), 'good.csv');

    expect(goodUpload.status).toBe(200);
    expect(goodUpload.body.report.acceptedCount).toBe(1);
    expect(repo.findLocation('TestStation')).not.toBeNull();
  });

  it('validates row bounds strictly in Zod schema', () => {
    const check = validateCsvRow({
      Location: 'X',
      Year: '2022',
      'Consumption (Ml)': '100',
      'Per Capita Water Usage (l/d)': '100',
      'Agricultural Water Usage (Ml)': '50',
      'Industrial Water Usage (Ml)': '20',
      'Household Water Usage (Ml)': '30',
      'Rainfall (mm)': '800',
      'Groundwater Depletion Rate (%)': '150',
      'Water Scarcity Level': 'InvalidBand',
      pH: '16',
      'Groundwater Level (m)': '-999',
    });
    expect(check.ok).toBe(false);
    expect(check.errors.length).toBeGreaterThanOrEqual(4);
  });

  it('scores stations consistently with status thresholds and serves OpenAPI docs', async () => {
    const highScore = calculateWaterScore({ groundwaterLevel: 4, rainfall: 1500, depletionRate: 0, ph: 7 });
    const lowScore = calculateWaterScore({ groundwaterLevel: 20, rainfall: 500, depletionRate: 10, ph: 8.5 });
    expect(highScore).toBe(100);
    expect(getStatus(highScore)).toBe('Safe');
    expect(lowScore).toBe(0);
    expect(getStatus(lowScore)).toBe('Critical');

    const [meta, spec, docs] = await Promise.all([
      request(app).get('/api/meta'),
      request(app).get('/api/openapi.json'),
      request(app).get('/api/docs'),
    ]);
    expect(meta.status).toBe(200);
    expect(meta.body.thresholds.statusBands.safe.min).toBe(STATUS_BANDS.safeMin);
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe('3.1.0');
    expect(docs.status).toBe(200);
    expect(docs.headers['content-type']).toContain('text/html');

    // Cross-origin disallowed Origin is rejected; same-origin is allowed
    const denied = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe('CORS_ORIGIN_DENIED');

    const allowed = await request(app).get('/api/health').set('Host', 'app.example.com').set('Origin', 'https://app.example.com');
    expect(allowed.status).toBe(200);
  });
});
