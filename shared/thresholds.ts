/**
 * Single source of truth for Jal-Rakshya scoring, status classification,
 * alert thresholds, history gates, and row validation bounds.
 *
 * Shared by both backend/ and frontend/ so every API response, table,
 * filter, map marker, and documentation page agrees on exact numbers.
 */

export type WaterStatus = 'Safe' | 'Warning' | 'Critical';

export type ScarcityLevel = 'Low' | 'Moderate' | 'High' | 'Severe' | 'Extreme';

export const SCORE_WEIGHTS = {
  groundwaterLevel: 0.35,
  rainfall: 0.25,
  depletionRate: 0.3,
  ph: 0.1,
} as const;

export const NORMALIZATION_BOUNDS = {
  groundwaterLevel: { min: 4, max: 20, unit: 'm' },
  rainfall: { min: 500, max: 1500, unit: 'mm' },
  depletionRate: { min: 0, max: 10, unit: '%' },
  ph: { ideal: 7.0, maxDeviation: 1.5, unit: 'pH' },
} as const;

export const STATUS_BANDS = {
  safeMin: 70, // 70–100 => Safe
  warningMin: 40, // 40–69  => Warning
  // 0–39 => Critical
} as const;

/**
 * Calm, high-contrast semantic colors used ONLY for status indicators
 * (always paired with a visible text label).
 */
export const STATUS_COLORS: Record<WaterStatus, string> = {
  Safe: '#1F6E43',
  Warning: '#8A5A00',
  Critical: '#9E2A2B',
};

export const ALERT_THRESHOLDS = {
  criticalWaterLevel: 15, // meters below ground
  warningWaterLevel: 12, // meters below ground
  criticalDepletion: 7, // percent
  highDepletion: 5, // percent
  criticalRainfall: 600, // mm/year
  lowRainfall: 700, // mm/year
  highPH: 8.0,
  lowPH: 6.5,
  highConsumption: 500, // Ml
} as const;

export const HISTORY_REQUIREMENTS = {
  minYearsForChange: 2,
  minYearsForTrend: 3,
  minYearsForForecast: 3,
} as const;

export const VALIDATION_BOUNDS = {
  year: { min: 1950, max: 2100 },
  consumption: { min: 0, max: 100000 },
  perCapitaUsage: { min: 0, max: 2000 },
  agriculturalUsage: { min: 0, max: 100000 },
  industrialUsage: { min: 0, max: 100000 },
  householdUsage: { min: 0, max: 100000 },
  rainfall: { min: 0, max: 15000 },
  depletionRate: { min: 0, max: 100 },
  ph: { min: 0, max: 14 },
  groundwaterLevel: { min: 0, max: 300 },
  latitude: { min: -90, max: 90 },
  longitude: { min: -180, max: 180 },
} as const;

export const VALID_SCARCITY_LEVELS: readonly ScarcityLevel[] = [
  'Low',
  'Moderate',
  'High',
  'Severe',
  'Extreme',
] as const;

export const DEFAULT_COORDS = {
  latitude: 19.9975,
  longitude: 73.7898,
} as const;

export interface ScoreInput {
  groundwaterLevel: number;
  rainfall: number;
  depletionRate: number;
  ph: number;
}

export function normalizeMetric(value: number, min: number, max: number, invert = false): number {
  const clamped = Math.max(min, Math.min(max, value));
  const scaled = ((clamped - min) / (max - min)) * 100;
  return invert ? 100 - scaled : scaled;
}

export function calculateWaterScore(data: ScoreInput): number {
  const waterLevelScore = normalizeMetric(
    data.groundwaterLevel,
    NORMALIZATION_BOUNDS.groundwaterLevel.min,
    NORMALIZATION_BOUNDS.groundwaterLevel.max,
    true
  );
  const rainfallScore = normalizeMetric(
    data.rainfall,
    NORMALIZATION_BOUNDS.rainfall.min,
    NORMALIZATION_BOUNDS.rainfall.max,
    false
  );
  const depletionScore = normalizeMetric(
    data.depletionRate,
    NORMALIZATION_BOUNDS.depletionRate.min,
    NORMALIZATION_BOUNDS.depletionRate.max,
    true
  );
  const phDeviation = Math.abs(data.ph - NORMALIZATION_BOUNDS.ph.ideal);
  const phScore = normalizeMetric(phDeviation, 0, NORMALIZATION_BOUNDS.ph.maxDeviation, true);

  const weighted =
    waterLevelScore * SCORE_WEIGHTS.groundwaterLevel +
    rainfallScore * SCORE_WEIGHTS.rainfall +
    depletionScore * SCORE_WEIGHTS.depletionRate +
    phScore * SCORE_WEIGHTS.ph;

  return Math.round(Math.max(0, Math.min(100, weighted)));
}

export function getStatus(score: number): WaterStatus {
  if (score >= STATUS_BANDS.safeMin) return 'Safe';
  if (score >= STATUS_BANDS.warningMin) return 'Warning';
  return 'Critical';
}

export function getStatusColor(statusOrScore: WaterStatus | number): string {
  const status = typeof statusOrScore === 'number' ? getStatus(statusOrScore) : statusOrScore;
  return STATUS_COLORS[status];
}

export function getPriorityReasons(data: ScoreInput): string[] {
  const reasons: string[] = [];
  if (data.groundwaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel) {
    reasons.push(
      `Critical depth (${data.groundwaterLevel} m, threshold ${ALERT_THRESHOLDS.criticalWaterLevel} m)`
    );
  } else if (data.groundwaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    reasons.push(
      `Deep water table (${data.groundwaterLevel} m, threshold ${ALERT_THRESHOLDS.warningWaterLevel} m)`
    );
  }
  if (data.depletionRate >= ALERT_THRESHOLDS.criticalDepletion) {
    reasons.push(
      `Severe depletion (${data.depletionRate}%, threshold ${ALERT_THRESHOLDS.criticalDepletion}%)`
    );
  } else if (data.depletionRate >= ALERT_THRESHOLDS.highDepletion) {
    reasons.push(
      `High depletion (${data.depletionRate}%, threshold ${ALERT_THRESHOLDS.highDepletion}%)`
    );
  }
  if (data.rainfall <= ALERT_THRESHOLDS.criticalRainfall) {
    reasons.push(
      `Very low rainfall (${data.rainfall} mm, threshold ${ALERT_THRESHOLDS.criticalRainfall} mm)`
    );
  } else if (data.rainfall <= ALERT_THRESHOLDS.lowRainfall) {
    reasons.push(
      `Low rainfall (${data.rainfall} mm, threshold ${ALERT_THRESHOLDS.lowRainfall} mm)`
    );
  }
  if (data.ph < ALERT_THRESHOLDS.lowPH || data.ph > ALERT_THRESHOLDS.highPH) {
    reasons.push(
      `pH outside ${ALERT_THRESHOLDS.lowPH}–${ALERT_THRESHOLDS.highPH} (recorded ${data.ph})`
    );
  }
  return reasons;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return +(earthRadiusKm * c).toFixed(2);
}

export interface PublicThresholds {
  scoreWeights: typeof SCORE_WEIGHTS;
  normalizationBounds: typeof NORMALIZATION_BOUNDS;
  statusBands: {
    safe: { min: number; max: number; color: string };
    warning: { min: number; max: number; color: string };
    critical: { min: number; max: number; color: string };
  };
  alertThresholds: typeof ALERT_THRESHOLDS;
  historyRequirements: typeof HISTORY_REQUIREMENTS;
  validationBounds: typeof VALIDATION_BOUNDS;
}

export function getPublicThresholds(): PublicThresholds {
  return {
    scoreWeights: SCORE_WEIGHTS,
    normalizationBounds: NORMALIZATION_BOUNDS,
    statusBands: {
      safe: { min: STATUS_BANDS.safeMin, max: 100, color: STATUS_COLORS.Safe },
      warning: {
        min: STATUS_BANDS.warningMin,
        max: STATUS_BANDS.safeMin - 1,
        color: STATUS_COLORS.Warning,
      },
      critical: { min: 0, max: STATUS_BANDS.warningMin - 1, color: STATUS_COLORS.Critical },
    },
    alertThresholds: ALERT_THRESHOLDS,
    historyRequirements: HISTORY_REQUIREMENTS,
    validationBounds: VALIDATION_BOUNDS,
  };
}
