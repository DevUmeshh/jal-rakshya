import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { DEFAULT_COORDS } from '../../shared/thresholds';
import { env, resolveDefaultCsvPath } from '../src/config/env';
import { parseCsvFile } from '../src/services/csvService';

const prisma = new PrismaClient();

async function seed() {
  const csvPath = resolveDefaultCsvPath();
  const { valid, rejected, totalRows } = await parseCsvFile(csvPath, env.DATASET_SOURCE);
  console.log(`Parsed ${totalRows} row(s): ${valid.length} valid, ${rejected.length} rejected`);

  let locationCount = 0;
  let readingCount = 0;

  for (const row of valid) {
    const hasCoords =
      row.latitude !== null &&
      row.longitude !== null &&
      Number.isFinite(row.latitude) &&
      Number.isFinite(row.longitude);

    const loc = await prisma.location.upsert({
      where: { name: row.location },
      update: {
        latitude: hasCoords && row.latitude !== null ? row.latitude : DEFAULT_COORDS.latitude,
        longitude: hasCoords && row.longitude !== null ? row.longitude : DEFAULT_COORDS.longitude,
        hasVerifiedCoords: hasCoords,
      },
      create: {
        name: row.location,
        latitude: hasCoords && row.latitude !== null ? row.latitude : DEFAULT_COORDS.latitude,
        longitude: hasCoords && row.longitude !== null ? row.longitude : DEFAULT_COORDS.longitude,
        hasVerifiedCoords: hasCoords,
        district: 'Nashik',
        state: 'Maharashtra',
      },
    });
    locationCount += 1;

    await prisma.waterReading.upsert({
      where: { locationId_year: { locationId: loc.id, year: row.year } },
      update: {
        consumption: row.consumption,
        perCapitaUsage: row.perCapitaUsage,
        agriculturalUsage: row.agriculturalUsage,
        industrialUsage: row.industrialUsage,
        householdUsage: row.householdUsage,
        rainfall: row.rainfall,
        depletionRate: row.depletionRate,
        scarcityLevel: row.scarcityLevel,
        ph: row.ph,
        groundwaterLevel: row.groundwaterLevel,
        source: row.source,
        isDemoSnapshot: true,
      },
      create: {
        locationId: loc.id,
        year: row.year,
        consumption: row.consumption,
        perCapitaUsage: row.perCapitaUsage,
        agriculturalUsage: row.agriculturalUsage,
        industrialUsage: row.industrialUsage,
        householdUsage: row.householdUsage,
        rainfall: row.rainfall,
        depletionRate: row.depletionRate,
        scarcityLevel: row.scarcityLevel,
        ph: row.ph,
        groundwaterLevel: row.groundwaterLevel,
        source: row.source,
        isDemoSnapshot: true,
      },
    });
    readingCount += 1;
  }

  console.log(`Seed complete: ${locationCount} location upsert(s), ${readingCount} reading(s).`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
