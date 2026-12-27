import type { Request, Response } from 'express';
import * as repo from '../repositories/waterRepository';
import * as waterService from '../services/waterService';
import { OFFICIAL_LINKS } from '../config/officialLinks';
import { env } from '../config/env';
import { isDatabaseConfigured } from '../db/prisma';

export function getHealth(_req: Request, res: Response): void {
  const stats = repo.getLoadStats();
  res.json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    dataMode: isDatabaseConfigured() ? 'postgres' : 'readonly-csv',
    databaseConfigured: isDatabaseConfigured(),
    dataset: stats.dataset,
    loadedRecords: stats.acceptedRows,
    uploadEnabled: Boolean(env.ADMIN_UPLOAD_TOKEN || isDatabaseConfigured()),
  });
}

export function getMeta(_req: Request, res: Response): void {
  res.json({ success: true, ...waterService.getMeta() });
}

export function getOfficialResources(_req: Request, res: Response): void {
  res.json({
    success: true,
    note: 'Direct links to verified public portals. Jal-Rakshya does not generate government advisories.',
    links: OFFICIAL_LINKS,
  });
}
