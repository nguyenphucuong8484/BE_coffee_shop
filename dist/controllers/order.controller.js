"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderController = void 0;
const client_1 = require("@prisma/client");
const order_service_1 = require("../services/order.service");
const orderService = new order_service_1.OrderService();
class OrderController {
    // --- CUSTOMER ---
    async createOrder(req, res) {
        const data = await orderService.createOrder(req.user.userId, req.body);
        res.status(201).json({ success: true, data });
    }
    async getMyOrders(req, res) {
        const data = await orderService.getMyOrders(req.user.userId, Number(req.query.page || 1), Number(req.query.limit || 15));
        res.json({ success: true, data });
    }
    async getOrderDetail(req, res) {
        const isAdmin = req.user.role === client_1.UserRole.ADMIN || req.user.role === client_1.UserRole.SUPER_ADMIN;
        const data = await orderService.getOrderDetailForUser(String(req.params.id), req.user.userId, isAdmin);
        res.json({ success: true, data });
    }
    async submitPayment(req, res) {
        const data = await orderService.submitBankTransferProof(String(req.params.id), req.user.userId, req.body?.transferReference);
        res.json({ success: true, data });
    }
    async cancelOrder(req, res) {
        const data = await orderService.cancelOrderByCustomer(String(req.params.id), req.user.userId, req.body?.reason);
        res.json({ success: true, data });
    }
    // --- ADMIN ---
    async adminGetOrders(req, res) {
        const data = await orderService.listOrdersAdmin({
            status: req.query.status ? String(req.query.status) : undefined,
            q: req.query.q ? String(req.query.q) : undefined,
            page: Number(req.query.page || 1),
            limit: Number(req.query.limit || 20),
        });
        res.json({ success: true, data });
    }
    async verifyPayment(req, res) {
        const data = await orderService.verifyBankPayment(String(req.params.id), req.user.userId, Boolean(req.body?.approved), req.body?.note);
        res.json({ success: true, data });
    }
    async updateStatus(req, res) {
        const data = await orderService.updateOrderStatusByAdmin(String(req.params.id), req.user.userId, req.body);
        res.json({ success: true, data });
    }
    async createReplacement(req, res) {
        const data = await orderService.createReplacementOrder(String(req.params.id), req.user.userId, req.body);
        res.status(201).json({ success: true, data });
    }
}
exports.OrderController = OrderController;
