const waterService = require('../services/waterService');
const { priorityQuerySchema } = require('../validators/waterSchema');
const { AppError } = require('../middleware/errorHandler');

exports.getAllOverview = (_req, res) => {
  const data = waterService.getOverviewData();
  res.json({ success: true, data, count: data.length });
};

exports.getDistrictStats = (_req, res) => {
  const stats = waterService.getDistrictStats();
  res.json({ success: true, stats });
};

exports.getDistrictAlerts = (_req, res) => {
  const { alerts, summary } = waterService.getDistrictAlerts();
  res.json({ success: true, alerts, count: alerts.length, summary });
};

exports.getRankings = (_req, res) => {
  const rankings = waterService.getRankings();
  res.json({ success: true, rankings, count: rankings.length });
};

exports.getPriorityList = (req, res, next) => {
  const parsed = priorityQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return next(new AppError(400, 'INVALID_QUERY', 'Invalid priority filter parameters', parsed.error.issues));
  }
  const result = waterService.getPriorityList(parsed.data);
  res.json({ success: true, ...result });
};

exports.compareLocations = (req, res, next) => {
  const { location, loc1, loc2, nearbyLimit } = req.query;

  if (location) {
    const limit = Math.max(1, Math.min(10, Number(nearbyLimit) || 4));
    const comparison = waterService.getCompareWithDistrictAndNearby(String(location), limit);
    if (!comparison) {
      return next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${location}`));
    }
    return res.json({ success: true, mode: 'district-and-nearby', comparison });
  }

  if (!loc1 || !loc2) {
    return next(
      new AppError(400, 'INVALID_QUERY', 'Provide either ?location=X or both ?loc1=X&loc2=Y query parameters')
    );
  }

  const comparison = waterService.getComparePair(String(loc1), String(loc2));
  return res.json({ success: true, mode: 'pair', comparison });
};

exports.getSearchSuggestions = (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const suggestions = waterService.getSearchSuggestions(q);
  res.json({ success: true, suggestions });
};

exports.getHeatmapData = (_req, res) => {
  const data = waterService.getHeatmapData();
  res.json({ success: true, data, count: data.length });
};

exports.getWaterDataByLocation = (req, res, next) => {
  const data = waterService.getWaterByLocation(req.params.location);
  if (!data.length) {
    return next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`));
  }
  res.json({
    success: true,
    data,
    count: data.length,
    hasMultiYearHistory: data.length >= 2,
  });
};

exports.getLatestData = (req, res, next) => {
  const data = waterService.getLatestByLocation(req.params.location);
  if (!data) {
    return next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`));
  }
  res.json({ success: true, data });
};

exports.getAlerts = (req, res, next) => {
  const alerts = waterService.getStationAlerts(req.params.location);
  if (alerts === null) {
    return next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`));
  }
  res.json({ success: true, alerts, count: alerts.length });
};

exports.getPredictions = (req, res, next) => {
  const yearsAhead = Number(req.query.years) || 3;
  const result = waterService.getStationPredictions(req.params.location, yearsAhead);
  if (result === null) {
    return next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`));
  }
  res.json({ success: true, ...result });
};

exports.getLocationSummary = (req, res, next) => {
  const summary = waterService.getLocationSummary(req.params.location);
  if (!summary) {
    return next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`));
  }
  res.json({ success: true, summary });
};

exports.getYearlyChanges = (req, res, next) => {
  const existing = waterService.getLatestByLocation(req.params.location);
  if (!existing) {
    return next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`));
  }
  const result = waterService.getYearlyChanges(req.params.location);
  res.json({ success: true, ...result, count: result.changes.length });
};
