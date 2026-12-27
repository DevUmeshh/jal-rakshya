import { DEFAULT_COORDS } from '../../../shared/thresholds';
import { env, resolveDefaultCsvPath } from '../config/env';
import { parseCsvFile } from '../services/csvService';
import type { LocationEntry, RawWaterRecord } from '../types/water';

export interface LoadStats {
  dataset: string;
  source: string;
  acceptedRows: number;
  rejectedRows: number;
  loadedAt: string | null;
}

let records: RawWaterRecord[] = [];
let locations: LocationEntry[] = [];
let loaded = false;
let lastLoadStats: LoadStats = {
  dataset: env.DATASET_NAME,
  source: env.DATASET_SOURCE,
  acceptedRows: 0,
  rejectedRows: 0,
  loadedAt: null,
};

function rebuildLocations(rows: RawWaterRecord[]): LocationEntry[] {
  const map = new Map<string, LocationEntry>();
  for (const r of rows) {
    const key = r.location.toLowerCase();
    if (!map.has(key)) {
      const hasCoords =
        r.latitude !== null &&
        r.longitude !== null &&
        Number.isFinite(r.latitude) &&
        Number.isFinite(r.longitude);
      map.set(key, {
        name: r.location,
        latitude: hasCoords && r.latitude !== null ? r.latitude : DEFAULT_COORDS.latitude,
        longitude: hasCoords && r.longitude !== null ? r.longitude : DEFAULT_COORDS.longitude,
        hasVerifiedCoords: hasCoords,
        district: 'Nashik',
        state: 'Maharashtra',
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function loadInitialData(csvPath = resolveDefaultCsvPath()): Promise<LoadStats> {
  const { valid, rejected } = await parseCsvFile(csvPath, env.DATASET_SOURCE);
  const dedup = new Map<string, RawWaterRecord>();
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

export async function ensureLoaded(): Promise<void> {
  if (!loaded) {
    await loadInitialData();
  }
}

export function upsertRecords(newRows: RawWaterRecord[]): void {
  const map = new Map<string, RawWaterRecord>();
  for (const r of records) {
    map.set(`${r.location.toLowerCase()}::${r.year}`, r);
  }
  for (const r of newRows) {
    map.set(`${r.location.toLowerCase()}::${r.year}`, r);
  }
  records = Array.from(map.values());
  locations = rebuildLocations(records);
}

export function getAllRecords(): RawWaterRecord[] {
  return records;
}

export function getAllLocations(search = ''): LocationEntry[] {
  if (!search) return [...locations];
  const lower = search.toLowerCase();
  return locations.filter((l) => l.name.toLowerCase().includes(lower));
}

export function findLocation(name: string): LocationEntry | null {
  if (!name) return null;
  const lower = name.trim().toLowerCase();
  return locations.find((l) => l.name.toLowerCase() === lower) || null;
}

export function getRecordsByLocation(name: string): RawWaterRecord[] {
  if (!name) return [];
  const lower = name.trim().toLowerCase();
  return records
    .filter((r) => r.location.toLowerCase() === lower)
    .sort((a, b) => a.year - b.year);
}

export function getLoadStats(): LoadStats {
  return lastLoadStats;
}
