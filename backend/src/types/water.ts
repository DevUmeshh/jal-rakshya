import type { ScarcityLevel, WaterStatus } from '../../../shared/thresholds';

export interface RawWaterRecord {
  location: string;
  year: number;
  consumption: number;
  perCapitaUsage: number;
  agriculturalUsage: number;
  industrialUsage: number;
  householdUsage: number;
  rainfall: number;
  depletionRate: number;
  scarcityLevel: ScarcityLevel;
  ph: number;
  groundwaterLevel: number;
  latitude: number | null;
  longitude: number | null;
  source: string;
  isDemoSnapshot: boolean;
  lastUpdated: string;
}

export interface IndexResult {
  index: string;
  value: number;
}

export interface EnrichedWaterRecord extends RawWaterRecord {
  waterScore: number;
  status: WaterStatus;
  statusColor: string;
  wqi: IndexResult;
  depletionIndex: IndexResult;
  sustainabilityScore: number;
}

export interface LocationEntry {
  name: string;
  latitude: number;
  longitude: number;
  hasVerifiedCoords: boolean;
  district: string;
  state: string;
}

export interface StationOverview {
  location: string;
  year: number;
  waterScore: number;
  status: WaterStatus;
  statusColor: string;
  scarcityLevel: ScarcityLevel;
  groundwaterLevel: number;
  rainfall: number;
  depletionRate: number;
  ph: number;
  consumption: number;
  perCapitaUsage: number;
  agriculturalUsage: number;
  industrialUsage: number;
  householdUsage: number;
  source: string;
  isDemoSnapshot: boolean;
  coordinates: {
    latitude: number;
    longitude: number;
  };
}

export interface StatusSummary {
  totalLocations: number;
  safeCount: number;
  warningCount: number;
  criticalCount: number;
}

export interface AlertItem {
  type: 'critical' | 'warning' | 'info';
  category: string;
  title: string;
  message: string;
  value: number;
  threshold?: number | string;
  recommendation: string;
  timestamp: string;
}

export interface RecommendedAction {
  key: string;
  title: string;
  detail: string;
}
