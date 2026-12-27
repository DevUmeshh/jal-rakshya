const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/waterController');

// Static paths MUST precede /:location
router.get('/overview/all', ctrl.getAllOverview);
router.get('/stats/district', ctrl.getDistrictStats);
router.get('/district-alerts', ctrl.getDistrictAlerts);
router.get('/rankings', ctrl.getRankings);
router.get('/priority', ctrl.getPriorityList);
router.get('/compare', ctrl.compareLocations);
router.get('/search-suggestions', ctrl.getSearchSuggestions);
router.get('/heatmap-data', ctrl.getHeatmapData);

// Location-specific paths
router.get('/:location', ctrl.getWaterDataByLocation);
router.get('/:location/latest', ctrl.getLatestData);
router.get('/:location/alerts', ctrl.getAlerts);
router.get('/:location/predictions', ctrl.getPredictions);
router.get('/:location/summary', ctrl.getLocationSummary);
router.get('/:location/yearly-changes', ctrl.getYearlyChanges);

module.exports = router;
