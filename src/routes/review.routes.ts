import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { ReviewController } from '../controllers/review.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorizeRoles } from '../middlewares/role.middleware';

const router = Router();
const controller = new ReviewController();
const adminOnly = [authenticate, authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN)];

router.get('/drink/:drinkId', controller.getDrinkReviews.bind(controller));
router.post('/', authenticate, controller.createReview.bind(controller));

router.get('/admin', ...adminOnly, controller.adminGetReviews.bind(controller));
router.patch('/admin/:id/visibility', ...adminOnly, controller.toggleVisibility.bind(controller));

export default router;