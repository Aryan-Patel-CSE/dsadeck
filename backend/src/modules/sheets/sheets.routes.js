import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { getSheetBySlug, listSheets } from './sheets.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', listSheets);
router.get('/:slug', getSheetBySlug);

export default router;
