/**
 * SINGLE SOURCE OF TRUTH for Jal-Rakshya scoring, status classification,
 * alert thresholds, and row validation bounds.
 *
 * Every backend service (district stats, district alerts, rankings,
 * priority list, compare, station summaries) derives status from these
 * exact constants so counts are guaranteed to agree across every screen.
 */

const SCORE_WEIGHTS = {
  groundwaterLevel: 0.35,
  rainfall: 0.25,
  depletionRate: 0.30,
  ph: 0.10,
};

const NORMALIZATION_BOUNDS = {
  groundwaterLevel: { min: 4, max: 20, unit: 'm' },
  rainfall: { min: 500, max: 1500, unit: 'mm' },
  depletionRate: { min: 0, max: 10, unit: '%' },
  ph: { ideal: 7.0, maxDeviation: 1.5, unit: 'pH' },
};

const STATUS_BANDS = {
  safeMin: 70,     // 70–100 => Safe
  warningMin: 40,  // 40–69  => Warning
  // 0–39 => Critical
};

const STATUS_COLORS = {
  Safe: '#22c55e',
  Warning: '#eab308',
  Critical: '#ef4444',
};

const ALERT_THRESHOLDS = {
  criticalWaterLevel: 15,   // meters below ground
  warningWaterLevel: 12,    // meters below ground
  criticalDepletion: 7,     // percent
  highDepletion: 5,         // percent
  criticalRainfall: 600,    // mm/year
  lowRainfall: 700,         // mm/year
  highPH: 8.0,
  lowPH: 6.5,
  highConsumption: 500,     // Ml
};

const HISTORY_REQUIREMENTS = {
  minYearsForChange: 2,
  minYearsForTrend: 3,
  minYearsForForecast: 3,
};

const VALIDATION_BOUNDS = {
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
};

const VALID_SCARCITY_LEVELS = ['Low', 'Moderate', 'High', 'Severe', 'Extreme'];

const DEFAULT_COORDS = {
  latitude: 19.9975,
  longitude: 73.7898,
};

function getStatus(score) {
  if (score >= STATUS_BANDS.safeMin) return 'Safe';
  if (score >= STATUS_BANDS.warningMin) return 'Warning';
  return 'Critical';
}

function getStatusColor(statusOrScore) {
  if (typeof statusOrScore === 'number') {
    return STATUS_COLORS[getStatus(statusOrScore)];
  }
  return STATUS_COLORS[statusOrScore] || '#64748b';
}

function getPublicThresholds() {
  return {
    scoreWeights: SCORE_WEIGHTS,
    normalizationBounds: NORMALIZATION_BOUNDS,
    statusBands: {
      safe: { min: STATUS_BANDS.safeMin, max: 100, color: STATUS_COLORS.Safe },
      warning: { min: STATUS_BANDS.warningMin, max: STATUS_BANDS.safeMin - 1, color: STATUS_COLORS.Warning },
      critical: { min: 0, max: STATUS_BANDS.warningMin - 1, color: STATUS_COLORS.Critical },
    },
    alertThresholds: ALERT_THRESHOLDS,
    historyRequirements: HISTORY_REQUIREMENTS,
    validationBounds: VALIDATION_BOUNDS,
  };
}

module.exports = {
  SCORE_WEIGHTS,
  NORMALIZATION_BOUNDS,
  STATUS_BANDS,
  STATUS_COLORS,
  ALERT_THRESHOLDS,
  HISTORY_REQUIREMENTS,
  VALIDATION_BOUNDS,
  VALID_SCARCITY_LEVELS,
  DEFAULT_COORDS,
  getStatus,
  getStatusColor,
  getPublicThresholds,
};
