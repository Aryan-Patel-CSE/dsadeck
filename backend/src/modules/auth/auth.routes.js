import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  forgotPassword,
  googleAuth,
  login,
  logout,
  me,
  refresh,
  register,
  resetPassword,
} from './auth.controller.js';
import {
  forgotPasswordSchema,
  googleAuthSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from './auth.schema.js';

const router = Router();

const strictAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please try again in 15 minutes.',
  },
});

router.post('/register', strictAuthLimiter, validate(registerSchema), register);
router.post('/login', strictAuthLimiter, validate(loginSchema), login);
router.post('/google', strictAuthLimiter, validate(googleAuthSchema), googleAuth);
router.post('/forgot-password', strictAuthLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', strictAuthLimiter, validate(resetPasswordSchema), resetPassword);
router.post('/refresh', validate(refreshSchema), refresh);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, me);

export default router;
