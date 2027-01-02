import { describe, it, expect } from 'vitest';
import {
  ALERT_THRESHOLDS,
  STATUS_BANDS,
  STATUS_COLORS,
  calculateWaterScore,
  getPriorityReasons,
  getPublicThresholds,
  getStatus,
  getStatusColor,
  haversineKm,
  normalizeMetric,
} from '../../../shared/thresholds';

describe('shared/thresholds', () => {
  it('clamps and optionally inverts normalized metrics to 0–100', () => {
    expect(normalizeMetric(0, 4, 20, false)).toBe(0);
    expect(normalizeMetric(50, 4, 20, false)).toBe(100);
    expect(normalizeMetric(12, 4, 20, false)).toBe(50);
    expect(normalizeMetric(4, 4, 20, true)).toBe(100);
    expect(normalizeMetric(20, 4, 20, true)).toBe(0);
  });

  it('classifies exact status band boundaries consistently', () => {
    expect(getStatus(100)).toBe('Safe');
    expect(getStatus(STATUS_BANDS.safeMin)).toBe('Safe');
    expect(getStatus(STATUS_BANDS.safeMin - 1)).toBe('Warning');
    expect(getStatus(STATUS_BANDS.warningMin)).toBe('Warning');
    expect(getStatus(STATUS_BANDS.warningMin - 1)).toBe('Critical');
    expect(getStatus(0)).toBe('Critical');

    expect(getStatusColor(75)).toBe(STATUS_COLORS.Safe);
    expect(getStatusColor(50)).toBe(STATUS_COLORS.Warning);
    expect(getStatusColor(10)).toBe(STATUS_COLORS.Critical);
  });

  it('computes score extremes and flags triggered priority thresholds', () => {
    const ideal = calculateWaterScore({
      groundwaterLevel: 4,
      rainfall: 1500,
      depletionRate: 0,
      ph: 7.0,
    });
    const worst = calculateWaterScore({
      groundwaterLevel: 20,
      rainfall: 500,
      depletionRate: 10,
      ph: 9.0,
    });
    expect(ideal).toBe(100);
    expect(worst).toBe(0);

    const reasons = getPriorityReasons({
      groundwaterLevel: ALERT_THRESHOLDS.criticalWaterLevel,
      rainfall: ALERT_THRESHOLDS.criticalRainfall,
      depletionRate: ALERT_THRESHOLDS.criticalDepletion,
      ph: ALERT_THRESHOLDS.highPH + 0.2,
    });
    expect(reasons).toHaveLength(4);
    expect(getPriorityReasons({ groundwaterLevel: 8, rainfall: 900, depletionRate: 1, ph: 7.2 })).toEqual([]);
  });

  it('calculates haversine distance and exposes public threshold bands without overlap', () => {
    expect(haversineKm(19.9975, 73.7898, 19.9975, 73.7898)).toBe(0);
    const dist = haversineKm(19.9975, 73.7898, 20.49, 73.92);
    expect(dist).toBeGreaterThan(50);
    expect(dist).toBeLessThan(65);

    const pub = getPublicThresholds();
    expect(pub.statusBands.critical.max + 1).toBe(pub.statusBands.warning.min);
    expect(pub.statusBands.warning.max + 1).toBe(pub.statusBands.safe.min);
  });
});
