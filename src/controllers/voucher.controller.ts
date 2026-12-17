import { Request, Response } from 'express';
import { VoucherService } from '../services/voucher.service';
import { AppError } from '../utils/app-error';

const voucherService = new VoucherService();

export class VoucherController {
  async getPublicVouchers(_req: Request, res: Response) {
    const data = await voucherService.listAvailableVouchers();
    res.json({ success: true, data });
  }

  async previewVoucher(req: Request, res: Response) {
    const code = req.body?.code ? String(req.body.code) : '';
    const subtotalAmount = Number(req.body?.subtotalAmount ?? 0);
    if (!code || subtotalAmount <= 0) {
      throw new AppError('Vui lòng nhập mã voucher và tạm tính đơn hàng (> 0)', 400);
    }

    const { voucher, discountAmount } = await voucherService.evaluateVoucher(
      code,
      subtotalAmount,
      req.user?.userId
    );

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

  async adminGetVouchers(_req: Request, res: Response) {
    const data = await voucherService.listAllVouchers();
    res.json({ success: true, data });
  }

  async createVoucher(req: Request, res: Response) {
    const data = await voucherService.createVoucher(req.body);
    res.status(201).json({ success: true, data });
  }

  async updateVoucher(req: Request, res: Response) {
    const data = await voucherService.updateVoucher(String(req.params.id), req.body);
    res.json({ success: true, data });
  }

  async deleteVoucher(req: Request, res: Response) {
    const result = await voucherService.deleteVoucher(String(req.params.id));
    res.json({ success: true, ...result });
  }
}