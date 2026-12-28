import {
  ALERT_THRESHOLDS,
  DEFAULT_COORDS,
  HISTORY_REQUIREMENTS,
  getPublicThresholds,
  getPriorityReasons,
  haversineKm,
  calculateWaterScore,
  getStatus,
  type ScarcityLevel,
  type WaterStatus,
} from '../../../shared/thresholds';
import { OFFICIAL_LINKS } from '../config/officialLinks';
import { env } from '../config/env';
import * as repo from '../repositories/waterRepository';
import { enrichRecord, predictFuture } from './waterScoreService';
import {
  generateAlerts,
  generateDistrictAlerts,
  getRecommendedActions,
  summarizeStatuses,
} from './alertService';
import { parseCsvBuffer } from './csvService';
import type { EnrichedWaterRecord, StationOverview } from '../types/water';

export { haversineKm, getStatus };

function getLatestMap(): Map<string, ReturnType<typeof repo.getAllRecords>[number]> {
  const latestMap = new Map<string, ReturnType<typeof repo.getAllRecords>[number]>();
  for (const r of repo.getAllRecords()) {
    const key = r.location.toLowerCase();
    const existing = latestMap.get(key);
    if (!existing || r.year > existing.year) {
      latestMap.set(key, r);
    }
  }
  return latestMap;
}

export function getOverviewData(): StationOverview[] {
  const locMap = new Map(repo.getAllLocations().map((l) => [l.name.toLowerCase(), l]));
  return Array.from(getLatestMap().values()).map((r) => {
    const enriched = enrichRecord(r);
    const loc = locMap.get(r.location.toLowerCase());
    return {
      location: enriched.location,
      year: enriched.year,
      waterScore: enriched.waterScore,
      status: enriched.status,
      statusColor: enriched.statusColor,
      scarcityLevel: enriched.scarcityLevel,
      groundwaterLevel: enriched.groundwaterLevel,
      rainfall: enriched.rainfall,
      depletionRate: enriched.depletionRate,
      ph: enriched.ph,
      consumption: enriched.consumption,
      perCapitaUsage: enriched.perCapitaUsage,
      agriculturalUsage: enriched.agriculturalUsage,
      industrialUsage: enriched.industrialUsage,
      householdUsage: enriched.householdUsage,
      source: enriched.source,
      isDemoSnapshot: enriched.isDemoSnapshot,
      coordinates: loc
        ? { latitude: loc.latitude, longitude: loc.longitude }
        : { latitude: DEFAULT_COORDS.latitude, longitude: DEFAULT_COORDS.longitude },
    };
  });
}

export interface DistrictAverages {
  totalLocations: number;
  waterScore: number;
  groundwaterLevel: number;
  rainfall: number;
  depletionRate: number;
  ph: number;
  consumption: number;
  perCapitaUsage: number;
}

export function getDistrictAverages(overview = getOverviewData()): DistrictAverages | null {
  if (!overview.length) return null;
  const n = overview.length;
  const avg = (field: keyof Pick<StationOverview, 'waterScore' | 'groundwaterLevel' | 'depletionRate' | 'ph'>) =>
    +(overview.reduce((s, d) => s + d[field], 0) / n).toFixed(2);
  return {
    totalLocations: n,
    waterScore: Math.round(avg('waterScore')),
    groundwaterLevel: avg('groundwaterLevel'),
    rainfall: +(overview.reduce((s, d) => s + d.rainfall, 0) / n).toFixed(1),
    depletionRate: avg('depletionRate'),
    ph: avg('ph'),
    consumption: +(overview.reduce((s, d) => s + d.consumption, 0) / n).toFixed(1),
    perCapitaUsage: +(overview.reduce((s, d) => s + d.perCapitaUsage, 0) / n).toFixed(1),
  };
}

export function getRankings() {
  const overview = getOverviewData();
  const ranked = overview.map((d) => {
    const history = repo.getRecordsByLocation(d.location);
    let trend: 'improving' | 'declining' | 'stable' | null = null;
    if (history.length >= HISTORY_REQUIREMENTS.minYearsForChange) {
      const prev = history[history.length - 2];
      const diff = d.waterScore - calculateWaterScore(prev);
      trend = diff > 3 ? 'improving' : diff < -3 ? 'declining' : 'stable';
    }
    return {
      location: d.location,
      year: d.year,
      waterScore: d.waterScore,
      status: d.status,
      statusColor: d.statusColor,
      scarcityLevel: d.scarcityLevel,
      groundwaterLevel: d.groundwaterLevel,
      rainfall: d.rainfall,
      depletionRate: d.depletionRate,
      ph: d.ph,
      trend,
      hasMultiYearHistory: history.length >= HISTORY_REQUIREMENTS.minYearsForChange,
      reasons: getPriorityReasons(d),
    };
  });

  ranked.sort((a, b) =>
    a.waterScore === b.waterScore ? b.depletionRate - a.depletionRate : b.waterScore - a.waterScore
  );
  return ranked.map((item, idx) => ({ ...item, rank: idx + 1 }));
}

export function getDistrictStats() {
  const overview = getOverviewData();
  if (!overview.length) return {};

  const summary = summarizeStatuses(overview);
  const averages = getDistrictAverages(overview);
  const years = repo.getAllRecords().map((r) => r.year);
  const uniqueYears = [...new Set(years)].sort((a, b) => a - b);

  const multiYearLocations = repo
    .getAllLocations()
    .filter(
      (l) => repo.getRecordsByLocation(l.name).length >= HISTORY_REQUIREMENTS.minYearsForTrend
    ).length;

  const rankings = getRankings();
  const best5 = rankings
    .slice(0, 5)
    .map((r) => ({ location: r.location, score: r.waterScore, status: r.status, year: r.year }));
  const worst5 = [...rankings]
    .reverse()
    .slice(0, 5)
    .map((r) => ({ location: r.location, score: r.waterScore, status: r.status, year: r.year }));

  const agriculturalUsage = Math.round(overview.reduce((s, d) => s + d.agriculturalUsage, 0));
  const industrialUsage = Math.round(overview.reduce((s, d) => s + d.industrialUsage, 0));
  const householdUsage = Math.round(overview.reduce((s, d) => s + d.householdUsage, 0));
  const totalConsumption = Math.round(overview.reduce((s, d) => s + d.consumption, 0));
  const thresholdBreakdown = {
    deepWaterCount: overview.filter(
      (d) => d.groundwaterLevel >= ALERT_THRESHOLDS.criticalWaterLevel
    ).length,
    highDepletionCount: overview.filter((d) => d.depletionRate >= ALERT_THRESHOLDS.criticalDepletion)
      .length,
    lowRainfallCount: overview.filter((d) => d.rainfall <= ALERT_THRESHOLDS.criticalRainfall)
      .length,
    phOutOfRangeCount: overview.filter(
      (d) => d.ph < ALERT_THRESHOLDS.lowPH || d.ph > ALERT_THRESHOLDS.highPH
    ).length,
  };

  return {
    totalLocations: summary.totalLocations,
    safeCount: summary.safeCount,
    warningCount: summary.warningCount,
    criticalCount: summary.criticalCount,
    avgWaterScore: averages?.waterScore ?? 0,
    avgWaterLevel: averages?.groundwaterLevel ?? 0,
    avgRainfall: averages?.rainfall ?? 0,
    avgDepletion: averages?.depletionRate ?? 0,
    avgPH: averages?.ph ?? 0,
    sectorTotals: {
      agriculturalUsage,
      industrialUsage,
      householdUsage,
      totalConsumption,
      avgPerCapitaUsage: averages?.perCapitaUsage ?? 0,
    },
    thresholdBreakdown,
    yearRange: uniqueYears.length
      ? { min: uniqueYears[0], max: uniqueYears[uniqueYears.length - 1] }
      : null,
    trendAvailable: multiYearLocations > 0,
    multiYearLocations,
    districtTrend: multiYearLocations > 0 ? 'mixed' : null,
    best5,
    worst5,
    dataMode: 'readonly-csv',
    source: env.DATASET_SOURCE,
    isDemoSnapshot: true,
  };
}

export interface PriorityFilterParams {
  status?: WaterStatus | '';
  scarcity?: ScarcityLevel | '';
  search?: string;
  minDepletion?: number;
  minDepth?: number;
  sort?: 'score_asc' | 'score_desc' | 'depth_desc' | 'depletion_desc' | 'rainfall_asc';
  page?: number;
  limit?: number;
}

export function getPriorityList(params: PriorityFilterParams) {
  const {
    status = '',
    scarcity = '',
    search = '',
    minDepletion,
    minDepth,
    sort = 'score_asc',
    page = 1,
    limit = 50,
  } = params;

  const all = getOverviewData().map((d) => ({
    ...d,
    reasons: getPriorityReasons(d),
  }));

  const summary = summarizeStatuses(all);
  let filtered = all;

  if (status) filtered = filtered.filter((d) => d.status === status);
  if (scarcity) filtered = filtered.filter((d) => d.scarcityLevel === scarcity);
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter((d) => d.location.toLowerCase().includes(q));
  }
  if (typeof minDepletion === 'number' && !Number.isNaN(minDepletion)) {
    filtered = filtered.filter((d) => d.depletionRate >= minDepletion);
  }
  if (typeof minDepth === 'number' && !Number.isNaN(minDepth)) {
    filtered = filtered.filter((d) => d.groundwaterLevel >= minDepth);
  }

  const sorters: Record<string, (a: (typeof all)[number], b: (typeof all)[number]) => number> = {
    score_asc: (a, b) => a.waterScore - b.waterScore || b.depletionRate - a.depletionRate,
    score_desc: (a, b) => b.waterScore - a.waterScore,
    depth_desc: (a, b) => b.groundwaterLevel - a.groundwaterLevel,
    depletion_desc: (a, b) => b.depletionRate - a.depletionRate,
    rainfall_asc: (a, b) => a.rainfall - b.rainfall,
  };
  filtered.sort(sorters[sort] || sorters.score_asc);

  const total = filtered.length;
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit).map((item, idx) => ({
    ...item,
    priorityRank: start + idx + 1,
  }));

  return {
    items,
    summary,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export function getNearbyStations(lat: number, lng: number, limit = 5, excludeName = '') {
  const overview = getOverviewData();
  const excludeLower = excludeName.toLowerCase();
  return overview
    .filter((d) => d.location.toLowerCase() !== excludeLower)
    .map((d) => ({
      ...d,
      distanceKm: haversineKm(lat, lng, d.coordinates.latitude, d.coordinates.longitude),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function getWaterByLocation(locationName: string): EnrichedWaterRecord[] {
  return repo.getRecordsByLocation(locationName).map((r) => enrichRecord(r));
}

export function getLatestByLocation(locationName: string): EnrichedWaterRecord | null {
  const rows = getWaterByLocation(locationName);
  return rows.length ? rows[rows.length - 1] : null;
}

export function getLocationSummary(locationName: string) {
  const records = getWaterByLocation(locationName);
  if (!records.length) return null;

  const latest = records[records.length - 1];
  const loc = repo.findLocation(locationName);
  const alerts = generateAlerts(latest, records);
  const actions = getRecommendedActions(latest);
  const reasons = getPriorityReasons(latest);
  const trendAvailable = records.length >= HISTORY_REQUIREMENTS.minYearsForChange;

  let trend: 'improving' | 'declining' | 'stable' | null = null;
  if (trendAvailable) {
    const prev = records[records.length - 2];
    const diff = latest.waterScore - prev.waterScore;
    trend = diff > 3 ? 'improving' : diff < -3 ? 'declining' : 'stable';
  }

  const nearestStations = loc
    ? getNearbyStations(loc.latitude, loc.longitude, 3, loc.name).map((s) => ({
        location: s.location,
        distanceKm: s.distanceKm,
        year: s.year,
        waterScore: s.waterScore,
        status: s.status,
      }))
    : [];

  const plainAnswer =
    latest.status === 'Safe'
      ? `${latest.location} is classified Safe (score ${latest.waterScore}/100) based on its ${latest.year} reading.`
      : latest.status === 'Warning'
        ? `${latest.location} is classified Warning (score ${latest.waterScore}/100) in its ${latest.year} reading and needs careful use.`
        : `${latest.location} is classified Critical (score ${latest.waterScore}/100) in its ${latest.year} reading due to groundwater stress.`;

  const reasonSummary = reasons.length
    ? `Triggered flags: ${reasons.join('; ')}.`
    : latest.status === 'Safe'
      ? 'All tracked metrics are within project safe thresholds.'
      : `No single alert threshold was crossed, but the combined weighted score (${latest.waterScore}/100) is below the Safe cutoff (70) based on recorded depth (${latest.groundwaterLevel} m), rainfall (${latest.rainfall} mm), depletion (${latest.depletionRate}%), and pH (${latest.ph}).`;

  return {
    location: latest.location,
    year: latest.year,
    waterScore: latest.waterScore,
    status: latest.status,
    statusColor: latest.statusColor,
    groundwaterLevel: latest.groundwaterLevel,
    rainfall: latest.rainfall,
    depletionRate: latest.depletionRate,
    ph: latest.ph,
    scarcityLevel: latest.scarcityLevel,
    consumption: latest.consumption,
    perCapitaUsage: latest.perCapitaUsage,
    agriculturalUsage: latest.agriculturalUsage,
    industrialUsage: latest.industrialUsage,
    householdUsage: latest.householdUsage,
    wqi: latest.wqi,
    depletionIndex: latest.depletionIndex,
    sustainabilityScore: latest.sustainabilityScore,
    trendAvailable,
    trend,
    trendReason: trendAvailable
      ? null
      : `Only ${records.length} recorded year is available. At least ${HISTORY_REQUIREMENTS.minYearsForChange} real years are required for trend comparison.`,
    alertCount: alerts.length,
    reasons,
    reasonSummary,
    recommendedActions: actions,
    nearestStations,
    plainAnswer,
    yearsAvailable: records.map((r) => r.year),
    source: latest.source,
    isDemoSnapshot: true,
    coordinates: loc
      ? { latitude: loc.latitude, longitude: loc.longitude }
      : { latitude: DEFAULT_COORDS.latitude, longitude: DEFAULT_COORDS.longitude },
  };
}

export function getYearlyChanges(locationName: string) {
  const records = repo.getRecordsByLocation(locationName);
  if (records.length < HISTORY_REQUIREMENTS.minYearsForChange) {
    return {
      available: false,
      reason: `Only ${records.length} recorded year is available; at least ${HISTORY_REQUIREMENTS.minYearsForChange} real years are required.`,
      changes: [],
    };
  }
  const safeDiv = (a: number, b: number) =>
    b !== 0 ? +(((a - b) / Math.abs(b)) * 100).toFixed(1) : 0;
  const changes = [];
  for (let i = 1; i < records.length; i++) {
    const cur = records[i];
    const prv = records[i - 1];
    changes.push({
      from: prv.year,
      to: cur.year,
      waterLevel: {
        prev: prv.groundwaterLevel,
        curr: cur.groundwaterLevel,
        changePct: safeDiv(cur.groundwaterLevel, prv.groundwaterLevel),
      },
      rainfall: {
        prev: prv.rainfall,
        curr: cur.rainfall,
        changePct: safeDiv(cur.rainfall, prv.rainfall),
      },
      depletion: {
        prev: prv.depletionRate,
        curr: cur.depletionRate,
        changePct: safeDiv(cur.depletionRate, prv.depletionRate),
      },
      consumption: {
        prev: prv.consumption,
        curr: cur.consumption,
        changePct: safeDiv(cur.consumption, prv.consumption),
      },
      ph: { prev: prv.ph, curr: cur.ph, changePct: safeDiv(cur.ph, prv.ph) },
    });
  }
  return { available: true, reason: null, changes };
}

export function getSearchSuggestions(query: string) {
  if (!query || !query.trim()) return [];
  return repo
    .getAllLocations(query.trim())
    .slice(0, 10)
    .map((loc) => {
      const latest = getLatestByLocation(loc.name);
      if (!latest) return { name: loc.name, district: loc.district };
      return {
        name: loc.name,
        district: loc.district,
        year: latest.year,
        waterScore: latest.waterScore,
        status: latest.status,
        scarcityLevel: latest.scarcityLevel,
        groundwaterLevel: latest.groundwaterLevel,
      };
    });
}

export function getCompareWithDistrictAndNearby(locationName: string, nearbyLimit = 4) {
  const target = getLatestByLocation(locationName);
  const loc = repo.findLocation(locationName);
  if (!target || !loc) return null;

  return {
    location: target,
    coordinates: { latitude: loc.latitude, longitude: loc.longitude },
    districtAverage: getDistrictAverages(),
    nearby: getNearbyStations(loc.latitude, loc.longitude, nearbyLimit, loc.name),
  };
}

export function getComparePair(loc1: string, loc2: string) {
  return {
    location1: { name: loc1, data: getWaterByLocation(loc1) },
    location2: { name: loc2, data: getWaterByLocation(loc2) },
  };
}

export function getMeta() {
  const records = repo.getAllRecords();
  const yearsMap: Record<number, number> = {};
  for (const r of records) {
    yearsMap[r.year] = (yearsMap[r.year] || 0) + 1;
  }
  const yearsDistribution = Object.keys(yearsMap)
    .map(Number)
    .sort((a, b) => a - b)
    .map((year) => ({ year, count: yearsMap[year] }));

  const overview = getOverviewData();
  const statusSummary = summarizeStatuses(overview);

  return {
    dataset: {
      ...repo.getLoadStats(),
      totalLocations: statusSummary.totalLocations,
      statusSummary,
      yearsDistribution,
      hasMultiYearSeries: false,
      disclaimer:
        'Single-year-per-station snapshot bundled from data/raw/new_nsk_gwater.csv. Not live sensor data and not independently verified against official CGWB/GSDA logs.',
    },
    thresholds: getPublicThresholds(),
    officialLinks: OFFICIAL_LINKS,
    limitations: [
      'Each station in the bundled CSV has only 1 recorded year (between 2016 and 2021). Multi-year trends and forecasts stay hidden until real time-series files are loaded.',
      'This deployment runs in read-only CSV mode. Persistent accounts, citizen well reports, officer approval queue, and audit logs require connecting PostgreSQL (Neon) in Phase 3.',
      'Water Score is an illustrative composite index defined in shared/thresholds.ts, not an official government standard.',
      'Rainwater harvesting outputs are planning estimates based on user-entered roof area, runoff coefficient, and snapshot rainfall.',
      'Hindi and Marathi translations should be reviewed by a native speaker before official public use.',
    ],
    persistenceMode: 'readonly-csv',
  };
}

export function getDistrictAlerts() {
  return generateDistrictAlerts(getOverviewData());
}

export function getStationAlerts(locationName: string) {
  const history = repo.getRecordsByLocation(locationName);
  if (!history.length) return null;
  return generateAlerts(history[history.length - 1], history);
}

export function getStationPredictions(locationName: string, yearsAhead = 3) {
  const history = repo.getRecordsByLocation(locationName);
  if (!history.length) return null;
  return predictFuture(history, yearsAhead);
}

export async function ingestCsvBuffer(buffer: Buffer, originalName?: string) {
  const { valid, rejected, totalRows } = await parseCsvBuffer(
    buffer,
    originalName || 'uploaded.csv'
  );
  if (totalRows === 0) {
    return {
      acceptedCount: 0,
      validPreviewCount: 0,
      rejectedCount: 0,
      totalRows: 0,
      committed: false,
      errors: [{ row: 1, errors: ['CSV file is empty or contains no data rows'] }],
      persistedToDisk: false,
    };
  }
  if (valid.length > 0 && rejected.length === 0) {
    repo.upsertRecords(valid);
  }
  return {
    acceptedCount: rejected.length === 0 ? valid.length : 0,
    validPreviewCount: valid.length,
    rejectedCount: rejected.length,
    totalRows,
    committed: valid.length > 0 && rejected.length === 0,
    errors: rejected.slice(0, 50),
    persistedToDisk: false,
    note: env.IS_VERCEL
      ? 'Serverless memory is ephemeral — attach Neon PostgreSQL for persistent storage.'
      : 'Stored in process memory only — restarts reload the bundled CSV.',
  };
}
