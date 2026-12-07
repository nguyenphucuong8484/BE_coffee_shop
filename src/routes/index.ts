import { Router } from 'express';
import authRoutes from './auth.routes';
import drinkRoutes from './drink.routes';
import settingRoutes from './setting.routes';
import voucherRoutes from './voucher.routes';
import orderRoutes from './order.routes';
import reviewRoutes from './review.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/menu', drinkRoutes);
router.use('/settings', settingRoutes);
router.use('/vouchers', voucherRoutes);
router.use('/orders', orderRoutes);
router.use('/reviews', reviewRoutes);

export default router;