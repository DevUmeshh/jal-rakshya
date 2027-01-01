import { describe, it, expect } from 'vitest';
import {
  generateAlerts,
  getRecommendedActions,
  summarizeStatuses,
} from '../services/alertService';
import type { RawWaterRecord, StationOverview } from '../types/water';

function makeRecord(overrides: Partial<RawWaterRecord> = {}): RawWaterRecord {
  return {
    location: 'TestVillage',
    year: 2021,
    consumption: 300,
    perCapitaUsage: 120,
    agriculturalUsage: 180,
    industrialUsage: 40,
    householdUsage: 80,
    rainfall: 820,
    depletionRate: 2.5,
    scarcityLevel: 'Moderate',
    ph: 7.2,
    groundwaterLevel: 9.0,
    latitude: 20.0,
    longitude: 73.8,
    source: 'test.csv',
    isDemoSnapshot: true,
    lastUpdated: new Date().toISOString(),
    ...overrides,
  };
}

describe('alertService rules', () => {
  it('always returns exactly 3 actionable recommendations tailored to thresholds', () => {
    const stressed = makeRecord({ groundwaterLevel: 16.5, depletionRate: 7.5, ph: 8.4 });
    const actions = getRecommendedActions(stressed);
    expect(actions).toHaveLength(3);
    expect(actions.map((a) => a.key)).toEqual([
      'action_recharge_pit',
      'action_drip_irrigation',
      'action_test_water',
    ]);

    const healthy = makeRecord();
    const healthyActions = getRecommendedActions(healthy);
    expect(healthyActions).toHaveLength(3);
    expect(healthyActions.map((a) => a.key)).toEqual([
      'action_protect_recharge',
      'action_rainwater_harvest',
      'action_track_well',
    ]);
  });

  it('triggers critical alerts when depth >= 15 m, depletion >= 7%, or rainfall <= 600 mm', () => {
    const critical = makeRecord({
      groundwaterLevel: 15.2,
      depletionRate: 7.1,
      rainfall: 590,
      ph: 6.2,
    });
    const alerts = generateAlerts(critical);
    const categories = alerts.map((a) => a.category);
    expect(categories).toContain('Water Level');
    expect(categories).toContain('Depletion');
    expect(categories).toContain('Rainfall');
    expect(categories).toContain('Water Quality');
  });

  it('summarizes station status counts accurately', () => {
    const mk = (status: StationOverview['status']): StationOverview => ({
      ...makeRecord(),
      waterScore: status === 'Safe' ? 80 : status === 'Warning' ? 55 : 25,
      status,
      statusColor: '#000',
      coordinates: { latitude: 20, longitude: 73.8 },
    });
    const summary = summarizeStatuses([mk('Safe'), mk('Warning'), mk('Warning'), mk('Critical')]);
    expect(summary).toEqual({
      totalLocations: 4,
      safeCount: 1,
      warningCount: 2,
      criticalCount: 1,
    });
  });
});
