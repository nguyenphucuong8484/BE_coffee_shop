"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const order_controller_1 = require("../controllers/order.controller");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const role_middleware_1 = require("../middlewares/role.middleware");
const router = (0, express_1.Router)();
const controller = new order_controller_1.OrderController();
const adminOnly = [auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN)];
// Admin endpoints đặt trước /:id để không bị đè param
router.get('/admin/all', ...adminOnly, controller.adminGetOrders.bind(controller));
router.patch('/admin/:id/verify-payment', ...adminOnly, controller.verifyPayment.bind(controller));
router.patch('/admin/:id/status', ...adminOnly, controller.updateStatus.bind(controller));
router.post('/admin/:id/replacement', ...adminOnly, controller.createReplacement.bind(controller));
// Customer endpoints
router.post('/', auth_middleware_1.authenticate, controller.createOrder.bind(controller));
router.get('/my', auth_middleware_1.authenticate, controller.getMyOrders.bind(controller));
router.get('/:id', auth_middleware_1.authenticate, controller.getOrderDetail.bind(controller));
router.patch('/:id/submit-payment', auth_middleware_1.authenticate, controller.submitPayment.bind(controller));
router.patch('/:id/cancel', auth_middleware_1.authenticate, controller.cancelOrder.bind(controller));
exports.default = router;
