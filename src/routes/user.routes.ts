import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { authenticate } from '../middlewares/auth.middleware';
import { authorizeRoles } from '../middlewares/role.middleware';
import * as userService from '../services/user.service';

const router = Router();

// GET /api/users/admin
router.get(
  '/admin',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const { q, role, isBlocked, page, limit } = req.query;
      const result = await userService.getAllUsers({
        q: q as string | undefined,
        role: role as UserRole | undefined,
        isBlocked: isBlocked === 'true' ? true : isBlocked === 'false' ? false : undefined,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
      });
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/users/admin/:id/role
router.patch(
  '/admin/:id/role',
  authenticate,
  authorizeRoles(UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const actorId = req.user!.userId;
      const { role } = req.body;
      const result = await userService.updateUserRole(actorId, String(req.params.id), role);
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/users/admin/:id/block
router.patch(
  '/admin/:id/block',
  authenticate,
  authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  async (req, res, next) => {
    try {
      const { userId, role } = req.user!;
      const { isBlocked, blockedReason } = req.body;
      const result = await userService.updateUserBlockStatus(
        userId,
        role,
        String(req.params.id),
        Boolean(isBlocked),
        blockedReason
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

export default router;