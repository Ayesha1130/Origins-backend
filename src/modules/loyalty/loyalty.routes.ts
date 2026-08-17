import { Router } from 'express';
import { loyaltyController } from './loyalty.controller';
import { requireAuth } from '../../common/middleware/authGuard';

const router = Router();

router.use(requireAuth);

router.get('/summary', loyaltyController.getSummary);
router.get('/history', loyaltyController.getHistory);

export default router;
