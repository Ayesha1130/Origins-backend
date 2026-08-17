import { Router } from 'express';
import { ordersController } from './orders.controller';
import { requireAuth } from '../../common/middleware/authGuard';
import { validate } from '../../common/middleware/validate';
import { idParamSchema, listOrdersQuerySchema } from './orders.dto';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: listOrdersQuerySchema }), ordersController.listMyOrders);
router.get('/:id', validate({ params: idParamSchema }), ordersController.getMyOrder);

export default router;
