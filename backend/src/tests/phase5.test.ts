import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { ALERT_THRESHOLDS } from '../../../shared/thresholds';
import * as repo from '../repositories/waterRepository';
import { createApp, type JalRakshyaApp } from '../app';

describe('Phase 5 real-data features API', () => {
  let app: JalRakshyaApp;

  beforeEach(async () => {
    await repo.loadInitialData();
    app = createApp();
  });

  it('reports real district sectorTotals and thresholdBreakdown matching overview rows', async () => {
    const [statsRes, overviewRes] = await Promise.all([
      request(app).get('/api/v1/water/stats/district'),
      request(app).get('/api/v1/water/overview/all'),
    ]);
    expect(statsRes.status).toBe(200);
    expect(overviewRes.status).toBe(200);

    const rows = overviewRes.body.data as Array<{
      groundwaterLevel: number;
      depletionRate: number;
      rainfall: number;
      ph: number;
      agriculturalUsage: number;
      industrialUsage: number;
      householdUsage: number;
    }>;

    const { sectorTotals, thresholdBreakdown } = statsRes.body.stats;
    expect(sectorTotals.agriculturalUsage).toBe(
      Math.round(rows.reduce((s, d) => s + d.agriculturalUsage, 0))
    );
    expect(sectorTotals.industrialUsage).toBe(
      Math.round(rows.reduce((s, d) => s + d.industrialUsage, 0))
    );
    expect(sectorTotals.householdUsage).toBe(
      Math.round(rows.reduce((s, d) => s + d.householdUsage, 0))
    );

    expect(thresholdBreakdown.deepWaterCount).toBe(
      rows.filter((d) => d.groundwaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel).length
    );
    expect(thresholdBreakdown.highDepletionCount).toBe(
      rows.filter((d) => d.depletionRate >= ALERT_THRESHOLDS.criticalDepletion).length
    );
    expect(thresholdBreakdown.lowRainfallCount).toBe(
      rows.filter((d) => d.rainfall <= ALERT_THRESHOLDS.criticalRainfall).length
    );
    expect(thresholdBreakdown.phOutOfRangeCount).toBe(
      rows.filter((d) => d.ph < ALERT_THRESHOLDS.lowPH || d.ph > ALERT_THRESHOLDS.highPH).length
    );
  });

  it('includes real perCapitaUsage in station summary and supports minDepth filtering', async () => {
    const summaryRes = await request(app).get('/api/v1/water/Abhona/summary');
    expect(summaryRes.status).toBe(200);
    expect(typeof summaryRes.body.summary.perCapitaUsage).toBe('number');
    expect(summaryRes.body.summary.perCapitaUsage).toBeGreaterThan(0);

    const deepRes = await request(app).get(
      `/api/v1/water/priority?minDepth=${ALERT_THRESHOLDS.criticalWaterLevel}&limit=500`
    );
    expect(deepRes.status).toBe(200);
    for (const item of deepRes.body.items) {
      expect(item.groundwaterLevel).toBeGreaterThanOrEqual(ALERT_THRESHOLDS.criticalWaterLevel);
    }
  });
});
