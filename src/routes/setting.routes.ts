import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { SettingController } from '../controllers/setting.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorizeRoles } from '../middlewares/role.middleware';

const router = Router();
const controller = new SettingController();
const adminOnly = [authenticate, authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN)];

router.get('/', controller.getPublicSettings.bind(controller));
router.patch('/', ...adminOnly, controller.updateSettings.bind(controller));

router.get('/zones', controller.getPublicZones.bind(controller));
router.get('/admin/zones', ...adminOnly, controller.adminGetZones.bind(controller));
router.post('/admin/zones', ...adminOnly, controller.createZone.bind(controller));
router.patch('/admin/zones/:id', ...adminOnly, controller.updateZone.bind(controller));

export default router;