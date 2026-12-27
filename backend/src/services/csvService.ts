import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import csv from 'csv-parser';
import { validateCsvRow } from '../validators/waterSchema';
import type { RawWaterRecord } from '../types/water';

export interface CsvParseResult {
  valid: RawWaterRecord[];
  rejected: Array<{ row: number; errors: string[] }>;
  totalRows: number;
}

function parseStream(stream: NodeJS.ReadableStream, sourceName: string): Promise<CsvParseResult> {
  return new Promise((resolve, reject) => {
    const valid: RawWaterRecord[] = [];
    const rejected: Array<{ row: number; errors: string[] }> = [];
    let rowNumber = 1;

    stream
      .pipe(csv())
      .on('data', (rawRow: Record<string, unknown>) => {
        rowNumber += 1;
        const result = validateCsvRow(rawRow);
        if (result.ok) {
          valid.push({
            ...result.data,
            source: sourceName,
            isDemoSnapshot: true,
            lastUpdated: new Date().toISOString(),
          });
        } else {
          rejected.push({ row: rowNumber, errors: result.errors });
        }
      })
      .on('end', () => resolve({ valid, rejected, totalRows: valid.length + rejected.length }))
      .on('error', reject);
  });
}

export function parseCsvFile(filePath: string, sourceName?: string): Promise<CsvParseResult> {
  const fullPath = path.resolve(filePath);
  if (!fs.existsSync(fullPath)) {
    return Promise.reject(new Error(`CSV file not found: ${fullPath}`));
  }
  return parseStream(fs.createReadStream(fullPath), sourceName || path.basename(fullPath));
}

export function parseCsvBuffer(buffer: Buffer, sourceName = 'uploaded.csv'): Promise<CsvParseResult> {
  return parseStream(Readable.from(buffer), sourceName);
}
