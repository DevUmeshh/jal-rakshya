const {
  SCORE_WEIGHTS,
  NORMALIZATION_BOUNDS,
  HISTORY_REQUIREMENTS,
  getStatus,
  getStatusColor,
} = require('../config/thresholds');

function normalize(value, min, max, invert = false) {
  const clamped = Math.max(min, Math.min(max, value));
  const scaled = ((clamped - min) / (max - min)) * 100;
  return invert ? 100 - scaled : scaled;
}

function calculateWaterScore(data) {
  const wlBounds = NORMALIZATION_BOUNDS.groundwaterLevel;
  const rfBounds = NORMALIZATION_BOUNDS.rainfall;
  const dpBounds = NORMALIZATION_BOUNDS.depletionRate;
  const phBounds = NORMALIZATION_BOUNDS.ph;

  const waterLevelScore = normalize(data.groundwaterLevel, wlBounds.min, wlBounds.max, true);
  const rainfallScore = normalize(data.rainfall, rfBounds.min, rfBounds.max, false);
  const depletionScore = normalize(data.depletionRate, dpBounds.min, dpBounds.max, true);
  const phDeviation = Math.abs(data.ph - phBounds.ideal);
  const phScore = normalize(phDeviation, 0, phBounds.maxDeviation, true);

  const score =
    waterLevelScore * SCORE_WEIGHTS.groundwaterLevel +
    rainfallScore * SCORE_WEIGHTS.rainfall +
    depletionScore * SCORE_WEIGHTS.depletionRate +
    phScore * SCORE_WEIGHTS.ph;

  return Math.round(Math.max(0, Math.min(100, score)));
}

function calculateWQI(ph) {
  const deviation = Math.abs(ph - NORMALIZATION_BOUNDS.ph.ideal);
  if (deviation <= 0.5) return { index: 'Excellent', value: 95 };
  if (deviation <= 1.0) return { index: 'Good', value: 75 };
  if (deviation <= 1.5) return { index: 'Fair', value: 55 };
  return { index: 'Poor', value: 30 };
}

function calculateDepletionIndex(depletionRate) {
  if (depletionRate <= 2) return { index: 'Sustainable', value: 90 };
  if (depletionRate <= 4) return { index: 'Moderate', value: 65 };
  if (depletionRate <= 6) return { index: 'Concerning', value: 40 };
  return { index: 'Critical', value: 15 };
}

function calculateSustainabilityScore(data) {
  const rechargeCapacity = normalize(
    data.rainfall,
    NORMALIZATION_BOUNDS.rainfall.min,
    NORMALIZATION_BOUNDS.rainfall.max,
    false
  ) * 0.4;
  const extractionImpact = normalize(
    data.depletionRate,
    NORMALIZATION_BOUNDS.depletionRate.min,
    NORMALIZATION_BOUNDS.depletionRate.max,
    true
  ) * 0.35;
  const qualityFactor = normalize(
    Math.abs(data.ph - NORMALIZATION_BOUNDS.ph.ideal),
    0,
    NORMALIZATION_BOUNDS.ph.maxDeviation,
    true
  ) * 0.25;
  return Math.round(rechargeCapacity + extractionImpact + qualityFactor);
}

function linearRegression(points) {
  const n = points.length;
  if (n < 2) return { slope: 0, intercept: 0 };
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  for (const { x, y } of points) {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  }
  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return { slope: 0, intercept: sumY / n };
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

function calcResidualStdError(points, reg) {
  if (points.length < 3) return 0;
  const sse = points.reduce((acc, p) => acc + (p.y - (reg.slope * p.x + reg.intercept)) ** 2, 0);
  return Math.sqrt(sse / (points.length - 2));
}

function predictFuture(historicalData, yearsAhead = 3) {
  if (!Array.isArray(historicalData) || historicalData.length < HISTORY_REQUIREMENTS.minYearsForForecast) {
    return {
      available: false,
      requiredYears: HISTORY_REQUIREMENTS.minYearsForForecast,
      basedOn: Array.isArray(historicalData) ? historicalData.length : 0,
      reason: `Not enough real historical data to forecast. Need at least ${HISTORY_REQUIREMENTS.minYearsForForecast} recorded years; found ${Array.isArray(historicalData) ? historicalData.length : 0}.`,
      predictions: [],
    };
  }

  const clampedYears = Math.max(1, Math.min(5, Number(yearsAhead) || 3));
  const wlPoints = historicalData.map((d) => ({ x: d.year, y: d.groundwaterLevel }));
  const rfPoints = historicalData.map((d) => ({ x: d.year, y: d.rainfall }));
  const dpPoints = historicalData.map((d) => ({ x: d.year, y: d.depletionRate }));

  const wlReg = linearRegression(wlPoints);
  const rfReg = linearRegression(rfPoints);
  const dpReg = linearRegression(dpPoints);

  const wlErr = calcResidualStdError(wlPoints, wlReg);
  const rfErr = calcResidualStdError(rfPoints, rfReg);
  const dpErr = calcResidualStdError(dpPoints, dpReg);

  const lastYear = Math.max(...historicalData.map((d) => d.year));
  const predictions = [];

  for (let i = 1; i <= clampedYears; i++) {
    const year = lastYear + i;
    const mult = 1.96 * Math.sqrt(1 + 1 / historicalData.length + (i * i) / (historicalData.length * 3));
    const wlPred = +(wlReg.slope * year + wlReg.intercept).toFixed(2);
    const rfPred = +(rfReg.slope * year + rfReg.intercept).toFixed(1);
    const dpPred = +(dpReg.slope * year + dpReg.intercept).toFixed(2);

    predictions.push({
      year,
      isEstimate: true,
      groundwaterLevel: Math.max(0, wlPred),
      groundwaterLevelCI: {
        lower: Math.max(0, +(wlPred - wlErr * mult).toFixed(2)),
        upper: Math.max(0, +(wlPred + wlErr * mult).toFixed(2)),
      },
      rainfall: Math.max(0, rfPred),
      rainfallCI: {
        lower: Math.max(0, +(rfPred - rfErr * mult).toFixed(1)),
        upper: Math.max(0, +(rfPred + rfErr * mult).toFixed(1)),
      },
      depletionRate: Math.max(0, dpPred),
      depletionRateCI: {
        lower: Math.max(0, +(dpPred - dpErr * mult).toFixed(2)),
        upper: Math.max(0, +(dpPred + dpErr * mult).toFixed(2)),
      },
      confidenceLevel: i <= 1 ? 'high' : i <= 2 ? 'medium' : 'low',
    });
  }

  return {
    available: true,
    requiredYears: HISTORY_REQUIREMENTS.minYearsForForecast,
    basedOn: historicalData.length,
    method: 'Simple linear regression (illustrative estimate)',
    reason: null,
    predictions,
  };
}

function enrichRecord(record) {
  const waterScore = calculateWaterScore(record);
  const status = getStatus(waterScore);
  return {
    ...record,
    waterScore,
    status,
    statusColor: getStatusColor(status),
    wqi: calculateWQI(record.ph),
    depletionIndex: calculateDepletionIndex(record.depletionRate),
    sustainabilityScore: calculateSustainabilityScore(record),
  };
}

module.exports = {
  normalize,
  calculateWaterScore,
  getStatus,
  getStatusColor,
  calculateWQI,
  calculateDepletionIndex,
  calculateSustainabilityScore,
  linearRegression,
  predictFuture,
  enrichRecord,
};
