const env = require('../config/env');
const { DEFAULT_COORDS } = require('../config/thresholds');
const { parseCsvFile } = require('../services/csvService');

let records = [];
let locations = [];
let loaded = false;
let lastLoadStats = {
  dataset: env.DATASET_NAME,
  source: env.DATASET_SOURCE,
  acceptedRows: 0,
  rejectedRows: 0,
  loadedAt: null,
};

function rebuildLocations(rows) {
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.location)) {
      const hasCoords = Number.isFinite(r.latitude) && Number.isFinite(r.longitude);
      map.set(r.location, {
        name: r.location,
        latitude: hasCoords ? r.latitude : DEFAULT_COORDS.latitude,
        longitude: hasCoords ? r.longitude : DEFAULT_COORDS.longitude,
        hasVerifiedCoords: hasCoords,
        district: 'Nashik',
        state: 'Maharashtra',
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Load ONLY real rows from the bundled CSV.
 * No synthetic multi-year rows are generated.
 */
async function loadInitialData(csvPath = env.CSV_PATH) {
  const { valid, rejected } = await parseCsvFile(csvPath, env.DATASET_SOURCE);
  // Deduplicate by (location, year) keeping latest row if any duplicate appears
  const dedup = new Map();
  for (const row of valid) {
    dedup.set(`${row.location.toLowerCase()}::${row.year}`, row);
  }
  records = Array.from(dedup.values());
  locations = rebuildLocations(records);
  loaded = true;
  lastLoadStats = {
    dataset: env.DATASET_NAME,
    source: env.DATASET_SOURCE,
    acceptedRows: records.length,
    rejectedRows: rejected.length,
    loadedAt: new Date().toISOString(),
  };
  return lastLoadStats;
}

async function ensureLoaded() {
  if (!loaded) {
    await loadInitialData();
  }
}

function upsertRecords(newRows) {
  const map = new Map();
  for (const r of records) {
    map.set(`${r.location.toLowerCase()}::${r.year}`, r);
  }
  for (const r of newRows) {
    map.set(`${r.location.toLowerCase()}::${r.year}`, r);
  }
  records = Array.from(map.values());
  locations = rebuildLocations(records);
}

function getAllRecords() {
  return records;
}

function getAllLocations(search = '') {
  if (!search) return [...locations];
  const lower = search.toLowerCase();
  return locations.filter((l) => l.name.toLowerCase().includes(lower));
}

function findLocation(name) {
  if (!name) return null;
  const lower = name.trim().toLowerCase();
  return locations.find((l) => l.name.toLowerCase() === lower) || null;
}

function getRecordsByLocation(name) {
  if (!name) return [];
  const lower = name.trim().toLowerCase();
  return records
    .filter((r) => r.location.toLowerCase() === lower)
    .sort((a, b) => a.year - b.year);
}

function getLoadStats() {
  return lastLoadStats;
}

module.exports = {
  loadInitialData,
  ensureLoaded,
  upsertRecords,
  getAllRecords,
  getAllLocations,
  findLocation,
  getRecordsByLocation,
  getLoadStats,
};
