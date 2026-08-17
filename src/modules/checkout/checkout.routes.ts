import { Router } from 'express';
import { checkoutController } from './checkout.controller';
import { optionalAuth } from '../../common/middleware/authGuard';
import { validate } from '../../common/middleware/validate';
import { checkoutRateLimiter } from '../../common/middleware/rateLimiter';
import { createIntentSchema } from './checkout.dto';

const router = Router();

// The webhook route is intentionally NOT registered here — it needs the raw
// (unparsed) request body for Stripe signature verification and is mounted
// directly in app.ts BEFORE the global express.json() body parser.

router.post(
  '/intent',
  optionalAuth,
  checkoutRateLimiter,
  validate({ body: createIntentSchema }),
  checkoutController.createIntent,
);

export default router;
