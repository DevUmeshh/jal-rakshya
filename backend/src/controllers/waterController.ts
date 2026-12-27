import type { Request, Response, NextFunction } from 'express';
import * as waterService from '../services/waterService';
import {
  compareQuerySchema,
  predictionsQuerySchema,
  priorityQuerySchema,
} from '../validators/waterSchema';
import { AppError } from '../middleware/errorHandler';

export function getAllOverview(_req: Request, res: Response): void {
  const data = waterService.getOverviewData();
  res.json({ success: true, data, count: data.length });
}

export function getDistrictStats(_req: Request, res: Response): void {
  res.json({ success: true, stats: waterService.getDistrictStats() });
}

export function getDistrictAlerts(_req: Request, res: Response): void {
  const { alerts, summary } = waterService.getDistrictAlerts();
  res.json({ success: true, alerts, count: alerts.length, summary });
}

export function getRankings(_req: Request, res: Response): void {
  const rankings = waterService.getRankings();
  res.json({ success: true, rankings, count: rankings.length });
}

export function getPriorityList(req: Request, res: Response, next: NextFunction): void {
  const parsed = priorityQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    next(
      new AppError(400, 'INVALID_QUERY', 'Invalid priority filter parameters', parsed.error.issues)
    );
    return;
  }
  res.json({ success: true, ...waterService.getPriorityList(parsed.data) });
}

export function compareLocations(req: Request, res: Response, next: NextFunction): void {
  const parsed = compareQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    next(
      new AppError(400, 'INVALID_QUERY', 'Invalid compare query parameters', parsed.error.issues)
    );
    return;
  }
  const { location, loc1, loc2, nearbyLimit } = parsed.data;

  if (location) {
    const comparison = waterService.getCompareWithDistrictAndNearby(location, nearbyLimit);
    if (!comparison) {
      next(new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${location}`));
      return;
    }
    res.json({ success: true, mode: 'district-and-nearby', comparison });
    return;
  }

  if (!loc1 || !loc2) {
    next(
      new AppError(
        400,
        'INVALID_QUERY',
        'Provide either ?location=X or both ?loc1=X&loc2=Y query parameters'
      )
    );
    return;
  }

  res.json({
    success: true,
    mode: 'pair',
    comparison: waterService.getComparePair(loc1, loc2),
  });
}

export function getSearchSuggestions(req: Request, res: Response): void {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  res.json({ success: true, suggestions: waterService.getSearchSuggestions(q) });
}

export function getWaterDataByLocation(req: Request, res: Response, next: NextFunction): void {
  const data = waterService.getWaterByLocation(String(req.params.location));
  if (!data.length) {
    next(
      new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`)
    );
    return;
  }
  res.json({ success: true, data, count: data.length, hasMultiYearHistory: data.length >= 2 });
}

export function getLatestData(req: Request, res: Response, next: NextFunction): void {
  const data = waterService.getLatestByLocation(String(req.params.location));
  if (!data) {
    next(
      new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`)
    );
    return;
  }
  res.json({ success: true, data });
}

export function getAlerts(req: Request, res: Response, next: NextFunction): void {
  const alerts = waterService.getStationAlerts(String(req.params.location));
  if (alerts === null) {
    next(
      new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`)
    );
    return;
  }
  res.json({ success: true, alerts, count: alerts.length });
}

export function getPredictions(req: Request, res: Response, next: NextFunction): void {
  const parsed = predictionsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    next(
      new AppError(
        400,
        'INVALID_QUERY',
        'Query parameter "years" must be an integer between 1 and 5',
        parsed.error.issues
      )
    );
    return;
  }
  const result = waterService.getStationPredictions(
    String(req.params.location),
    parsed.data.years
  );
  if (result === null) {
    next(
      new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`)
    );
    return;
  }
  res.json({ success: true, ...result });
}

export function getLocationSummary(req: Request, res: Response, next: NextFunction): void {
  const summary = waterService.getLocationSummary(String(req.params.location));
  if (!summary) {
    next(
      new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`)
    );
    return;
  }
  res.json({ success: true, summary });
}

export function getYearlyChanges(req: Request, res: Response, next: NextFunction): void {
  const existing = waterService.getLatestByLocation(String(req.params.location));
  if (!existing) {
    next(
      new AppError(404, 'LOCATION_NOT_FOUND', `No data found for location: ${req.params.location}`)
    );
    return;
  }
  const result = waterService.getYearlyChanges(String(req.params.location));
  res.json({ success: true, ...result, count: result.changes.length });
}
