import type { Request, Response, NextFunction } from 'express';
import * as repo from '../repositories/waterRepository';
import * as waterService from '../services/waterService';
import { paginationQuerySchema, nearbyQuerySchema } from '../validators/waterSchema';
import { AppError } from '../middleware/errorHandler';

export function getAllLocations(req: Request, res: Response, next: NextFunction): void {
  const parsed = paginationQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    next(new AppError(400, 'INVALID_QUERY', 'Invalid pagination or search query', parsed.error.issues));
    return;
  }
  const { search, page, limit } = parsed.data;
  const all = repo.getAllLocations(search);
  const start = (page - 1) * limit;
  const paginated = all.slice(start, start + limit);

  res.json({
    success: true,
    data: paginated,
    pagination: {
      page,
      limit,
      total: all.length,
      pages: Math.max(1, Math.ceil(all.length / limit)),
    },
  });
}

export function getNearbyLocations(req: Request, res: Response, next: NextFunction): void {
  const parsed = nearbyQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    next(
      new AppError(
        400,
        'INVALID_COORDINATES',
        'Valid lat (-90..90) and lng (-180..180) are required',
        parsed.error.issues
      )
    );
    return;
  }
  const { lat, lng, limit } = parsed.data;
  const stations = waterService.getNearbyStations(lat, lng, limit);
  res.json({
    success: true,
    query: { lat, lng, limit },
    data: stations,
    count: stations.length,
  });
}

export function getLocationByName(req: Request, res: Response, next: NextFunction): void {
  const location = repo.findLocation(String(req.params.name));
  if (!location) {
    next(new AppError(404, 'LOCATION_NOT_FOUND', `Location not found: ${req.params.name}`));
    return;
  }
  res.json({ success: true, data: location });
}
