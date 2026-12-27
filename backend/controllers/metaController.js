const repo = require('../repositories/waterRepository');
const waterService = require('../services/waterService');
const { OFFICIAL_LINKS } = require('../config/officialLinks');
const env = require('../config/env');

exports.getHealth = (_req, res) => {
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
};

exports.getMeta = (_req, res) => {
  res.json({ success: true, ...waterService.getMeta() });
};

exports.getOfficialResources = (_req, res) => {
  res.json({
    success: true,
    note: 'Curated links to official government portals. Jal-Rakshya does not generate or impersonate government updates.',
    links: OFFICIAL_LINKS,
  });
};
