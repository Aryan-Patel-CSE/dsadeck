import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { linkLeetCode, syncLeetCode, unlinkLeetCode } from './integrations.controller.js';
import { linkLeetCodeSchema } from './integrations.schema.js';

const router = Router();

router.patch('/leetcode', authenticate, validate(linkLeetCodeSchema), linkLeetCode);
router.delete('/leetcode', authenticate, unlinkLeetCode);
router.post('/leetcode/sync', authenticate, syncLeetCode);

export default router;
