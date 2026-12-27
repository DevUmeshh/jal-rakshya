import { Router } from 'express';
import * as ctrl from '../controllers/locationController';

const router = Router();
router.get('/', ctrl.getAllLocations);
router.get('/nearby', ctrl.getNearbyLocations);
router.get('/:name', ctrl.getLocationByName);

export default router;
