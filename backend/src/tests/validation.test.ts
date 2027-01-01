import { describe, it, expect } from 'vitest';
import { validateCsvRow } from '../validators/waterSchema';

const baseRow = {
  Location: 'Abhona',
  Year: '2021',
  'Consumption (Ml)': '350',
  'Per Capita Water Usage (l/d)': '120',
  'Agricultural Water Usage (Ml)': '200',
  'Industrial Water Usage (Ml)': '50',
  'Household Water Usage (Ml)': '100',
  'Rainfall (mm)': '810',
  'Groundwater Depletion Rate (%)': '3.5',
  'Water Scarcity Level': 'Moderate',
  pH: '7.2',
  'Groundwater Level (m)': '9.5',
  Latitude: '20.49',
  Longitude: '73.92',
};

describe('validateCsvRow edge cases', () => {
  it('accepts a valid row with optional coords omitted', () => {
    const res = validateCsvRow({ ...baseRow, Latitude: '', Longitude: '' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.latitude).toBeNull();
      expect(res.data.longitude).toBeNull();
      expect(res.data.year).toBe(2021);
    }
  });

  it('rejects out-of-range pH, non-integer year, and negative rainfall', () => {
    expect(validateCsvRow({ ...baseRow, pH: '15' }).ok).toBe(false);
    expect(validateCsvRow({ ...baseRow, pH: '-1' }).ok).toBe(false);
    expect(validateCsvRow({ ...baseRow, Year: '2021.5' }).ok).toBe(false);
    expect(validateCsvRow({ ...baseRow, 'Rainfall (mm)': '-20' }).ok).toBe(false);
  });

  it('rejects unknown scarcity enum and blank location', () => {
    expect(validateCsvRow({ ...baseRow, 'Water Scarcity Level': 'Catastrophic' }).ok).toBe(false);
    expect(validateCsvRow({ ...baseRow, Location: '   ' }).ok).toBe(false);
  });

  it('rejects whitespace-only numeric strings and Infinity', () => {
    expect(validateCsvRow({ ...baseRow, 'Groundwater Level (m)': '   ' }).ok).toBe(false);
    expect(validateCsvRow({ ...baseRow, 'Groundwater Level (m)': 'Infinity' }).ok).toBe(false);
  });
});
