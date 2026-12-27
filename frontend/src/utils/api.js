import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message =
      err.response?.data?.error?.message ||
      err.response?.data?.message ||
      err.message ||
      'Network Error';
    return Promise.reject(new Error(message));
  }
);

// ---- System / Metadata ----
export const fetchHealth = () => api.get('/health');
export const fetchMeta = () => api.get('/meta');
export const fetchOfficialResources = () => api.get('/resources/official');

// ---- Location APIs ----
export const fetchLocations = (search = '', page = 1, limit = 500) =>
  api.get('/locations', { params: { search, page, limit } });

export const fetchLocationByName = (name) =>
  api.get(`/locations/${encodeURIComponent(name)}`);

export const fetchNearbyLocations = (lat, lng, limit = 5) =>
  api.get('/locations/nearby', { params: { lat, lng, limit } });

// ---- Water Data APIs ----
export const fetchWaterData = (location) =>
  api.get(`/water/${encodeURIComponent(location)}`);

export const fetchLatestData = (location) =>
  api.get(`/water/${encodeURIComponent(location)}/latest`);

export const fetchAlerts = (location) =>
  api.get(`/water/${encodeURIComponent(location)}/alerts`);

export const fetchPredictions = (location, years = 3) =>
  api.get(`/water/${encodeURIComponent(location)}/predictions`, { params: { years } });

export const fetchAllOverview = () => api.get('/water/overview/all');
export const fetchDistrictStats = () => api.get('/water/stats/district');
export const fetchDistrictAlerts = () => api.get('/water/district-alerts');
export const fetchRankings = () => api.get('/water/rankings');

export const fetchPriorityList = (params = {}) =>
  api.get('/water/priority', { params });

export const compareLocations = (loc1, loc2) =>
  api.get('/water/compare', { params: { loc1, loc2 } });

export const fetchCompareDistrictNearby = (location, nearbyLimit = 4) =>
  api.get('/water/compare', { params: { location, nearbyLimit } });

export const fetchLocationSummary = (location) =>
  api.get(`/water/${encodeURIComponent(location)}/summary`);

export const fetchYearlyChanges = (location) =>
  api.get(`/water/${encodeURIComponent(location)}/yearly-changes`);

export const fetchSearchSuggestions = (q) =>
  api.get('/water/search-suggestions', { params: { q } });

export const fetchHeatmapData = () => api.get('/water/heatmap-data');

export default api;
