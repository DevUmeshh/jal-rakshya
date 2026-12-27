import axios from 'axios';
import type {
  AlertItem,
  CompareResponse,
  DistrictStats,
  LocationItem,
  MetaResponse,
  OfficialLink,
  PriorityItem,
  StationOverview,
  StationSummary,
  StatusSummary,
} from '../types/api';

const baseURL = import.meta.env.VITE_API_URL || '/api/v1';

const client = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message =
      err.response?.data?.error?.message ||
      err.response?.data?.message ||
      err.message ||
      'Request failed';
    return Promise.reject(new Error(message));
  }
);

export const api = {
  getLocations: (search = '', limit = 500) =>
    client.get<never, { success: true; data: LocationItem[]; pagination: { total: number } }>(
      '/locations',
      { params: { search, limit } }
    ),

  getNearby: (lat: number, lng: number, limit = 5) =>
    client.get<never, { success: true; data: StationOverview[]; count: number }>(
      '/locations/nearby',
      { params: { lat, lng, limit } }
    ),

  getOverview: () =>
    client.get<never, { success: true; data: StationOverview[]; count: number }>(
      '/water/overview/all'
    ),

  getDistrictStats: () =>
    client.get<never, { success: true; stats: DistrictStats }>('/water/stats/district'),

  getDistrictAlerts: () =>
    client.get<never, { success: true; alerts: AlertItem[]; summary: StatusSummary }>(
      '/water/district-alerts'
    ),

  getStationSummary: (location: string) =>
    client.get<never, { success: true; summary: StationSummary }>(
      `/water/${encodeURIComponent(location)}/summary`
    ),

  getStationRecords: (location: string) =>
    client.get<never, { success: true; data: StationOverview[]; count: number }>(
      `/water/${encodeURIComponent(location)}`
    ),

  getPredictions: (location: string) =>
    client.get<
      never,
      {
        success: true;
        available: boolean;
        reason: string | null;
        predictions: Array<{ year: number; groundwaterLevel: number }>;
      }
    >(`/water/${encodeURIComponent(location)}/predictions`),

  getPriority: (params: Record<string, string | number | undefined>) =>
    client.get<
      never,
      {
        success: true;
        items: PriorityItem[];
        summary: StatusSummary;
        pagination: { page: number; limit: number; total: number; pages: number };
      }
    >('/water/priority', { params }),

  getCompare: (location: string, nearbyLimit = 4) =>
    client.get<never, { success: true; comparison: CompareResponse }>('/water/compare', {
      params: { location, nearbyLimit },
    }),

  getOfficialLinks: () =>
    client.get<never, { success: true; links: OfficialLink[] }>('/resources/official'),

  getMeta: () => client.get<never, { success: true } & MetaResponse>('/meta'),
};
