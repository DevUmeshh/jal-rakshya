const { ALERT_THRESHOLDS, HISTORY_REQUIREMENTS } = require('../config/thresholds');
const { calculateWaterScore } = require('./waterScoreService');

function getPriorityReasons(record) {
  const reasons = [];
  if (record.groundwaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel) {
    reasons.push(`Critical depth (${record.groundwaterLevel}m >= ${ALERT_THRESHOLDS.criticalWaterLevel}m)`);
  } else if (record.groundwaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    reasons.push(`Deep water table (${record.groundwaterLevel}m >= ${ALERT_THRESHOLDS.warningWaterLevel}m)`);
  }
  if (record.depletionRate >= ALERT_THRESHOLDS.criticalDepletion) {
    reasons.push(`Severe depletion (${record.depletionRate}% >= ${ALERT_THRESHOLDS.criticalDepletion}%)`);
  } else if (record.depletionRate >= ALERT_THRESHOLDS.highDepletion) {
    reasons.push(`High depletion (${record.depletionRate}% >= ${ALERT_THRESHOLDS.highDepletion}%)`);
  }
  if (record.rainfall <= ALERT_THRESHOLDS.criticalRainfall) {
    reasons.push(`Very low rainfall (${record.rainfall}mm <= ${ALERT_THRESHOLDS.criticalRainfall}mm)`);
  } else if (record.rainfall <= ALERT_THRESHOLDS.lowRainfall) {
    reasons.push(`Low rainfall (${record.rainfall}mm <= ${ALERT_THRESHOLDS.lowRainfall}mm)`);
  }
  if (record.ph < ALERT_THRESHOLDS.lowPH || record.ph > ALERT_THRESHOLDS.highPH) {
    reasons.push(`pH outside ${ALERT_THRESHOLDS.lowPH}–${ALERT_THRESHOLDS.highPH} (${record.ph})`);
  }
  return reasons;
}

function getRecommendedActions(record) {
  const actions = [];

  if (record.groundwaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    actions.push({
      key: 'action_recharge_pit',
      title: 'Prioritise groundwater recharge',
      detail: `Water depth is ${record.groundwaterLevel}m. Build or clear rooftop recharge pits and check-dams before monsoon.`,
    });
  } else {
    actions.push({
      key: 'action_protect_recharge',
      title: 'Maintain local recharge structures',
      detail: `Water depth is ${record.groundwaterLevel}m. Keep percolation pits and farm ponds silt-free before monsoon.`,
    });
  }

  if (record.depletionRate >= ALERT_THRESHOLDS.highDepletion || record.rainfall <= ALERT_THRESHOLDS.lowRainfall) {
    actions.push({
      key: 'action_drip_irrigation',
      title: 'Shift to drip/sprinkler irrigation',
      detail: `With ${record.depletionRate}% depletion and ${record.rainfall}mm rainfall, reduce flood irrigation and consider low-water crops.`,
    });
  } else {
    actions.push({
      key: 'action_rainwater_harvest',
      title: 'Harvest rooftop rainwater',
      detail: `Use the Rainwater Harvesting Calculator with ${record.rainfall}mm recorded rainfall to size a household storage tank.`,
    });
  }

  if (record.ph < ALERT_THRESHOLDS.lowPH || record.ph > ALERT_THRESHOLDS.highPH) {
    actions.push({
      key: 'action_test_water',
      title: 'Test drinking water quality',
      detail: `Recorded pH is ${record.ph} (outside ${ALERT_THRESHOLDS.lowPH}–${ALERT_THRESHOLDS.highPH}). Get borewell/well water tested at a local lab before drinking.`,
    });
  } else {
    actions.push({
      key: 'action_track_well',
      title: 'Log seasonal well levels locally',
      detail: `This dataset has a single snapshot from ${record.year}. Record pre- and post-monsoon depths locally and cross-check official CGWB/GSDA reports.`,
    });
  }

  return actions.slice(0, 3);
}

function generateAlerts(data, history = []) {
  const alerts = [];
  const timestamp = new Date().toISOString();

  if (data.groundwaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel) {
    alerts.push({
      type: 'critical',
      category: 'Water Level',
      title: 'Critical Water Level',
      message: `Groundwater depth at ${data.groundwaterLevel}m in ${data.location} (${data.year} snapshot).`,
      value: data.groundwaterLevel,
      threshold: ALERT_THRESHOLDS.criticalWaterLevel,
      recommendation: 'Prioritise water conservation and recharge measures.',
      timestamp,
    });
  } else if (data.groundwaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    alerts.push({
      type: 'warning',
      category: 'Water Level',
      title: 'Low Water Table',
      message: `Water table at ${data.groundwaterLevel}m in ${data.location} (${data.year} snapshot).`,
      value: data.groundwaterLevel,
      threshold: ALERT_THRESHOLDS.warningWaterLevel,
      recommendation: 'Increase monitoring frequency and protect recharge zones.',
      timestamp,
    });
  }

  if (data.depletionRate >= ALERT_THRESHOLDS.criticalDepletion) {
    alerts.push({
      type: 'critical',
      category: 'Depletion',
      title: 'High Extraction Stress',
      message: `Recorded depletion rate is ${data.depletionRate}% in ${data.location} (${data.year} snapshot).`,
      value: data.depletionRate,
      threshold: ALERT_THRESHOLDS.criticalDepletion,
      recommendation: 'Encourage drip irrigation and rooftop rainwater harvesting.',
      timestamp,
    });
  } else if (data.depletionRate >= ALERT_THRESHOLDS.highDepletion) {
    alerts.push({
      type: 'warning',
      category: 'Depletion',
      title: 'Elevated Depletion Rate',
      message: `Recorded depletion rate is ${data.depletionRate}% in ${data.location} (${data.year} snapshot).`,
      value: data.depletionRate,
      threshold: ALERT_THRESHOLDS.highDepletion,
      recommendation: 'Review local extraction habits and support water-efficient farming.',
      timestamp,
    });
  }

  if (data.rainfall <= ALERT_THRESHOLDS.criticalRainfall) {
    alerts.push({
      type: 'critical',
      category: 'Rainfall',
      title: 'Very Low Recorded Rainfall',
      message: `Recorded rainfall is ${data.rainfall}mm in ${data.location} (${data.year} snapshot).`,
      value: data.rainfall,
      threshold: ALERT_THRESHOLDS.criticalRainfall,
      recommendation: 'Prepare drought-resilient storage and low-water cropping plans.',
      timestamp,
    });
  } else if (data.rainfall <= ALERT_THRESHOLDS.lowRainfall) {
    alerts.push({
      type: 'warning',
      category: 'Rainfall',
      title: 'Below-Threshold Rainfall',
      message: `Recorded rainfall is ${data.rainfall}mm in ${data.location} (${data.year} snapshot).`,
      value: data.rainfall,
      threshold: ALERT_THRESHOLDS.lowRainfall,
      recommendation: 'Track reservoir levels and prioritise rainwater storage.',
      timestamp,
    });
  }

  if (data.ph < ALERT_THRESHOLDS.lowPH || data.ph > ALERT_THRESHOLDS.highPH) {
    alerts.push({
      type: 'warning',
      category: 'Water Quality',
      title: 'pH Outside Ideal Range',
      message: `Recorded pH is ${data.ph} in ${data.location} (threshold: ${ALERT_THRESHOLDS.lowPH}–${ALERT_THRESHOLDS.highPH}).`,
      value: data.ph,
      threshold: `${ALERT_THRESHOLDS.lowPH}-${ALERT_THRESHOLDS.highPH}`,
      recommendation: 'Verify with laboratory testing before drinking.',
      timestamp,
    });
  }

  if (data.consumption >= ALERT_THRESHOLDS.highConsumption) {
    alerts.push({
      type: 'info',
      category: 'Consumption',
      title: 'High Recorded Consumption',
      message: `Total consumption is ${data.consumption} Ml in ${data.location} (${data.year} snapshot).`,
      value: data.consumption,
      threshold: ALERT_THRESHOLDS.highConsumption,
      recommendation: 'Encourage efficient agricultural and industrial water reuse.',
      timestamp,
    });
  }

  // Trend-based alerts ONLY when enough REAL multi-year records exist
  if (history.length >= HISTORY_REQUIREMENTS.minYearsForTrend) {
    const sorted = [...history].sort((a, b) => a.year - b.year);
    let consecutiveRise = 0;
    for (let i = 1; i < sorted.length; i++) {
      consecutiveRise = sorted[i].groundwaterLevel > sorted[i - 1].groundwaterLevel ? consecutiveRise + 1 : 0;
    }
    if (consecutiveRise >= 2) {
      alerts.push({
        type: 'warning',
        category: 'Trend',
        title: 'Multi-Year Water Table Decline',
        message: `Depth increased across ${consecutiveRise} consecutive recorded intervals in ${data.location}.`,
        value: consecutiveRise,
        recommendation: 'Evaluate long-term recharge interventions.',
        timestamp,
      });
    }

    const scores = sorted.map((d) => calculateWaterScore(d));
    const mid = Math.floor(scores.length / 2);
    const firstAvg = scores.slice(0, mid).reduce((a, b) => a + b, 0) / mid;
    const secondAvg = scores.slice(mid).reduce((a, b) => a + b, 0) / (scores.length - mid);
    if (secondAvg < firstAvg - 10) {
      alerts.push({
        type: 'warning',
        category: 'Trend',
        title: 'Water Score Declining',
        message: `Average water score moved from ${Math.round(firstAvg)} to ${Math.round(secondAvg)} across recorded years.`,
        value: Math.round(secondAvg - firstAvg),
        recommendation: 'Review local recharge and extraction balance.',
        timestamp,
      });
    }
  }

  return alerts;
}

function summarizeStatuses(overviewData) {
  let safeCount = 0;
  let warningCount = 0;
  let criticalCount = 0;
  for (const d of overviewData) {
    if (d.status === 'Safe') safeCount++;
    else if (d.status === 'Warning') warningCount++;
    else criticalCount++;
  }
  return {
    totalLocations: overviewData.length,
    safeCount,
    warningCount,
    criticalCount,
  };
}

function generateDistrictAlerts(overviewData) {
  const summary = summarizeStatuses(overviewData);
  const alerts = [];
  const timestamp = new Date().toISOString();

  if (!overviewData || !overviewData.length) {
    return { alerts, summary };
  }

  const criticalLocs = overviewData.filter((d) => d.status === 'Critical');
  const warningLocs = overviewData.filter((d) => d.status === 'Warning');
  const n = overviewData.length;
  const avgDepletion = overviewData.reduce((s, d) => s + (d.depletionRate || 0), 0) / n;
  const avgRainfall = overviewData.reduce((s, d) => s + (d.rainfall || 0), 0) / n;
  const avgWaterLevel = overviewData.reduce((s, d) => s + (d.groundwaterLevel || 0), 0) / n;
  const avgScore = overviewData.reduce((s, d) => s + (d.waterScore || 0), 0) / n;
  const lowRainfallCount = overviewData.filter((d) => (d.rainfall || 0) <= ALERT_THRESHOLDS.lowRainfall).length;
  const highDepletionCount = overviewData.filter((d) => (d.depletionRate || 0) >= ALERT_THRESHOLDS.highDepletion).length;

  if (summary.criticalCount > 0) {
    alerts.push({
      type: 'critical',
      category: 'District Overview',
      title: 'Critical Score Zones',
      message: `${summary.criticalCount} of ${n} locations score below 40 (Critical) using shared Jal-Rakshya thresholds.`,
      value: summary.criticalCount,
      threshold: 0,
      recommendation: `Lowest-scoring locations include: ${[...criticalLocs].sort((a, b) => a.waterScore - b.waterScore).slice(0, 3).map((d) => d.location).join(', ')}.`,
      timestamp,
    });
  }

  if (summary.warningCount > 0) {
    alerts.push({
      type: 'warning',
      category: 'District Overview',
      title: 'Warning Score Zones',
      message: `${summary.warningCount} of ${n} locations score 40–69 (Warning) and warrant closer monitoring.`,
      value: summary.warningCount,
      threshold: 0,
      recommendation: 'Use the Priority List to filter by depletion, depth, or rainfall.',
      timestamp,
    });
  }

  if (avgDepletion >= ALERT_THRESHOLDS.highDepletion) {
    alerts.push({
      type: avgDepletion >= ALERT_THRESHOLDS.criticalDepletion ? 'critical' : 'warning',
      category: 'Depletion',
      title: 'High District Depletion Average',
      message: `Average recorded depletion is ${avgDepletion.toFixed(1)}%. ${highDepletionCount} locations are at or above ${ALERT_THRESHOLDS.highDepletion}%.`,
      value: +avgDepletion.toFixed(2),
      threshold: ALERT_THRESHOLDS.highDepletion,
      recommendation: 'Prioritise recharge and efficient irrigation in high-depletion zones.',
      timestamp,
    });
  }

  if (avgRainfall <= ALERT_THRESHOLDS.lowRainfall) {
    alerts.push({
      type: avgRainfall <= ALERT_THRESHOLDS.criticalRainfall ? 'critical' : 'warning',
      category: 'Rainfall',
      title: 'Low District Rainfall Average',
      message: `Average recorded rainfall is ${avgRainfall.toFixed(0)}mm. ${lowRainfallCount} locations are at or below ${ALERT_THRESHOLDS.lowRainfall}mm.`,
      value: +avgRainfall.toFixed(1),
      threshold: ALERT_THRESHOLDS.lowRainfall,
      recommendation: 'Promote rainwater harvesting and drought-resilient crop planning.',
      timestamp,
    });
  }

  if (avgWaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    alerts.push({
      type: avgWaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel ? 'critical' : 'warning',
      category: 'Water Level',
      title: 'Deep District Water Table Average',
      message: `Average recorded depth is ${avgWaterLevel.toFixed(1)}m below ground across ${n} locations.`,
      value: +avgWaterLevel.toFixed(2),
      threshold: ALERT_THRESHOLDS.warningWaterLevel,
      recommendation: 'Check deep-table stations first using the Priority List.',
      timestamp,
    });
  }

  alerts.push({
    type: 'info',
    category: 'District Health',
    title: 'District Water Score Summary',
    message: `Average score: ${avgScore.toFixed(0)}/100 across ${n} locations — Safe: ${summary.safeCount}, Warning: ${summary.warningCount}, Critical: ${summary.criticalCount}.`,
    value: +avgScore.toFixed(1),
    recommendation: 'Counts match the home KPI cards because both use backend/config/thresholds.js.',
    timestamp,
  });

  return { alerts, summary };
}

module.exports = {
  getPriorityReasons,
  getRecommendedActions,
  generateAlerts,
  summarizeStatuses,
  generateDistrictAlerts,
};
