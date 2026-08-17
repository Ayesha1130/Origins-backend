import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes';
import usersRoutes from '../modules/users/users.routes';
import catalogRoutes from '../modules/catalog/catalog.routes';
import cartRoutes from '../modules/cart/cart.routes';
import checkoutRoutes from '../modules/checkout/checkout.routes';
import ordersRoutes from '../modules/orders/orders.routes';
import wishlistRoutes from '../modules/wishlist/wishlist.routes';
import loyaltyRoutes from '../modules/loyalty/loyalty.routes';
import adminRoutes from '../modules/admin/admin.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/', catalogRoutes); // /collections, /categories, /products, /search, /recently-viewed
router.use('/cart', cartRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/orders', ordersRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/loyalty', loyaltyRoutes);
router.use('/admin', adminRoutes);

export default router;
