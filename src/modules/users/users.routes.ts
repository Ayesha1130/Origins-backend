import { Router } from 'express';
import { usersController } from './users.controller';
import { requireAuth } from '../../common/middleware/authGuard';
import { validate } from '../../common/middleware/validate';
import { createAddressSchema, idParamSchema, updateAddressSchema, updateProfileSchema } from './users.dto';

const router = Router();

router.use(requireAuth);

router.get('/me', usersController.getProfile);
router.patch('/me', validate({ body: updateProfileSchema }), usersController.updateProfile);

router.get('/me/addresses', usersController.listAddresses);
router.post('/me/addresses', validate({ body: createAddressSchema }), usersController.createAddress);
router.patch(
  '/me/addresses/:id',
  validate({ params: idParamSchema, body: updateAddressSchema }),
  usersController.updateAddress,
);
router.delete('/me/addresses/:id', validate({ params: idParamSchema }), usersController.deleteAddress);

export default router;
