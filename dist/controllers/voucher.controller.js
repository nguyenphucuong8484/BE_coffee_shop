"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoucherController = void 0;
const voucher_service_1 = require("../services/voucher.service");
const app_error_1 = require("../utils/app-error");
const voucherService = new voucher_service_1.VoucherService();
class VoucherController {
    async getPublicVouchers(_req, res) {
        const data = await voucherService.listAvailableVouchers();
        res.json({ success: true, data });
    }
    async previewVoucher(req, res) {
        const code = req.body?.code ? String(req.body.code) : '';
        const subtotalAmount = Number(req.body?.subtotalAmount ?? 0);
        if (!code || subtotalAmount <= 0) {
            throw new app_error_1.AppError('Vui lòng nhập mã voucher và tạm tính đơn hàng (> 0)', 400);
        }
        const { voucher, discountAmount } = await voucherService.evaluateVoucher(code, subtotalAmount, req.user?.userId);
        res.json({
            success: true,
            data: {
                code: voucher.code,
                discountType: voucher.discountType,
                discountValue: voucher.discountValue,
                discountAmount,
                finalSubtotal: subtotalAmount - discountAmount,
            },
        });
    }
    async adminGetVouchers(_req, res) {
        const data = await voucherService.listAllVouchers();
        res.json({ success: true, data });
    }
    async createVoucher(req, res) {
        const data = await voucherService.createVoucher(req.body);
        res.status(201).json({ success: true, data });
    }
    async updateVoucher(req, res) {
        const data = await voucherService.updateVoucher(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
}
exports.VoucherController = VoucherController;
