"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const auth_controller_1 = require("../controllers/auth.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const role_middleware_1 = require("../middlewares/role.middleware");
const router = (0, express_1.Router)();
const controller = new auth_controller_1.AuthController();
// Public Auth
router.post('/register', controller.register.bind(controller));
router.post('/login', controller.login.bind(controller));
router.post('/google', controller.googleLogin.bind(controller));
router.post('/refresh-token', controller.refresh.bind(controller));
router.post('/logout', controller.logout.bind(controller));
router.post('/forgot-password', controller.forgotPassword.bind(controller));
router.post('/reset-password', controller.resetPassword.bind(controller));
// Authenticated User
router.post('/logout-all', auth_middleware_1.authenticate, controller.logoutAll.bind(controller));
router.get('/me', auth_middleware_1.authenticate, controller.getMe.bind(controller));
router.patch('/me', auth_middleware_1.authenticate, controller.updateMe.bind(controller));
router.post('/change-password', auth_middleware_1.authenticate, controller.changePassword.bind(controller));
// Admin / Super Admin
router.get('/admin/customers', auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), controller.listCustomers.bind(controller));
router.patch('/admin/users/:id/block', auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), controller.toggleBlockUser.bind(controller));
router.patch('/admin/users/:id/role', auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.SUPER_ADMIN), controller.updateUserRole.bind(controller));
exports.default = router;
