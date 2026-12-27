import { Router } from 'express';
import * as ctrl from '../controllers/waterController';

const router = Router();

router.get('/overview/all', ctrl.getAllOverview);
router.get('/stats/district', ctrl.getDistrictStats);
router.get('/district-alerts', ctrl.getDistrictAlerts);
router.get('/rankings', ctrl.getRankings);
router.get('/priority', ctrl.getPriorityList);
router.get('/compare', ctrl.compareLocations);
router.get('/search-suggestions', ctrl.getSearchSuggestions);

router.get('/:location', ctrl.getWaterDataByLocation);
router.get('/:location/latest', ctrl.getLatestData);
router.get('/:location/alerts', ctrl.getAlerts);
router.get('/:location/predictions', ctrl.getPredictions);
router.get('/:location/summary', ctrl.getLocationSummary);
router.get('/:location/yearly-changes', ctrl.getYearlyChanges);

export default router;
