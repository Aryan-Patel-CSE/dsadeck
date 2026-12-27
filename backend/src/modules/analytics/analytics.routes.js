import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { getHeatmap, getSummary } from './analytics.controller.js';

const router = Router();

router.use(authenticate);

router.get('/heatmap', getHeatmap);
router.get('/summary', getSummary);

export default router;
