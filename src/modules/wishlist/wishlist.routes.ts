import { Router } from 'express';
import { wishlistController } from './wishlist.controller';
import { requireAuth } from '../../common/middleware/authGuard';
import { validate } from '../../common/middleware/validate';
import { addWishlistItemSchema, productIdParamSchema } from './wishlist.dto';

const router = Router();

router.use(requireAuth);

router.get('/', wishlistController.list);
router.post('/', validate({ body: addWishlistItemSchema }), wishlistController.add);
router.delete('/:productId', validate({ params: productIdParamSchema }), wishlistController.remove);

export default router;
