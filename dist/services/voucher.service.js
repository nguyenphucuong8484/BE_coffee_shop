"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoucherService = void 0;
const client_1 = require("@prisma/client");
const voucher_repository_1 = require("../repositories/voucher.repository");
const app_error_1 = require("../utils/app-error");
class VoucherService {
    voucherRepo = new voucher_repository_1.VoucherRepository();
    async listAvailableVouchers() {
        const vouchers = await this.voucherRepo.listPublicActive(new Date());
        return vouchers.filter((v) => v.usageLimit === null || v.usedCount < v.usageLimit);
    }
    listAllVouchers() {
        return this.voucherRepo.listAll();
    }
    async createVoucher(input) {
        const code = input.code?.trim().toUpperCase();
        if (!code || !input.discountType || input.discountValue === undefined || Number(input.discountValue) <= 0) {
            throw new app_error_1.AppError('Mã voucher, loại giảm giá và giá trị giảm (> 0) là bắt buộc', 400);
        }
        if (input.discountType === client_1.DiscountType.PERCENTAGE && Number(input.discountValue) > 100) {
            throw new app_error_1.AppError('Giảm giá theo phần trăm không được vượt quá 100%', 400);
        }
        const startsAt = new Date(input.startsAt);
        const expiresAt = new Date(input.expiresAt);
        if (Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt) {
            throw new app_error_1.AppError('Thời gian hiệu lực voucher không hợp lệ (expiresAt phải sau startsAt)', 400);
        }
        return this.voucherRepo.create({
            code,
            description: input.description?.trim() || null,
            discountType: input.discountType,
            discountValue: Number(input.discountValue),
            maxDiscountAmount: input.maxDiscountAmount === undefined || input.maxDiscountAmount === null
                ? null
                : Number(input.maxDiscountAmount),
            minOrderAmount: Number(input.minOrderAmount ?? 0),
            startsAt,
            expiresAt,
            usageLimit: input.usageLimit === undefined || input.usageLimit === null ? null : Number(input.usageLimit),
            isActive: input.isActive ?? true,
        });
    }
    async updateVoucher(id, input) {
        const existing = await this.voucherRepo.findById(id);
        if (!existing)
            throw new app_error_1.AppError('Không tìm thấy mã giảm giá', 404);
        if (input.discountValue !== undefined &&
            existing.discountType === client_1.DiscountType.PERCENTAGE &&
            Number(input.discountValue) > 100) {
            throw new app_error_1.AppError('Giảm giá theo phần trăm không được vượt quá 100%', 400);
        }
        return this.voucherRepo.update(id, {
            ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
            ...(input.discountValue !== undefined ? { discountValue: Number(input.discountValue) } : {}),
            ...(input.maxDiscountAmount !== undefined
                ? { maxDiscountAmount: input.maxDiscountAmount === null ? null : Number(input.maxDiscountAmount) }
                : {}),
            ...(input.minOrderAmount !== undefined ? { minOrderAmount: Number(input.minOrderAmount) } : {}),
            ...(input.startsAt !== undefined ? { startsAt: new Date(input.startsAt) } : {}),
            ...(input.expiresAt !== undefined ? { expiresAt: new Date(input.expiresAt) } : {}),
            ...(input.usageLimit !== undefined
                ? { usageLimit: input.usageLimit === null ? null : Number(input.usageLimit) }
                : {}),
            ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
        });
    }
    async evaluateVoucher(rawCode, subtotalAmount, _userId) {
        const code = rawCode.trim().toUpperCase();
        const voucher = await this.voucherRepo.findByCode(code);
        const now = new Date();
        if (!voucher || !voucher.isActive) {
            throw new app_error_1.AppError('Mã giảm giá không tồn tại hoặc đã ngưng áp dụng', 400, 'INVALID_VOUCHER');
        }
        if (now < voucher.startsAt) {
            throw new app_error_1.AppError('Mã giảm giá chưa đến thời gian sử dụng', 400, 'VOUCHER_NOT_STARTED');
        }
        if (now >= voucher.expiresAt) {
            throw new app_error_1.AppError('Mã giảm giá đã hết hạn', 400, 'VOUCHER_EXPIRED');
        }
        if (voucher.usageLimit !== null && voucher.usedCount >= voucher.usageLimit) {
            throw new app_error_1.AppError('Mã giảm giá đã hết lượt sử dụng', 400, 'VOUCHER_OUT_OF_STOCK');
        }
        const minOrder = Number(voucher.minOrderAmount);
        if (subtotalAmount < minOrder) {
            throw new app_error_1.AppError(`Đơn hàng tối thiểu ${minOrder.toLocaleString('vi-VN')}đ để áp dụng mã này`, 400, 'VOUCHER_MIN_ORDER_NOT_MET');
        }
        const discountVal = Number(voucher.discountValue);
        const maxDiscount = voucher.maxDiscountAmount !== null ? Number(voucher.maxDiscountAmount) : null;
        let discountAmount = 0;
        if (voucher.discountType === client_1.DiscountType.FIXED_AMOUNT) {
            discountAmount = discountVal;
        }
        else {
            discountAmount = Math.floor((subtotalAmount * discountVal) / 100);
            if (maxDiscount !== null && discountAmount > maxDiscount) {
                discountAmount = maxDiscount;
            }
        }
        discountAmount = Math.min(discountAmount, subtotalAmount);
        return {
            voucher,
            discountAmount,
        };
    }
}
exports.VoucherService = VoucherService;
