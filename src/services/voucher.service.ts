import { DiscountType } from '@prisma/client';
import { VoucherRepository } from '../repositories/voucher.repository';
import { AppError } from '../utils/app-error';
import { prisma } from '../config/prisma'
export class VoucherService {
  private voucherRepo = new VoucherRepository();

  async listAvailableVouchers() {
    const vouchers = await this.voucherRepo.listPublicActive(new Date());
    return vouchers.filter((v) => v.usageLimit === null || v.usedCount < v.usageLimit);
  }

  listAllVouchers() {
    return this.voucherRepo.listAll();
  }

  async createVoucher(input: {
    code: string;
    description?: string;
    discountType: DiscountType;
    discountValue: number;
    maxDiscountAmount?: number | null;
    minOrderAmount?: number;
    startsAt: string | Date;
    expiresAt: string | Date;
    usageLimit?: number | null;
    isActive?: boolean;
  }) {
    const code = input.code?.trim().toUpperCase();
    if (!code || !input.discountType || input.discountValue === undefined || Number(input.discountValue) <= 0) {
      throw new AppError('Mã voucher, loại giảm giá và giá trị giảm (> 0) là bắt buộc', 400);
    }

    if (input.discountType === DiscountType.PERCENTAGE && Number(input.discountValue) > 100) {
      throw new AppError('Giảm giá theo phần trăm không được vượt quá 100%', 400);
    }

    const startsAt = new Date(input.startsAt);
    const expiresAt = new Date(input.expiresAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt) {
      throw new AppError('Thời gian hiệu lực voucher không hợp lệ (expiresAt phải sau startsAt)', 400);
    }

    return this.voucherRepo.create({
      code,
      description: input.description?.trim() || null,
      discountType: input.discountType,
      discountValue: Number(input.discountValue),
      maxDiscountAmount:
        input.maxDiscountAmount === undefined || input.maxDiscountAmount === null
          ? null
          : Number(input.maxDiscountAmount),
      minOrderAmount: Number(input.minOrderAmount ?? 0),
      startsAt,
      expiresAt,
      usageLimit: input.usageLimit === undefined || input.usageLimit === null ? null : Number(input.usageLimit),
      isActive: input.isActive ?? true,
    });
  }

  async updateVoucher(
    id: string,
    input: {
      description?: string | null;
      discountValue?: number;
      maxDiscountAmount?: number | null;
      minOrderAmount?: number;
      startsAt?: string | Date;
      expiresAt?: string | Date;
      usageLimit?: number | null;
      isActive?: boolean;
    }
  ) {
    const existing = await this.voucherRepo.findById(id);
    if (!existing) throw new AppError('Không tìm thấy mã giảm giá', 404);

    if (
      input.discountValue !== undefined &&
      existing.discountType === DiscountType.PERCENTAGE &&
      Number(input.discountValue) > 100
    ) {
      throw new AppError('Giảm giá theo phần trăm không được vượt quá 100%', 400);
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

  async deleteVoucher(id: string) {
    const existing = await this.voucherRepo.findById(id);
    if (!existing) throw new AppError('Không tìm thấy mã giảm giá', 404);

    // Đếm xem đã có đơn hàng nào dùng voucher này chưa để tránh lỗi khóa ngoại
    const orderCount = await prisma.order.count({
      where: { voucherId: id },
    });

    if (orderCount > 0) {
      await this.voucherRepo.update(id, { isActive: false });
      return {
        deleted: false,
        message: 'Mã giảm giá đã có đơn hàng sử dụng nên đã được chuyển sang trạng thái ngưng áp dụng',
      };
    }

    await prisma.voucher.delete({ where: { id } });
    return { deleted: true, message: 'Đã xóa vĩnh viễn mã giảm giá' };
  }

  async evaluateVoucher(rawCode: string, subtotalAmount: number, _userId?: string) {
    const code = rawCode.trim().toUpperCase();
    const voucher = await this.voucherRepo.findByCode(code);
    const now = new Date();

    if (!voucher || !voucher.isActive) {
      throw new AppError('Mã giảm giá không tồn tại hoặc đã ngưng áp dụng', 400, 'INVALID_VOUCHER');
    }
    if (now < voucher.startsAt) {
      throw new AppError('Mã giảm giá chưa đến thời gian sử dụng', 400, 'VOUCHER_NOT_STARTED');
    }
    if (now >= voucher.expiresAt) {
      throw new AppError('Mã giảm giá đã hết hạn', 400, 'VOUCHER_EXPIRED');
    }
    if (voucher.usageLimit !== null && voucher.usedCount >= voucher.usageLimit) {
      throw new AppError('Mã giảm giá đã hết lượt sử dụng', 400, 'VOUCHER_OUT_OF_STOCK');
    }

    const minOrder = Number(voucher.minOrderAmount);
    if (subtotalAmount < minOrder) {
      throw new AppError(
        `Đơn hàng tối thiểu ${minOrder.toLocaleString('vi-VN')}đ để áp dụng mã này`,
        400,
        'VOUCHER_MIN_ORDER_NOT_MET'
      );
    }

    const discountVal = Number(voucher.discountValue);
    const maxDiscount = voucher.maxDiscountAmount !== null ? Number(voucher.maxDiscountAmount) : null;

    let discountAmount = 0;
    if (voucher.discountType === DiscountType.FIXED_AMOUNT) {
      discountAmount = discountVal;
    } else {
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