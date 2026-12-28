import type { PublicThresholds, ScarcityLevel, WaterStatus } from '../../../shared/thresholds';

export interface LocationItem {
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
  distanceKm?: number;
}

export interface StatusSummary {
  totalLocations: number;
  safeCount: number;
  warningCount: number;
  criticalCount: number;
}

export interface DistrictStats extends StatusSummary {
  avgWaterScore: number;
  avgWaterLevel: number;
  avgRainfall: number;
  avgDepletion: number;
  avgPH: number;
  sectorTotals?: {
    agriculturalUsage: number;
    industrialUsage: number;
    householdUsage: number;
    totalConsumption: number;
    avgPerCapitaUsage: number;
  };
  thresholdBreakdown?: {
    deepWaterCount: number;
    highDepletionCount: number;
    lowRainfallCount: number;
    phOutOfRangeCount: number;
  };
  yearRange: { min: number; max: number } | null;
  trendAvailable: boolean;
  multiYearLocations: number;
  best5: Array<{ location: string; score: number; status: WaterStatus; year: number }>;
  worst5: Array<{ location: string; score: number; status: WaterStatus; year: number }>;
  dataMode: string;
  source: string;
  isDemoSnapshot: boolean;
}

export interface PriorityItem extends StationOverview {
  priorityRank: number;
  reasons: string[];
}

export interface RecommendedAction {
  key: string;
  title: string;
  detail: string;
}

export interface StationSummary {
  location: string;
  year: number;
  waterScore: number;
  status: WaterStatus;
  statusColor: string;
  groundwaterLevel: number;
  rainfall: number;
  depletionRate: number;
  ph: number;
  scarcityLevel: ScarcityLevel;
  consumption: number;
  perCapitaUsage: number;
  agriculturalUsage: number;
  industrialUsage: number;
  householdUsage: number;
  wqi: { index: string; value: number };
  depletionIndex: { index: string; value: number };
  sustainabilityScore: number;
  trendAvailable: boolean;
  trend: 'improving' | 'declining' | 'stable' | null;
  trendReason: string | null;
  alertCount: number;
  reasons: string[];
  reasonSummary: string;
  recommendedActions: RecommendedAction[];
  nearestStations: Array<{
    location: string;
    distanceKm: number;
    year: number;
    waterScore: number;
    status: WaterStatus;
  }>;
  plainAnswer: string;
  yearsAvailable: number[];
  source: string;
  isDemoSnapshot: boolean;
  coordinates: {
    latitude: number;
    longitude: number;
  };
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

export interface OfficialLink {
  id: string;
  name: string;
  category: string;
  url: string;
  description: string;
}

export interface DistrictAverage {
  totalLocations: number;
  waterScore: number;
  groundwaterLevel: number;
  rainfall: number;
  depletionRate: number;
  ph: number;
  consumption: number;
  perCapitaUsage: number;
}

export interface CompareResponse {
  location: StationOverview;
  coordinates: { latitude: number; longitude: number };
  districtAverage: DistrictAverage;
  nearby: StationOverview[];
}

export interface MetaResponse {
  dataset: {
    dataset: string;
    source: string;
    acceptedRows: number;
    rejectedRows: number;
    loadedAt: string | null;
    totalLocations: number;
    statusSummary: StatusSummary;
    yearsDistribution: Array<{ year: number; count: number }>;
    hasMultiYearSeries: boolean;
    disclaimer: string;
  };
  thresholds: PublicThresholds;
  officialLinks: OfficialLink[];
  limitations: string[];
  persistenceMode: string;
}
