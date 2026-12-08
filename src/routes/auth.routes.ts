import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorizeRoles } from '../middlewares/role.middleware';

const router = Router();
const controller = new AuthController();

// Public Auth
router.post('/register', controller.register.bind(controller));
router.post('/login', controller.login.bind(controller));
router.post('/google', controller.googleLogin.bind(controller));
router.post('/refresh-token', controller.refresh.bind(controller));
router.post('/logout', controller.logout.bind(controller));
router.post('/forgot-password', controller.forgotPassword.bind(controller));
router.post('/reset-password', controller.resetPassword.bind(controller));

// Authenticated User
router.post('/logout-all', authenticate, controller.logoutAll.bind(controller));
router.get('/me', authenticate, controller.getMe.bind(controller));
router.patch('/me', authenticate, controller.updateMe.bind(controller));
router.post('/change-password', authenticate, controller.changePassword.bind(controller));

// Admin / Super Admin
router.get(
  '/admin/customers',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  controller.listCustomers.bind(controller)
);
router.patch(
  '/admin/users/:id/block',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  controller.toggleBlockUser.bind(controller)
);
router.patch(
  '/admin/users/:id/role',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN),
  controller.updateUserRole.bind(controller)
);

export default router;