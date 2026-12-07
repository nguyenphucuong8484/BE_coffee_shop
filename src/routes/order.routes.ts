import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { OrderController } from '../controllers/order.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorizeRoles } from '../middlewares/role.middleware';

const router = Router();
const controller = new OrderController();
const adminOnly = [authenticate, authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN)];

// Admin endpoints đặt trước /:id để không bị đè param
router.get('/admin/all', ...adminOnly, controller.adminGetOrders.bind(controller));
router.patch('/admin/:id/verify-payment', ...adminOnly, controller.verifyPayment.bind(controller));
router.patch('/admin/:id/status', ...adminOnly, controller.updateStatus.bind(controller));
router.post('/admin/:id/replacement', ...adminOnly, controller.createReplacement.bind(controller));

// Customer endpoints
router.post('/', authenticate, controller.createOrder.bind(controller));
router.get('/my', authenticate, controller.getMyOrders.bind(controller));
router.get('/:id', authenticate, controller.getOrderDetail.bind(controller));
router.patch('/:id/submit-payment', authenticate, controller.submitPayment.bind(controller));
router.patch('/:id/cancel', authenticate, controller.cancelOrder.bind(controller));

export default router;