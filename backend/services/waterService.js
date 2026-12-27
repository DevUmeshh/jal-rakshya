const repo = require('../repositories/waterRepository');
const { DEFAULT_COORDS, HISTORY_REQUIREMENTS, getPublicThresholds } = require('../config/thresholds');
const { OFFICIAL_LINKS } = require('../config/officialLinks');
const {
  enrichRecord,
  calculateWaterScore,
  getStatus,
  predictFuture,
} = require('./waterScoreService');
const {
  generateAlerts,
  generateDistrictAlerts,
  summarizeStatuses,
  getPriorityReasons,
  getRecommendedActions,
} = require('./alertService');
const { parseCsvBuffer } = require('./csvService');
const env = require('../config/env');

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return +(R * c).toFixed(2);
}

function getLatestMap() {
  const latestMap = new Map();
  for (const r of repo.getAllRecords()) {
    const key = r.location.toLowerCase();
    const existing = latestMap.get(key);
    if (!existing || r.year > existing.year) {
      latestMap.set(key, r);
    }
  }
  return latestMap;
}

function getOverviewData() {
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
        : DEFAULT_COORDS,
    };
  });
}

function getDistrictAverages(overview = getOverviewData()) {
  if (!overview.length) return null;
  const n = overview.length;
  const avg = (field) => +(overview.reduce((s, d) => s + (d[field] || 0), 0) / n).toFixed(2);
  return {
    totalLocations: n,
    waterScore: Math.round(avg('waterScore')),
    groundwaterLevel: avg('groundwaterLevel'),
    rainfall: +(overview.reduce((s, d) => s + (d.rainfall || 0), 0) / n).toFixed(1),
    depletionRate: avg('depletionRate'),
    ph: avg('ph'),
    consumption: +(overview.reduce((s, d) => s + (d.consumption || 0), 0) / n).toFixed(1),
    perCapitaUsage: +(overview.reduce((s, d) => s + (d.perCapitaUsage || 0), 0) / n).toFixed(1),
  };
}

function getDistrictStats() {
  const overview = getOverviewData();
  if (!overview.length) return {};

  const summary = summarizeStatuses(overview);
  const averages = getDistrictAverages(overview);
  const years = repo.getAllRecords().map((r) => r.year);
  const uniqueYears = [...new Set(years)].sort((a, b) => a - b);

  // Check if any location has real multi-year history
  const multiYearLocations = repo.getAllLocations().filter(
    (l) => repo.getRecordsByLocation(l.name).length >= HISTORY_REQUIREMENTS.minYearsForTrend
  ).length;

  const rankings = getRankings();
  const best5 = rankings.slice(0, 5).map((r) => ({ location: r.location, score: r.waterScore, status: r.status, year: r.year }));
  const worst5 = [...rankings].reverse().slice(0, 5).map((r) => ({ location: r.location, score: r.waterScore, status: r.status, year: r.year }));

  return {
    totalLocations: summary.totalLocations,
    safeCount: summary.safeCount,
    warningCount: summary.warningCount,
    criticalCount: summary.criticalCount,
    avgWaterScore: averages.waterScore,
    avgWaterLevel: averages.groundwaterLevel,
    avgRainfall: averages.rainfall,
    avgDepletion: averages.depletionRate,
    avgPH: averages.ph,
    yearRange: uniqueYears.length ? { min: uniqueYears[0], max: uniqueYears[uniqueYears.length - 1] } : null,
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

function getRankings() {
  const overview = getOverviewData();
  const ranked = overview.map((d) => {
    const history = repo.getRecordsByLocation(d.location);
    let trend = null;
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
  ranked.sort((a, b) => a.waterScore === b.waterScore
    ? b.depletionRate - a.depletionRate
    : b.waterScore - a.waterScore);
  ranked.forEach((item, idx) => { item.rank = idx + 1; });
  return ranked;
}

function getPriorityList({ status = '', scarcity = '', search = '', minDepletion, minDepth, sort = 'score_asc', page = 1, limit = 50 }) {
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

  const sorters = {
    score_asc: (a, b) => a.waterScore - b.waterScore || b.depletionRate - a.depletionRate,
    score_desc: (a, b) => b.waterScore - a.waterScore,
    depth_desc: (a, b) => b.groundwaterLevel - a.groundwaterLevel,
    depletion_desc: (a, b) => b.depletionRate - a.depletionRate,
    rainfall_asc: (a, b) => a.rainfall - b.rainfall,
  };
  filtered.sort(sorters[sort] || sorters.score_asc);

  const total = filtered.length;
  const start = (page - 1) * limit;
  const paginated = filtered.slice(start, start + limit).map((item, i) => ({
    ...item,
    priorityRank: start + i + 1,
  }));

  return {
    items: paginated,
    summary,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

function getNearbyStations(lat, lng, limit = 5, excludeName = '') {
  const overview = getOverviewData();
  const excludeLower = excludeName ? excludeName.toLowerCase() : '';
  return overview
    .filter((d) => d.location.toLowerCase() !== excludeLower)
    .map((d) => ({
      ...d,
      distanceKm: haversineKm(lat, lng, d.coordinates.latitude, d.coordinates.longitude),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

function getWaterByLocation(locationName) {
  const rows = repo.getRecordsByLocation(locationName);
  return rows.map((r) => enrichRecord(r));
}

function getLatestByLocation(locationName) {
  const rows = getWaterByLocation(locationName);
  return rows.length ? rows[rows.length - 1] : null;
}

function getLocationSummary(locationName) {
  const records = getWaterByLocation(locationName);
  if (!records.length) return null;

  const latest = records[records.length - 1];
  const loc = repo.findLocation(locationName);
  const alerts = generateAlerts(latest, records);
  const actions = getRecommendedActions(latest);
  const reasons = getPriorityReasons(latest);
  const trendAvailable = records.length >= HISTORY_REQUIREMENTS.minYearsForChange;

  let trend = null;
  const yoyChanges = [];
  if (trendAvailable) {
    const prev = records[records.length - 2];
    const diff = latest.waterScore - prev.waterScore;
    trend = diff > 3 ? 'improving' : diff < -3 ? 'declining' : 'stable';
    for (let i = 1; i < records.length; i++) {
      const cur = records[i];
      const prv = records[i - 1];
      const pct = (a, b) => (b ? +(((a - b) / Math.abs(b)) * 100).toFixed(1) : 0);
      yoyChanges.push({
        from: prv.year,
        to: cur.year,
        waterLevelChange: pct(cur.groundwaterLevel, prv.groundwaterLevel),
        rainfallChange: pct(cur.rainfall, prv.rainfall),
        depletionChange: pct(cur.depletionRate, prv.depletionRate),
      });
    }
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
      ? `${latest.location} is in the Safe band (score ${latest.waterScore}/100) in the ${latest.year} snapshot.`
      : latest.status === 'Warning'
        ? `${latest.location} needs careful water use (Warning, score ${latest.waterScore}/100) in the ${latest.year} snapshot.`
        : `${latest.location} is under groundwater stress (Critical, score ${latest.waterScore}/100) in the ${latest.year} snapshot.`;

  const narrative = `${plainAnswer} Depth is ${latest.groundwaterLevel}m below ground with ${latest.rainfall}mm annual rainfall and ${latest.depletionRate}% depletion. ${
    trendAvailable
      ? `Trend across recorded years is ${trend}.`
      : 'Only 1 recorded year is available, so multi-year trend and forecast are hidden.'
  }`;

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
    wqi: latest.wqi,
    depletionIndex: latest.depletionIndex,
    sustainabilityScore: latest.sustainabilityScore,
    trendAvailable,
    trend,
    trendReason: trendAvailable
      ? null
      : `Only ${records.length} real year recorded; at least ${HISTORY_REQUIREMENTS.minYearsForChange} years are required for trend comparison.`,
    alertCount: alerts.length,
    reasons,
    recommendedActions: actions,
    nearestStations,
    yoyChanges,
    plainAnswer,
    narrative,
    yearsAvailable: records.map((r) => r.year),
    source: latest.source,
    isDemoSnapshot: true,
  };
}

function getYearlyChanges(locationName) {
  const records = repo.getRecordsByLocation(locationName);
  if (records.length < HISTORY_REQUIREMENTS.minYearsForChange) {
    return {
      available: false,
      reason: `Only ${records.length} real year recorded; at least ${HISTORY_REQUIREMENTS.minYearsForChange} years are required for year-over-year changes.`,
      changes: [],
    };
  }
  const safeDiv = (a, b) => (b !== 0 ? +(((a - b) / Math.abs(b)) * 100).toFixed(1) : 0);
  const changes = [];
  for (let i = 1; i < records.length; i++) {
    const cur = records[i];
    const prv = records[i - 1];
    changes.push({
      from: prv.year,
      to: cur.year,
      waterLevel: { prev: prv.groundwaterLevel, curr: cur.groundwaterLevel, changePct: safeDiv(cur.groundwaterLevel, prv.groundwaterLevel) },
      rainfall: { prev: prv.rainfall, curr: cur.rainfall, changePct: safeDiv(cur.rainfall, prv.rainfall) },
      depletion: { prev: prv.depletionRate, curr: cur.depletionRate, changePct: safeDiv(cur.depletionRate, prv.depletionRate) },
      consumption: { prev: prv.consumption, curr: cur.consumption, changePct: safeDiv(cur.consumption, prv.consumption) },
      ph: { prev: prv.ph, curr: cur.ph, changePct: safeDiv(cur.ph, prv.ph) },
    });
  }
  return { available: true, reason: null, changes };
}

function getSearchSuggestions(query) {
  if (!query || !query.trim()) return [];
  const matching = repo.getAllLocations(query.trim()).slice(0, 10);
  return matching.map((loc) => {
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

function getHeatmapData() {
  return getOverviewData().map((d) => ({
    lat: d.coordinates.latitude,
    lng: d.coordinates.longitude,
    intensity: +Math.max(0.1, (100 - d.waterScore) / 100).toFixed(2),
    location: d.location,
    year: d.year,
    waterScore: d.waterScore,
    status: d.status,
  }));
}

function getCompareWithDistrictAndNearby(locationName, nearbyLimit = 4) {
  const target = getLatestByLocation(locationName);
  const loc = repo.findLocation(locationName);
  if (!target || !loc) return null;

  const districtAverage = getDistrictAverages();
  const nearby = getNearbyStations(loc.latitude, loc.longitude, nearbyLimit, loc.name);

  return {
    location: target,
    coordinates: { latitude: loc.latitude, longitude: loc.longitude },
    districtAverage,
    nearby,
  };
}

function getComparePair(loc1, loc2) {
  const data1 = getWaterByLocation(loc1);
  const data2 = getWaterByLocation(loc2);
  return {
    location1: { name: loc1, data: data1 },
    location2: { name: loc2, data: data2 },
  };
}

function getMeta() {
  const records = repo.getAllRecords();
  const yearsMap = {};
  for (const r of records) {
    yearsMap[r.year] = (yearsMap[r.year] || 0) + 1;
  }
  const yearsDistribution = Object.keys(yearsMap)
    .sort()
    .map((year) => ({ year: Number(year), count: yearsMap[year] }));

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
        'Single-year-per-location snapshot bundled for demonstration and academic review. Values are NOT live sensor feeds and have not been cross-verified against official CGWB/GSDA station logs.',
    },
    thresholds: getPublicThresholds(),
    officialLinks: OFFICIAL_LINKS,
    limitations: [
      'Each location in the bundled CSV has only 1 recorded year (between 2016 and 2021). Multi-year trends and forecasts are intentionally disabled until real time-series files are imported.',
      'This deployment runs in read-only CSV mode without a hosted database. Live CSV uploads require ADMIN_UPLOAD_TOKEN and a persistent Postgres database (e.g. Neon) to survive serverless cold starts.',
      'Water Score is an illustrative composite index created for this project, not an official government classification.',
      'Rainwater harvesting calculations are planning estimates based on user-entered roof area, material runoff coefficient, and recorded snapshot rainfall.',
      'Hindi and Marathi UI translations should be reviewed by a native speaker before official public use.',
    ],
    persistenceMode: 'readonly-csv',
  };
}

function getDistrictAlerts() {
  return generateDistrictAlerts(getOverviewData());
}

function getStationAlerts(locationName) {
  const history = repo.getRecordsByLocation(locationName);
  if (!history.length) return null;
  const latest = history[history.length - 1];
  return generateAlerts(latest, history);
}

function getStationPredictions(locationName, yearsAhead = 3) {
  const history = repo.getRecordsByLocation(locationName);
  if (!history.length) return null;
  return predictFuture(history, yearsAhead);
}

async function ingestCsvBuffer(buffer, originalName) {
  const { valid, rejected, totalRows } = await parseCsvBuffer(buffer, originalName || 'uploaded.csv');
  if (totalRows === 0) {
    return {
      acceptedCount: 0,
      rejectedCount: 0,
      totalRows: 0,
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
      ? 'Serverless runtime memory is ephemeral — attach hosted Postgres (e.g. Neon) for permanent storage.'
      : 'Stored in process memory only — restarts reload the bundled CSV.',
  };
}

module.exports = {
  haversineKm,
  getOverviewData,
  getDistrictAverages,
  getDistrictStats,
  getRankings,
  getPriorityList,
  getNearbyStations,
  getWaterByLocation,
  getLatestByLocation,
  getLocationSummary,
  getYearlyChanges,
  getSearchSuggestions,
  getHeatmapData,
  getCompareWithDistrictAndNearby,
  getComparePair,
  getMeta,
  getDistrictAlerts,
  getStationAlerts,
  getStationPredictions,
  getStatus,
  ingestCsvBuffer,
};
