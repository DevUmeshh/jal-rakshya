import { z } from 'zod';
import {
  VALIDATION_BOUNDS,
  VALID_SCARCITY_LEVELS,
  type ScarcityLevel,
} from '../../../shared/thresholds';

function parseStrictNumber(raw: unknown): number {
  if (raw === undefined || raw === null) return NaN;
  const trimmed = String(raw).trim();
  if (trimmed === '') return NaN;
  return Number(trimmed);
}

function boundedNumber(label: string, bounds: { min: number; max: number }) {
  return z.preprocess(
    parseStrictNumber,
    z
      .number({ message: `${label} must be a valid number` })
      .refine((v) => Number.isFinite(v), { message: `${label} must be finite` })
      .min(bounds.min, { message: `${label} must be >= ${bounds.min}` })
      .max(bounds.max, { message: `${label} must be <= ${bounds.max}` })
  );
}

function optionalBoundedNumber(label: string, bounds: { min: number; max: number }) {
  return z.preprocess((raw) => {
    if (raw === undefined || raw === null || String(raw).trim() === '') return null;
    return Number(String(raw).trim());
  }, z.number({ message: `${label} must be a valid number` }).refine((v) => Number.isFinite(v), { message: `${label} must be finite` }).min(bounds.min).max(bounds.max).nullable());
}

function optionalQueryNumber(label: string, bounds: { min: number; max: number }) {
  return z.preprocess(
    (v) => {
      if (v === undefined || v === null) return undefined;
      const trimmed = String(v).trim();
      if (trimmed === '') return undefined;
      return Number(trimmed);
    },
    z
      .number({ message: `${label} must be a valid number` })
      .refine((v) => Number.isFinite(v), { message: `${label} must be finite` })
      .min(bounds.min)
      .max(bounds.max)
      .optional()
  );
}

const scarcityTuple = VALID_SCARCITY_LEVELS as unknown as [ScarcityLevel, ...ScarcityLevel[]];

const rawCsvRowSchema = z.object({
  Location: z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() : ''),
    z.string().min(1, 'Location is required').max(120, 'Location name too long')
  ),
  Year: boundedNumber('Year', VALIDATION_BOUNDS.year).refine((v) => Number.isInteger(v), {
    message: 'Year must be a whole integer',
  }),
  'Consumption (Ml)': boundedNumber('Consumption (Ml)', VALIDATION_BOUNDS.consumption),
  'Per Capita Water Usage (l/d)': boundedNumber(
    'Per Capita Water Usage (l/d)',
    VALIDATION_BOUNDS.perCapitaUsage
  ),
  'Agricultural Water Usage (Ml)': boundedNumber(
    'Agricultural Water Usage (Ml)',
    VALIDATION_BOUNDS.agriculturalUsage
  ),
  'Industrial Water Usage (Ml)': boundedNumber(
    'Industrial Water Usage (Ml)',
    VALIDATION_BOUNDS.industrialUsage
  ),
  'Household Water Usage (Ml)': boundedNumber(
    'Household Water Usage (Ml)',
    VALIDATION_BOUNDS.householdUsage
  ),
  'Rainfall (mm)': boundedNumber('Rainfall (mm)', VALIDATION_BOUNDS.rainfall),
  'Groundwater Depletion Rate (%)': boundedNumber(
    'Groundwater Depletion Rate (%)',
    VALIDATION_BOUNDS.depletionRate
  ),
  'Water Scarcity Level': z.preprocess(
    (v) => (typeof v === 'string' ? v.trim() : ''),
    z.enum(scarcityTuple, {
      message: `Water Scarcity Level must be one of: ${VALID_SCARCITY_LEVELS.join(', ')}`,
    })
  ),
  pH: boundedNumber('pH', VALIDATION_BOUNDS.ph),
  'Groundwater Level (m)': boundedNumber(
    'Groundwater Level (m)',
    VALIDATION_BOUNDS.groundwaterLevel
  ),
  Latitude: optionalBoundedNumber('Latitude', VALIDATION_BOUNDS.latitude),
  Longitude: optionalBoundedNumber('Longitude', VALIDATION_BOUNDS.longitude),
});

export interface ValidatedWaterRow {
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
}

export type CsvRowValidationResult =
  | { ok: true; data: ValidatedWaterRow }
  | { ok: false; errors: string[] };

export function validateCsvRow(rawRow: Record<string, unknown>): CsvRowValidationResult {
  const parsed = rawCsvRowSchema.safeParse(rawRow);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join('.') || 'row'}: ${i.message}`),
    };
  }
  const v = parsed.data;
  return {
    ok: true,
    data: {
      location: v.Location,
      year: v.Year,
      consumption: v['Consumption (Ml)'],
      perCapitaUsage: v['Per Capita Water Usage (l/d)'],
      agriculturalUsage: v['Agricultural Water Usage (Ml)'],
      industrialUsage: v['Industrial Water Usage (Ml)'],
      householdUsage: v['Household Water Usage (Ml)'],
      rainfall: v['Rainfall (mm)'],
      depletionRate: v['Groundwater Depletion Rate (%)'],
      scarcityLevel: v['Water Scarcity Level'],
      ph: v.pH,
      groundwaterLevel: v['Groundwater Level (m)'],
      latitude: v.Latitude,
      longitude: v.Longitude,
    },
  };
}

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});

export const priorityQuerySchema = z.object({
  status: z.enum(['Safe', 'Warning', 'Critical', '']).optional().default(''),
  scarcity: z.enum(['', 'Low', 'Moderate', 'High', 'Severe', 'Extreme']).optional().default(''),
  search: z.string().max(100).optional().default(''),
  minDepletion: optionalQueryNumber('minDepletion', { min: 0, max: 100 }),
  minDepth: optionalQueryNumber('minDepth', { min: 0, max: 300 }),
  sort: z
    .enum(['score_asc', 'score_desc', 'depth_desc', 'depletion_desc', 'rainfall_asc'])
    .optional()
    .default('score_asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(50),
});

export const paginationQuerySchema = z.object({
  search: z.string().max(100).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export const compareQuerySchema = z.object({
  location: z.string().trim().min(1).max(120).optional(),
  loc1: z.string().trim().min(1).max(120).optional(),
  loc2: z.string().trim().min(1).max(120).optional(),
  nearbyLimit: z.coerce.number().int().min(1).max(10).default(4),
});

export const predictionsQuerySchema = z.object({
  years: z.coerce.number().int().min(1).max(5).default(3),
});
