import { Router } from 'express';
import { cartController } from './cart.controller';
import { optionalAuth } from '../../common/middleware/authGuard';
import { validate } from '../../common/middleware/validate';
import { generalWriteLimiter } from '../../common/middleware/rateLimiter';
import { addCartItemSchema, cartItemParamSchema, updateCartItemSchema } from './cart.dto';

const router = Router();

router.use(optionalAuth);

router.get('/', cartController.getCart);
router.post('/items', generalWriteLimiter, validate({ body: addCartItemSchema }), cartController.addItem);
router.patch(
  '/items/:id',
  generalWriteLimiter,
  validate({ params: cartItemParamSchema, body: updateCartItemSchema }),
  cartController.updateItem,
);
router.delete('/items/:id', validate({ params: cartItemParamSchema }), cartController.removeItem);

export default router;
