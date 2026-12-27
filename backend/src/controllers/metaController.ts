import type { Request, Response } from 'express';
import * as repo from '../repositories/waterRepository';
import * as waterService from '../services/waterService';
import { OFFICIAL_LINKS } from '../config/officialLinks';
import { env } from '../config/env';

export function getHealth(_req: Request, res: Response): void {
  const stats = repo.getLoadStats();
  res.json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    dataMode: 'readonly-csv',
    dataset: stats.dataset,
    loadedRecords: stats.acceptedRows,
    uploadEnabled: Boolean(env.ADMIN_UPLOAD_TOKEN),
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
