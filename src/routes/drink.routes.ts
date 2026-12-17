import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { DrinkController } from '../controllers/drink.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorizeRoles } from '../middlewares/role.middleware';
import { uploadSingleImage } from '../middlewares/upload.middleware';

const router = Router();
const controller = new DrinkController();
const adminOnly = [authenticate, authorizeRoles(UserRole.ADMIN, UserRole.SUPER_ADMIN)];

// Public Menu
router.get('/categories', controller.getCategories.bind(controller));
router.get('/drinks', controller.getDrinks.bind(controller));
router.get('/drinks/:id', controller.getDrinkById.bind(controller));
router.get('/toppings', controller.getToppings.bind(controller));

// Admin Menu Management
router.get('/admin/categories', ...adminOnly, controller.adminGetCategories.bind(controller));
router.post('/admin/categories', ...adminOnly, controller.createCategory.bind(controller));
router.patch('/admin/categories/:id', ...adminOnly, controller.updateCategory.bind(controller));
router.delete('/admin/categories/:id', ...adminOnly, controller.deleteCategory.bind(controller));
router.get('/admin/drinks', ...adminOnly, controller.adminGetDrinks.bind(controller));
router.post('/admin/drinks', ...adminOnly, controller.createDrink.bind(controller));
router.patch('/admin/drinks/:id', ...adminOnly, controller.updateDrink.bind(controller));
router.post('/admin/drinks/:id/image', ...adminOnly, uploadSingleImage, controller.uploadDrinkImage.bind(controller));
router.delete('/admin/drinks/:id', ...adminOnly, controller.deleteDrink.bind(controller));

router.get('/admin/toppings', ...adminOnly, controller.adminGetToppings.bind(controller));
router.post('/admin/toppings', ...adminOnly, controller.createTopping.bind(controller));
router.patch('/admin/toppings/:id', ...adminOnly, controller.updateTopping.bind(controller));

export default router;