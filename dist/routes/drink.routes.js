"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const drink_controller_1 = require("../controllers/drink.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const role_middleware_1 = require("../middlewares/role.middleware");
const upload_middleware_1 = require("../middlewares/upload.middleware");
const router = (0, express_1.Router)();
const controller = new drink_controller_1.DrinkController();
const adminOnly = [auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN)];
// Public Menu
router.get('/categories', controller.getCategories.bind(controller));
router.get('/drinks', controller.getDrinks.bind(controller));
router.get('/drinks/:id', controller.getDrinkById.bind(controller));
router.get('/toppings', controller.getToppings.bind(controller));
// Admin Menu Management
router.get('/admin/categories', ...adminOnly, controller.adminGetCategories.bind(controller));
router.post('/admin/categories', ...adminOnly, controller.createCategory.bind(controller));
router.patch('/admin/categories/:id', ...adminOnly, controller.updateCategory.bind(controller));
router.get('/admin/drinks', ...adminOnly, controller.adminGetDrinks.bind(controller));
router.post('/admin/drinks', ...adminOnly, controller.createDrink.bind(controller));
router.patch('/admin/drinks/:id', ...adminOnly, controller.updateDrink.bind(controller));
router.post('/admin/drinks/:id/image', ...adminOnly, upload_middleware_1.uploadSingleImage, controller.uploadDrinkImage.bind(controller));
router.delete('/admin/drinks/:id', ...adminOnly, controller.deleteDrink.bind(controller));
router.get('/admin/toppings', ...adminOnly, controller.adminGetToppings.bind(controller));
router.post('/admin/toppings', ...adminOnly, controller.createTopping.bind(controller));
router.patch('/admin/toppings/:id', ...adminOnly, controller.updateTopping.bind(controller));
exports.default = router;
