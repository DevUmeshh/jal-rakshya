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

function readCookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

const client = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const method = (config.method || 'get').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = readCookie('jr_csrf');
    if (csrf) {
      config.headers['X-CSRF-Token'] = csrf;
    }
  }
  return config;
});

client.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message =
      err.response?.data?.error?.message ||
      err.response?.data?.message ||
      err.message ||
      'Request failed';
    const custom = new Error(message) as Error & {
      code?: string;
      status?: number;
      report?: ImportReport;
    };
    custom.code = err.response?.data?.error?.code;
    custom.status = err.response?.status;
    custom.report = err.response?.data?.report;
    return Promise.reject(custom);
  }
);

export type UserRole = 'citizen' | 'officer' | 'admin';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface CitizenReport {
  id: string;
  villageName: string;
  depthMeters: number;
  observedDate: string;
  latitude: number | null;
  longitude: number | null;
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  officerNote: string;
  createdAt: string;
  reviewedAt: string | null;
  submittedBy?: { name: string; email: string };
  reviewedBy?: { name: string } | null;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: unknown;
  createdAt: string;
  actor?: { name: string; email: string; role: string } | null;
}

export interface ImportReport {
  batchId: string;
  totalRows: number;
  acceptedCount: number;
  rejectedCount: number;
  committed: boolean;
  errors: Array<{ row: number; errors: string[] }>;
}

export const api = {
  getHealth: () =>
    client.get<
      never,
      {
        success: true;
        status: string;
        dataMode: string;
        databaseConfigured: boolean;
        loadedRecords: number;
      }
    >('/health'),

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

  // Auth
  me: () => client.get<never, { success: true; user: AuthUser }>('/auth/me'),
  login: (email: string, password: string) =>
    client.post<never, { success: true; user: AuthUser; csrfToken: string }>('/auth/login', {
      email,
      password,
    }),
  register: (name: string, email: string, password: string) =>
    client.post<never, { success: true; user: AuthUser; csrfToken: string }>('/auth/register', {
      name,
      email,
      password,
    }),
  logout: () => client.post<never, { success: true }>('/auth/logout'),

  // Reports
  submitReport: (payload: {
    villageName: string;
    depthMeters: number;
    observedDate: string;
    latitude?: number;
    longitude?: number;
    notes?: string;
  }) => client.post<never, { success: true; report: CitizenReport }>('/reports', payload),
  getMyReports: () =>
    client.get<never, { success: true; reports: CitizenReport[] }>('/reports/mine'),
  getAllReports: (status?: string) =>
    client.get<never, { success: true; reports: CitizenReport[] }>('/reports', {
      params: status ? { status } : undefined,
    }),
  reviewReport: (id: string, status: 'approved' | 'rejected', officerNote: string) =>
    client.patch<never, { success: true; report: CitizenReport }>(`/reports/${id}/review`, {
      status,
      officerNote,
    }),

  // Admin
  getAuditLogs: () =>
    client.get<never, { success: true; logs: AuditLogEntry[] }>('/admin/audit-logs'),
  importCsv: (file: File) => {
    const fd = new FormData();
    fd.append('csvFile', file);
    return client.post<never, { success: boolean; message: string; report: ImportReport }>(
      '/admin/import-csv',
      fd,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
  },
};
