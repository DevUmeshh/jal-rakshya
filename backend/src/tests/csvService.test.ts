import { describe, it, expect } from 'vitest';
import { parseCsvBuffer } from '../services/csvService';

const HEADER = [
  'Location',
  'Year',
  'Consumption (Ml)',
  'Per Capita Water Usage (l/d)',
  'Agricultural Water Usage (Ml)',
  'Industrial Water Usage (Ml)',
  'Household Water Usage (Ml)',
  'Rainfall (mm)',
  'Groundwater Depletion Rate (%)',
  'Water Scarcity Level',
  'pH',
  'Groundwater Level (m)',
  'Latitude',
  'Longitude',
].join(',');

describe('csvService.parseCsvBuffer', () => {
  it('separates valid rows from invalid rows with exact CSV line numbers', async () => {
    const csvText = [
      HEADER,
      'Abhona,2021,350,120,200,50,100,810,3.5,Moderate,7.2,9.5,20.49,73.92',
      'BadDepth,2021,350,120,200,50,100,810,3.5,Moderate,7.2,-999,20.49,73.92',
      'ValidTwo,2020,200,100,100,40,60,920,1.8,Low,7.0,7.1,20.1,73.8',
      ',2021,150,90,90,20,40,700,4.0,High,16,-5,20.0,73.7',
    ].join('\n');

    const result = await parseCsvBuffer(Buffer.from(csvText, 'utf8'), 'unit-test.csv');
    expect(result.totalRows).toBe(4);
    expect(result.valid).toHaveLength(2);
    expect(result.rejected).toHaveLength(2);
    expect(result.valid[0].location).toBe('Abhona');
    expect(result.valid[0].source).toBe('unit-test.csv');
    expect(result.valid[0].isDemoSnapshot).toBe(true);
    expect(result.rejected[0].row).toBe(3);
    expect(result.rejected[1].row).toBe(5);
  });

  it('returns empty results for a header-only CSV', async () => {
    const result = await parseCsvBuffer(Buffer.from(`${HEADER}\n`, 'utf8'));
    expect(result.totalRows).toBe(0);
    expect(result.valid).toEqual([]);
    expect(result.rejected).toEqual([]);
  });
});
