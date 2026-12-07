import { Request, Response } from 'express';
import { OrderStatus, UserRole } from '@prisma/client';
import { OrderService } from '../services/order.service';

const orderService = new OrderService();

export class OrderController {
  // --- CUSTOMER ---
  async createOrder(req: Request, res: Response) {
    const data = await orderService.createOrder(req.user!.userId, req.body);
    res.status(201).json({ success: true, data });
  }

  async getMyOrders(req: Request, res: Response) {
    const data = await orderService.getMyOrders(
      req.user!.userId,
      Number(req.query.page || 1),
      Number(req.query.limit || 15)
    );
    res.json({ success: true, data });
  }

  async getOrderDetail(req: Request, res: Response) {
    const isAdmin = req.user!.role === UserRole.ADMIN || req.user!.role === UserRole.SUPER_ADMIN;
    const data = await orderService.getOrderDetailForUser(String(req.params.id), req.user!.userId, isAdmin);
    res.json({ success: true, data });
  }

  async submitPayment(req: Request, res: Response) {
    const data = await orderService.submitBankTransferProof(
      String(req.params.id),
      req.user!.userId,
      req.body?.transferReference
    );
    res.json({ success: true, data });
  }

  async cancelOrder(req: Request, res: Response) {
    const data = await orderService.cancelOrderByCustomer(
      String(req.params.id),
      req.user!.userId,
      req.body?.reason
    );
    res.json({ success: true, data });
  }

  // --- ADMIN ---
  async adminGetOrders(req: Request, res: Response) {
    const data = await orderService.listOrdersAdmin({
      status: req.query.status ? (String(req.query.status) as OrderStatus) : undefined,
      q: req.query.q ? String(req.query.q) : undefined,
      page: Number(req.query.page || 1),
      limit: Number(req.query.limit || 20),
    });
    res.json({ success: true, data });
  }

  async verifyPayment(req: Request, res: Response) {
    const data = await orderService.verifyBankPayment(
      String(req.params.id),
      req.user!.userId,
      Boolean(req.body?.approved),
      req.body?.note
    );
    res.json({ success: true, data });
  }

  async updateStatus(req: Request, res: Response) {
    const data = await orderService.updateOrderStatusByAdmin(
      String(req.params.id),
      req.user!.userId,
      req.body
    );
    res.json({ success: true, data });
  }

  async createReplacement(req: Request, res: Response) {
    const data = await orderService.createReplacementOrder(
      String(req.params.id),
      req.user!.userId,
      req.body
    );
    res.status(201).json({ success: true, data });
  }
}