import { describe, it, expect } from 'vitest';
import {
  calculateDepletionIndex,
  calculateSustainabilityScore,
  calculateWQI,
  enrichRecord,
  linearRegression,
  predictFuture,
} from '../services/waterScoreService';
import type { RawWaterRecord } from '../types/water';

function makeRecord(overrides: Partial<RawWaterRecord> = {}): RawWaterRecord {
  return {
    location: 'Dindori',
    year: 2021,
    consumption: 280,
    perCapitaUsage: 115,
    agriculturalUsage: 170,
    industrialUsage: 40,
    householdUsage: 70,
    rainfall: 1000,
    depletionRate: 2.0,
    scarcityLevel: 'Low',
    ph: 7.0,
    groundwaterLevel: 8.0,
    latitude: 20.2,
    longitude: 73.84,
    source: 'test.csv',
    isDemoSnapshot: true,
    lastUpdated: new Date().toISOString(),
    ...overrides,
  };
}

describe('waterScoreService', () => {
  it('scores WQI and depletion index bands accurately', () => {
    expect(calculateWQI(7.2)).toEqual({ index: 'Excellent', value: 95 });
    expect(calculateWQI(7.8)).toEqual({ index: 'Good', value: 75 });
    expect(calculateWQI(8.4)).toEqual({ index: 'Fair', value: 55 });
    expect(calculateWQI(9.0)).toEqual({ index: 'Poor', value: 30 });

    expect(calculateDepletionIndex(1.5)).toEqual({ index: 'Sustainable', value: 90 });
    expect(calculateDepletionIndex(3.5)).toEqual({ index: 'Moderate', value: 65 });
    expect(calculateDepletionIndex(5.5)).toEqual({ index: 'Concerning', value: 40 });
    expect(calculateDepletionIndex(8.0)).toEqual({ index: 'Critical', value: 15 });
  });

  it('computes sustainability score and enriches records consistently', () => {
    const score = calculateSustainabilityScore(
      makeRecord({ rainfall: 1500, depletionRate: 0, ph: 7.0 })
    );
    expect(score).toBe(100);

    const enriched = enrichRecord(makeRecord());
    expect(enriched.status).toBe('Safe');
    expect(enriched.wqi.index).toBe('Excellent');
    expect(enriched.depletionIndex.index).toBe('Sustainable');
    expect(enriched.sustainabilityScore).toBeGreaterThan(0);
  });

  it('handles linearRegression normal, single-point, and vertical inputs safely', () => {
    expect(linearRegression([{ x: 2020, y: 10 }])).toEqual({ slope: 0, intercept: 0 });
    expect(
      linearRegression([
        { x: 2020, y: 10 },
        { x: 2020, y: 20 },
      ])
    ).toEqual({ slope: 0, intercept: 15 });

    const fit = linearRegression([
      { x: 1, y: 2 },
      { x: 2, y: 4 },
      { x: 3, y: 6 },
    ]);
    expect(fit.slope).toBeCloseTo(2, 5);
    expect(fit.intercept).toBeCloseTo(0, 5);
  });

  it('gates forecasts when history is shorter than 3 years and marks estimates when sufficient', () => {
    const shortHistory = predictFuture([
      { year: 2020, groundwaterLevel: 8, rainfall: 900, depletionRate: 2 },
      { year: 2021, groundwaterLevel: 9, rainfall: 850, depletionRate: 2.5 },
    ]);
    expect(shortHistory.available).toBe(false);
    expect(shortHistory.predictions).toEqual([]);
    expect(shortHistory.reason).toContain('3');

    const sufficient = predictFuture(
      [
        { year: 2019, groundwaterLevel: 8, rainfall: 950, depletionRate: 2.0 },
        { year: 2020, groundwaterLevel: 9, rainfall: 900, depletionRate: 2.5 },
        { year: 2021, groundwaterLevel: 10, rainfall: 850, depletionRate: 3.0 },
      ],
      2
    );
    expect(sufficient.available).toBe(true);
    expect(sufficient.predictions).toHaveLength(2);
    expect(sufficient.predictions[0].isEstimate).toBe(true);
    expect(sufficient.predictions[0].year).toBe(2022);
    expect(sufficient.predictions[0].confidenceLevel).toBe('high');
    expect(sufficient.predictions[1].confidenceLevel).toBe('medium');
  });
});
