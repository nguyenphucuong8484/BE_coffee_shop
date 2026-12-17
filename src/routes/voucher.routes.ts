import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { VoucherController } from '../controllers/voucher.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorizeRoles } from '../middlewares/role.middleware';

const router = Router();
const controller = new VoucherController();
const adminOnly = [authenticate, authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN)];

router.get('/', controller.getPublicVouchers.bind(controller));
router.post('/preview', authenticate, controller.previewVoucher.bind(controller));

router.get('/admin', ...adminOnly, controller.adminGetVouchers.bind(controller));
router.post('/admin', ...adminOnly, controller.createVoucher.bind(controller));
router.patch('/admin/:id', ...adminOnly, controller.updateVoucher.bind(controller));
router.delete('/admin/:id', ...adminOnly, controller.deleteVoucher.bind(controller));
export default router;