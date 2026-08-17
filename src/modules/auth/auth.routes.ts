import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../common/middleware/validate';
import { authRateLimiter } from '../../common/middleware/rateLimiter';
import {
  loginSchema,
  registerSchema,
  requestPasswordResetSchema,
  resetPasswordSchema,
} from './auth.dto';

const router = Router();

router.post('/register', authRateLimiter, validate({ body: registerSchema }), authController.register);
router.post('/login', authRateLimiter, validate({ body: loginSchema }), authController.login);
router.post('/refresh', authRateLimiter, authController.refresh);
router.post('/logout', authController.logout);
router.post(
  '/password-reset/request',
  authRateLimiter,
  validate({ body: requestPasswordResetSchema }),
  authController.requestPasswordReset,
);
router.post(
  '/password-reset/confirm',
  authRateLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword,
);

export default router;
