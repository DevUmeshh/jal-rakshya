import {
  ALERT_THRESHOLDS,
  HISTORY_REQUIREMENTS,
  calculateWaterScore,
  getPriorityReasons,
} from '../../../shared/thresholds';
import type {
  AlertItem,
  RawWaterRecord,
  RecommendedAction,
  StationOverview,
  StatusSummary,
} from '../types/water';

export { getPriorityReasons };

export function getRecommendedActions(record: RawWaterRecord): RecommendedAction[] {
  const actions: RecommendedAction[] = [];

  if (record.groundwaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    actions.push({
      key: 'action_recharge_pit',
      title: 'Prioritise groundwater recharge',
      detail: `Water depth is ${record.groundwaterLevel} m. Clear or build rooftop recharge pits and check-dams before the monsoon.`,
    });
  } else {
    actions.push({
      key: 'action_protect_recharge',
      title: 'Maintain local recharge structures',
      detail: `Water depth is ${record.groundwaterLevel} m. Keep percolation pits and farm ponds silt-free before the monsoon.`,
    });
  }

  if (
    record.depletionRate >= ALERT_THRESHOLDS.highDepletion ||
    record.rainfall <= ALERT_THRESHOLDS.lowRainfall
  ) {
    actions.push({
      key: 'action_drip_irrigation',
      title: 'Reduce irrigation demand',
      detail: `With ${record.depletionRate}% depletion and ${record.rainfall} mm rainfall, shift from flood irrigation to drip/sprinkler or lower-water crops.`,
    });
  } else {
    actions.push({
      key: 'action_rainwater_harvest',
      title: 'Capture rooftop rainwater',
      detail: `Use the Rainwater Harvesting Calculator with ${record.rainfall} mm recorded rainfall to size a storage tank.`,
    });
  }

  if (record.ph < ALERT_THRESHOLDS.lowPH || record.ph > ALERT_THRESHOLDS.highPH) {
    actions.push({
      key: 'action_test_water',
      title: 'Test drinking water quality',
      detail: `Recorded pH is ${record.ph} (outside ${ALERT_THRESHOLDS.lowPH}–${ALERT_THRESHOLDS.highPH}). Get borewell or well water lab-tested before drinking.`,
    });
  } else {
    actions.push({
      key: 'action_track_well',
      title: 'Record seasonal well depth',
      detail: `This snapshot only covers ${record.year}. Log pre- and post-monsoon depths locally and compare with official CGWB/GSDA reports.`,
    });
  }

  return actions.slice(0, 3);
}

export function generateAlerts(data: RawWaterRecord, history: RawWaterRecord[] = []): AlertItem[] {
  const alerts: AlertItem[] = [];
  const timestamp = new Date().toISOString();

  if (data.groundwaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel) {
    alerts.push({
      type: 'critical',
      category: 'Water Level',
      title: 'Critical groundwater depth',
      message: `Depth is ${data.groundwaterLevel} m in ${data.location} (${data.year} snapshot).`,
      value: data.groundwaterLevel,
      threshold: ALERT_THRESHOLDS.criticalWaterLevel,
      recommendation: 'Prioritise water conservation and recharge measures.',
      timestamp,
    });
  } else if (data.groundwaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    alerts.push({
      type: 'warning',
      category: 'Water Level',
      title: 'Deep water table',
      message: `Depth is ${data.groundwaterLevel} m in ${data.location} (${data.year} snapshot).`,
      value: data.groundwaterLevel,
      threshold: ALERT_THRESHOLDS.warningWaterLevel,
      recommendation: 'Monitor well levels closely and maintain recharge zones.',
      timestamp,
    });
  }

  if (data.depletionRate >= ALERT_THRESHOLDS.criticalDepletion) {
    alerts.push({
      type: 'critical',
      category: 'Depletion',
      title: 'Severe extraction stress',
      message: `Depletion rate is ${data.depletionRate}% in ${data.location} (${data.year} snapshot).`,
      value: data.depletionRate,
      threshold: ALERT_THRESHOLDS.criticalDepletion,
      recommendation: 'Promote drip irrigation and rooftop rainwater harvesting.',
      timestamp,
    });
  } else if (data.depletionRate >= ALERT_THRESHOLDS.highDepletion) {
    alerts.push({
      type: 'warning',
      category: 'Depletion',
      title: 'Elevated depletion rate',
      message: `Depletion rate is ${data.depletionRate}% in ${data.location} (${data.year} snapshot).`,
      value: data.depletionRate,
      threshold: ALERT_THRESHOLDS.highDepletion,
      recommendation: 'Review extraction habits and adopt efficient irrigation.',
      timestamp,
    });
  }

  if (data.rainfall <= ALERT_THRESHOLDS.criticalRainfall) {
    alerts.push({
      type: 'critical',
      category: 'Rainfall',
      title: 'Very low recorded rainfall',
      message: `Annual rainfall is ${data.rainfall} mm in ${data.location} (${data.year} snapshot).`,
      value: data.rainfall,
      threshold: ALERT_THRESHOLDS.criticalRainfall,
      recommendation: 'Plan storage and lower-water cropping patterns.',
      timestamp,
    });
  } else if (data.rainfall <= ALERT_THRESHOLDS.lowRainfall) {
    alerts.push({
      type: 'warning',
      category: 'Rainfall',
      title: 'Below-threshold rainfall',
      message: `Annual rainfall is ${data.rainfall} mm in ${data.location} (${data.year} snapshot).`,
      value: data.rainfall,
      threshold: ALERT_THRESHOLDS.lowRainfall,
      recommendation: 'Track local storage and prioritise rainwater harvesting.',
      timestamp,
    });
  }

  if (data.ph < ALERT_THRESHOLDS.lowPH || data.ph > ALERT_THRESHOLDS.highPH) {
    alerts.push({
      type: 'warning',
      category: 'Water Quality',
      title: 'pH outside ideal range',
      message: `Recorded pH is ${data.ph} (threshold ${ALERT_THRESHOLDS.lowPH}–${ALERT_THRESHOLDS.highPH}).`,
      value: data.ph,
      threshold: `${ALERT_THRESHOLDS.lowPH}-${ALERT_THRESHOLDS.highPH}`,
      recommendation: 'Confirm with laboratory water testing before drinking.',
      timestamp,
    });
  }

  if (data.consumption >= ALERT_THRESHOLDS.highConsumption) {
    alerts.push({
      type: 'info',
      category: 'Consumption',
      title: 'High recorded consumption',
      message: `Total consumption is ${data.consumption} Ml in ${data.location} (${data.year} snapshot).`,
      value: data.consumption,
      threshold: ALERT_THRESHOLDS.highConsumption,
      recommendation: 'Encourage efficient agricultural and industrial water reuse.',
      timestamp,
    });
  }

  if (history.length >= HISTORY_REQUIREMENTS.minYearsForTrend) {
    const sorted = [...history].sort((a, b) => a.year - b.year);
    let consecutiveRise = 0;
    for (let i = 1; i < sorted.length; i++) {
      consecutiveRise =
        sorted[i].groundwaterLevel > sorted[i - 1].groundwaterLevel ? consecutiveRise + 1 : 0;
    }
    if (consecutiveRise >= 2) {
      alerts.push({
        type: 'warning',
        category: 'Trend',
        title: 'Multi-year water table decline',
        message: `Depth increased across ${consecutiveRise} consecutive recorded intervals.`,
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
        title: 'Water score declining',
        message: `Average water score moved from ${Math.round(firstAvg)} to ${Math.round(secondAvg)}.`,
        value: Math.round(secondAvg - firstAvg),
        recommendation: 'Review local recharge and extraction balance.',
        timestamp,
      });
    }
  }

  return alerts;
}

export function summarizeStatuses(overviewData: StationOverview[]): StatusSummary {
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

export function generateDistrictAlerts(overviewData: StationOverview[]): {
  alerts: AlertItem[];
  summary: StatusSummary;
} {
  const summary = summarizeStatuses(overviewData);
  const alerts: AlertItem[] = [];
  const timestamp = new Date().toISOString();

  if (!overviewData.length) {
    return { alerts, summary };
  }

  const criticalLocs = overviewData.filter((d) => d.status === 'Critical');
  const n = overviewData.length;
  const avgDepletion = overviewData.reduce((s, d) => s + d.depletionRate, 0) / n;
  const avgRainfall = overviewData.reduce((s, d) => s + d.rainfall, 0) / n;
  const avgWaterLevel = overviewData.reduce((s, d) => s + d.groundwaterLevel, 0) / n;
  const avgScore = overviewData.reduce((s, d) => s + d.waterScore, 0) / n;
  const lowRainfallCount = overviewData.filter(
    (d) => d.rainfall <= ALERT_THRESHOLDS.lowRainfall
  ).length;
  const highDepletionCount = overviewData.filter(
    (d) => d.depletionRate >= ALERT_THRESHOLDS.highDepletion
  ).length;

  if (summary.criticalCount > 0) {
    const worstNames = [...criticalLocs]
      .sort((a, b) => a.waterScore - b.waterScore)
      .slice(0, 3)
      .map((d) => d.location)
      .join(', ');
    alerts.push({
      type: 'critical',
      category: 'District Overview',
      title: 'Critical score zones',
      message: `${summary.criticalCount} of ${n} stations score below 40 (Critical).`,
      value: summary.criticalCount,
      threshold: 0,
      recommendation: `Lowest scores include: ${worstNames}.`,
      timestamp,
    });
  }

  if (summary.warningCount > 0) {
    alerts.push({
      type: 'warning',
      category: 'District Overview',
      title: 'Warning score zones',
      message: `${summary.warningCount} of ${n} stations score 40–69 (Warning).`,
      value: summary.warningCount,
      threshold: 0,
      recommendation: 'Use the Priority list to filter by depletion, depth, or rainfall.',
      timestamp,
    });
  }

  if (avgDepletion >= ALERT_THRESHOLDS.highDepletion) {
    alerts.push({
      type: avgDepletion >= ALERT_THRESHOLDS.criticalDepletion ? 'critical' : 'warning',
      category: 'Depletion',
      title: 'High district depletion average',
      message: `Average depletion is ${avgDepletion.toFixed(1)}%. ${highDepletionCount} stations are at or above ${ALERT_THRESHOLDS.highDepletion}%.`,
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
      title: 'Low district rainfall average',
      message: `Average rainfall is ${avgRainfall.toFixed(0)} mm. ${lowRainfallCount} stations are at or below ${ALERT_THRESHOLDS.lowRainfall} mm.`,
      value: +avgRainfall.toFixed(1),
      threshold: ALERT_THRESHOLDS.lowRainfall,
      recommendation: 'Promote rainwater harvesting and lower-water crops.',
      timestamp,
    });
  }

  if (avgWaterLevel >= ALERT_THRESHOLDS.warningWaterLevel) {
    alerts.push({
      type: avgWaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel ? 'critical' : 'warning',
      category: 'Water Level',
      title: 'Deep district water table average',
      message: `Average depth is ${avgWaterLevel.toFixed(1)} m below ground across ${n} stations.`,
      value: +avgWaterLevel.toFixed(2),
      threshold: ALERT_THRESHOLDS.warningWaterLevel,
      recommendation: 'Review deep-table stations in the Priority list.',
      timestamp,
    });
  }

  alerts.push({
    type: 'info',
    category: 'District Summary',
    title: 'District water score summary',
    message: `Average score: ${avgScore.toFixed(0)}/100 across ${n} stations — Safe: ${summary.safeCount}, Warning: ${summary.warningCount}, Critical: ${summary.criticalCount}.`,
    value: +avgScore.toFixed(1),
    recommendation: 'Counts match the overview table using shared/thresholds.ts.',
    timestamp,
  });

  return { alerts, summary };
}
