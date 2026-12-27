import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { updateProgress } from './progress.controller.js';
import { updateProgressSchema } from './progress.schema.js';

const router = Router();

router.use(authenticate);

router.patch('/:questionId', validate(updateProgressSchema), updateProgress);

export default router;
