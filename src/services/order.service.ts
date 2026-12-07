import {
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  PointTransactionType,
  Prisma,
} from '@prisma/client';
import { prisma } from '../config/prisma';
import { OrderRepository } from '../repositories/order.repository';
import { VoucherService } from './voucher.service';
import { AppError } from '../utils/app-error';

interface CreateOrderItemInput {
  drinkId: string;
  sizeId?: string;
  quantity: number;
  sugarLevel?: string;
  iceLevel?: string;
  note?: string;
  toppingIds?: string[];
}

export class OrderService {
  private orderRepo = new OrderRepository();
  private voucherService = new VoucherService();

  private generateOrderCode(prefix = 'ORD') {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${y}${m}${d}-${rand}`;
  }

  // ================= CUSTOMER CREATE ORDER =================
  async createOrder(
    customerId: string,
    input: {
      deliveryZoneId: string;
      customerName?: string;
      recipientName?: string;
      customerPhone?: string;
      recipientPhone?: string;
      shippingAddress?: string;
      deliveryAddress?: string;
      deliveryNote?: string;
      customerNote?: string;
      paymentMethod?: PaymentMethod;
      voucherCode?: string;
      items: CreateOrderItemInput[];
    }
  ) {
    if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
      throw new AppError('Giỏ hàng phải có ít nhất 1 món', 400);
    }

    const customerNameSnapshot = (input.customerName || input.recipientName)?.trim();
    const customerPhoneSnapshot = (input.customerPhone || input.recipientPhone)?.trim();
    const shippingAddressSnapshot = (input.shippingAddress || input.deliveryAddress)?.trim();
    if (!customerNameSnapshot || !customerPhoneSnapshot || !shippingAddressSnapshot || !input.deliveryZoneId) {
      throw new AppError('Vui lòng nhập đầy đủ khu vực, tên, SĐT và địa chỉ nhận hàng', 400);
    }

    const setting = await prisma.shopSetting.findUnique({ where: { id: 1 } });
    if (setting && !setting.isAcceptingOrders) {
      throw new AppError(
        setting.closedMessage || 'Cửa hàng hiện tạm ngưng nhận đơn trực tuyến',
        400,
        'SHOP_CLOSED'
      );
    }

    const maxPending = setting?.maxPendingOrdersPerCustomer ?? 3;
    const currentPending = await this.orderRepo.countActivePendingByUser(customerId);
    if (currentPending >= maxPending) {
      throw new AppError(
        `Bạn đang có ${currentPending} đơn chờ xử lý. Vui lòng hoàn tất hoặc hủy bớt trước khi đặt thêm`,
        400,
        'MAX_PENDING_ORDERS_REACHED'
      );
    }

    const zone = await prisma.deliveryZone.findFirst({
      where: { id: input.deliveryZoneId, isActive: true },
    });
    if (!zone) {
      throw new AppError('Khu vực giao hàng không hợp lệ hoặc tạm ngưng phục vụ', 400);
    }

    let subtotalAmount = 0;
    const drinkQtyToDeduct: Record<string, number> = {};
    const toppingQtyToDeduct: Record<string, number> = {};

    const preparedItems: Array<{
      drinkId: string;
      drinkSizeId: string;
      drinkNameSnapshot: string;
      drinkImageUrlSnapshot: string | null;
      sizeNameSnapshot: string;
      unitPriceSnapshot: number;
      quantity: number;
      lineTotal: number;
      toppings: Array<{
        toppingId: string;
        toppingNameSnapshot: string;
        toppingPriceSnapshot: number;
        quantity: number;
      }>;
    }> = [];

    for (const rawItem of input.items) {
      const qty = Number(rawItem.quantity);
      if (!rawItem.drinkId || !Number.isInteger(qty) || qty <= 0 || qty > 50) {
        throw new AppError('Số lượng mỗi món phải là số nguyên từ 1 đến 50', 400);
      }

      const drink = await prisma.drink.findFirst({
        where: { id: rawItem.drinkId, isDeleted: false, isAvailable: true, category: { isActive: true } },
        include: {
          sizes: { where: { isActive: true } },
          drinkToppings: { include: { topping: true } },
        },
      });

      if (!drink) {
        throw new AppError(`Món (${rawItem.drinkId}) không tồn tại hoặc đã ngưng bán`, 400);
      }

      const selectedSize = rawItem.sizeId
        ? drink.sizes.find((s) => s.id === rawItem.sizeId)
        : drink.sizes.find((s) => s.isDefault) || drink.sizes[0];

      if (!selectedSize) {
        throw new AppError(`Kích cỡ không hợp lệ cho món ${drink.name}`, 400);
      }

      const uniqueToppingIds = Array.from(new Set(rawItem.toppingIds || []));
      const allowedToppingMap: Record<
        string,
        { id: string; name: string; price: Prisma.Decimal; stockQuantity: number | null }
      > = {};
      for (const dt of drink.drinkToppings) {
        if (dt.topping.isAvailable) {
          allowedToppingMap[dt.topping.id] = dt.topping;
        }
      }

      const itemToppings: Array<{
        toppingId: string;
        toppingNameSnapshot: string;
        toppingPriceSnapshot: number;
        quantity: number;
      }> = [];
      let toppingsUnitTotal = 0;

      for (const tId of uniqueToppingIds) {
        const top = allowedToppingMap[tId];
        if (!top) {
          throw new AppError(`Topping không hợp lệ hoặc hết hàng cho món ${drink.name}`, 400);
        }
        const tPrice = Number(top.price);
        toppingsUnitTotal += tPrice;
        itemToppings.push({
          toppingId: top.id,
          toppingNameSnapshot: top.name,
          toppingPriceSnapshot: tPrice,
          quantity: 1,
        });
        toppingQtyToDeduct[top.id] = (toppingQtyToDeduct[top.id] || 0) + qty;
      }

      drinkQtyToDeduct[drink.id] = (drinkQtyToDeduct[drink.id] || 0) + qty;

      const unitPriceSnapshot = Number(drink.basePrice) + Number(selectedSize.priceDelta);
      const lineTotal = (unitPriceSnapshot + toppingsUnitTotal) * qty;
      subtotalAmount += lineTotal;

      preparedItems.push({
        drinkId: drink.id,
        drinkSizeId: selectedSize.id,
        drinkNameSnapshot: drink.name,
        drinkImageUrlSnapshot: drink.imageUrl,
        sizeNameSnapshot: selectedSize.name,
        unitPriceSnapshot,
        quantity: qty,
        lineTotal,
        toppings: itemToppings,
      });
    }

    let voucherId: string | null = null;
    let voucherCodeSnapshot: string | null = null;
    let discountAmount = 0;

    if (input.voucherCode && input.voucherCode.trim()) {
      const evaluated = await this.voucherService.evaluateVoucher(input.voucherCode, subtotalAmount, customerId);
      voucherId = evaluated.voucher.id;
      voucherCodeSnapshot = evaluated.voucher.code;
      discountAmount = evaluated.discountAmount;
    }

    const shippingFeeSnapshot = Number(zone.shippingFee);
    const totalAmount = Math.max(0, subtotalAmount - discountAmount + shippingFeeSnapshot);
    const paymentMethod = input.paymentMethod || PaymentMethod.BANK_TRANSFER;
    const orderCode = this.generateOrderCode('ORD');
    const expireMinutes = setting?.pendingOrderExpireMinutes ?? 30;
    const expiresAt =
      paymentMethod === PaymentMethod.BANK_TRANSFER
        ? new Date(Date.now() + expireMinutes * 60 * 1000)
        : null;

    const deliveryNoteRaw = (input.deliveryNote || input.customerNote)?.trim() || null;

    const createdOrder = await prisma.$transaction(async (tx) => {
      for (const [dId, neededQty] of Object.entries(drinkQtyToDeduct)) {
        const dRecord = await tx.drink.findUnique({ where: { id: dId } });
        if (!dRecord) throw new AppError('Món không tồn tại', 400);
        if (dRecord.stockQuantity !== null) {
          const updated = await tx.drink.updateMany({
            where: { id: dId, stockQuantity: { gte: neededQty } },
            data: { stockQuantity: { decrement: neededQty } },
          });
          if (updated.count === 0) {
            throw new AppError(`Món "${dRecord.name}" không đủ số lượng tồn kho`, 400, 'OUT_OF_STOCK');
          }
        }
      }

      for (const [tId, neededQty] of Object.entries(toppingQtyToDeduct)) {
        const tRecord = await tx.topping.findUnique({ where: { id: tId } });
        if (tRecord && tRecord.stockQuantity !== null) {
          const updated = await tx.topping.updateMany({
            where: { id: tId, stockQuantity: { gte: neededQty } },
            data: { stockQuantity: { decrement: neededQty } },
          });
          if (updated.count === 0) {
            throw new AppError(`Topping "${tRecord.name}" không đủ số lượng tồn kho`, 400, 'OUT_OF_STOCK');
          }
        }
      }

      if (voucherId) {
        await tx.voucher.update({
          where: { id: voucherId },
          data: { usedCount: { increment: 1 } },
        });
      }

      const initialStatus =
        paymentMethod === PaymentMethod.COD ? OrderStatus.CONFIRMED : OrderStatus.PENDING;

      return tx.order.create({
        data: {
          orderCode,
          customerId,
          orderType: OrderType.NORMAL,
          customerNameSnapshot,
          customerPhoneSnapshot,
          shippingAddressSnapshot,
          deliveryNoteSnapshot: deliveryNoteRaw,
          deliveryZoneId: zone.id,
          deliveryZoneNameSnapshot: zone.name,
          shippingFeeSnapshot,
          voucherId,
          voucherCodeSnapshot,
          discountAmount,
          subtotalAmount,
          totalAmount,
          paymentMethod,
          paymentStatus: PaymentStatus.UNPAID,
          status: initialStatus,
          expiresAt,
          stockDeductedAt: new Date(),
          items: {
            create: preparedItems.map((it) => ({
              drinkId: it.drinkId,
              drinkSizeId: it.drinkSizeId,
              drinkNameSnapshot: it.drinkNameSnapshot,
              drinkImageUrlSnapshot: it.drinkImageUrlSnapshot,
              sizeNameSnapshot: it.sizeNameSnapshot,
              unitPriceSnapshot: it.unitPriceSnapshot,
              quantity: it.quantity,
              lineTotal: it.lineTotal,
              toppings: {
                create: it.toppings,
              },
            })),
          },
        },
        include: {
          items: { include: { toppings: true } },
          deliveryZone: true,
        },
      });
    });

    return {
      order: createdOrder,
      paymentInstruction:
        paymentMethod === PaymentMethod.BANK_TRANSFER
          ? {
              bankName: setting?.bankName,
              bankAccountNumber: setting?.bankAccountNumber,
              bankAccountHolder: setting?.bankAccountHolder,
              bankQrImageUrl: setting?.bankQrImageUrl,
              transferContent: `${orderCode} ${customerPhoneSnapshot}`,
              amount: totalAmount,
              expiresAt,
            }
          : null,
    };
  }

  // ================= CUSTOMER ACTIONS =================
  async getMyOrders(customerId: string, page = 1, limit = 15) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const [items, total] = await this.orderRepo.listByUser(
      customerId,
      (safePage - 1) * safeLimit,
      safeLimit
    );
    return { items, total, page: safePage, limit: safeLimit };
  }

  async getOrderDetailForUser(orderId: string, customerId: string, isAdmin = false) {
    const order = await this.orderRepo.findById(orderId);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);
    if (!isAdmin && order.customerId !== customerId) {
      throw new AppError('Bạn không có quyền xem đơn hàng này', 403);
    }
    return order;
  }

  // Khách báo đã chuyển khoản (ghi chú mã giao dịch để Admin C đối soát)
  async submitBankTransferProof(orderId: string, customerId: string, transferReference?: string) {
    const order = await this.orderRepo.findById(orderId);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);
    if (order.customerId !== customerId) throw new AppError('Không có quyền thao tác đơn hàng này', 403);

    if (order.paymentMethod !== PaymentMethod.BANK_TRANSFER) {
      throw new AppError('Đơn hàng này không dùng phương thức chuyển khoản', 400);
    }
    if (order.status !== OrderStatus.PENDING) {
      throw new AppError('Chỉ có thể xác nhận chuyển khoản khi đơn đang chờ thanh toán', 400);
    }

    const proofTag = transferReference?.trim()
      ? `[Khách báo đã CK: ${transferReference.trim()}]`
      : '[Khách báo đã CK]';

    return prisma.order.update({
      where: { id: orderId },
      data: {
        deliveryNoteSnapshot: `${proofTag} ${order.deliveryNoteSnapshot || ''}`.trim(),
      },
      include: { items: { include: { toppings: true } } },
    });
  }

  // Khách tự hủy đơn khi quán chưa bắt đầu pha chế
  async cancelOrderByCustomer(orderId: string, customerId: string, reason?: string) {
    const order = await this.orderRepo.findById(orderId);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);
    if (order.customerId !== customerId) throw new AppError('Không có quyền thao tác đơn hàng này', 403);

    if (order.status !== OrderStatus.PENDING) {
      throw new AppError('Đơn hàng đã được quán xác nhận hoặc đang pha chế, không thể tự hủy', 400);
    }

    return this.executeCancelAndRestock(order.id, reason || 'Khách hàng tự hủy đơn');
  }

  // ================= ADMIN ACTIONS & 3-WAY RECONCILIATION =================
  async listOrdersAdmin(query: { status?: OrderStatus; q?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit || 20)));
    const [items, total] = await this.orderRepo.listAllAdmin({
      status: query.status,
      q: query.q?.trim(),
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  // Admin (C) duyệt đối soát chuyển khoản (xác nhận nhận tiền -> CONFIRMED)
  async verifyBankPayment(orderId: string, adminId: string, approved: boolean, note?: string) {
    const order = await this.orderRepo.findById(orderId);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);

    if (order.status !== OrderStatus.PENDING) {
      throw new AppError('Trạng thái đơn hiện tại không thể đối soát thanh toán', 400);
    }

    if (!approved) {
      return prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: PaymentStatus.UNPAID,
          deliveryNoteByB: note?.trim() || 'Quán từ chối xác nhận chuyển khoản (chưa thấy tiền vào)',
        },
      });
    }

    return prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PAID,
        paymentConfirmedAt: new Date(),
        paymentConfirmedById: adminId,
        ...(note?.trim() ? { deliveryNoteByB: note.trim() } : {}),
      },
      include: { items: { include: { toppings: true } } },
    });
  }

  // Admin chuyển trạng thái vận hành & đối soát giao hàng (A - B - C)
  async updateOrderStatusByAdmin(
    orderId: string,
    adminId: string,
    input: {
      status: OrderStatus;
      note?: string;
      shipperName?: string;
      shipperPhone?: string;
      collectCodPaid?: boolean;
    }
  ) {
    const order = await this.orderRepo.findById(orderId);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);

    if (order.status === OrderStatus.CANCELLED || order.status === OrderStatus.COMPLETED) {
      throw new AppError('Đơn hàng đã kết thúc (COMPLETED/CANCELLED), không thể đổi trạng thái', 400);
    }

    if (input.status === OrderStatus.CANCELLED || input.status === OrderStatus.FAILED_DELIVERY) {
      return this.executeCancelAndRestock(
        order.id,
        input.note || (input.status === OrderStatus.FAILED_DELIVERY ? 'Giao hàng thất bại' : 'Quán hủy đơn hàng'),
        input.status
      );
    }

    if (input.status === OrderStatus.COMPLETED) {
      const setting = await prisma.shopSetting.findUnique({ where: { id: 1 } });
      const shouldGrantPoints =
        order.orderType === OrderType.NORMAL &&
        !order.pointsGrantedAt &&
        (setting?.pointsEarnEnabled ?? true);
      const pointsToEarn = shouldGrantPoints ? setting?.pointsPerOrder ?? 10 : 0;

      const shouldCountSold = order.orderType === OrderType.NORMAL && !order.soldCountedAt;

      return prisma.$transaction(async (tx) => {
        if (shouldCountSold) {
          for (const item of order.items) {
            if (item.drinkId) {
              await tx.drink.update({
                where: { id: item.drinkId },
                data: { soldCount: { increment: item.quantity } },
              });
            }
          }
        }

        if (pointsToEarn > 0) {
          await tx.user.update({
            where: { id: order.customerId },
            data: { loyaltyPoints: { increment: pointsToEarn } },
          });

          await tx.pointTransaction.create({
            data: {
              userId: order.customerId,
              orderId: order.id,
              type: PointTransactionType.EARN_ORDER,
              pointsDelta: pointsToEarn,
              note: `Tích điểm hoàn tất đơn hàng ${order.orderCode}`,
            },
          });
        }

        const isPaidNow = order.paymentMethod === PaymentMethod.COD || Boolean(input.collectCodPaid);

        return tx.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.COMPLETED,
            remittedToShopAt: new Date(),
            ...(shouldCountSold ? { soldCountedAt: new Date() } : {}),
            ...(pointsToEarn > 0 ? { pointsGrantedAt: new Date() } : {}),
            ...(isPaidNow && order.paymentStatus !== PaymentStatus.PAID
              ? {
                  paymentStatus: PaymentStatus.PAID,
                  paymentConfirmedAt: new Date(),
                  paymentConfirmedById: adminId,
                }
              : {}),
            ...(input.note?.trim() ? { deliveryNoteByB: input.note.trim() } : {}),
          },
          include: { items: { include: { toppings: true } } },
        });
      });
    }

    return prisma.order.update({
      where: { id: order.id },
      data: {
        status: input.status,
        ...(input.shipperName !== undefined ? { shipperName: input.shipperName.trim() || null } : {}),
        ...(input.shipperPhone !== undefined ? { shipperPhone: input.shipperPhone.trim() || null } : {}),
        ...(input.note?.trim() ? { deliveryNoteByB: input.note.trim() } : {}),
      },
      include: { items: { include: { toppings: true } } },
    });
  }

  // Tạo đơn đổi/bù (REPLACEMENT - 0đ) gắn với đơn gốc
  async createReplacementOrder(
    parentOrderId: string,
    _adminId: string,
    input: {
      replacementReason?: string;
      items: Array<{ drinkId: string; sizeName?: string; quantity: number }>;
    }
  ) {
    const parent = await this.orderRepo.findById(parentOrderId);
    if (!parent) throw new AppError('Không tìm thấy đơn hàng gốc', 404);
    if (!input.items || input.items.length === 0) {
      throw new AppError('Đơn đổi/bù phải có ít nhất 1 món', 400);
    }

    const replacementCode = this.generateOrderCode('BU');

    return prisma.$transaction(async (tx) => {
      const itemsToCreate: Array<{
        drinkId: string;
        drinkNameSnapshot: string;
        drinkImageUrlSnapshot: string | null;
        sizeNameSnapshot: string;
        unitPriceSnapshot: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      for (const it of input.items) {
        const drink = await tx.drink.findUnique({ where: { id: it.drinkId } });
        if (!drink) throw new AppError(`Món (${it.drinkId}) không tồn tại`, 400);
        const qty = Math.max(1, Number(it.quantity || 1));

        if (drink.stockQuantity !== null) {
          const dec = await tx.drink.updateMany({
            where: { id: drink.id, stockQuantity: { gte: qty } },
            data: { stockQuantity: { decrement: qty } },
          });
          if (dec.count === 0) {
            throw new AppError(`Món "${drink.name}" không đủ tồn kho để bù`, 400);
          }
        }

        itemsToCreate.push({
          drinkId: drink.id,
          drinkNameSnapshot: drink.name,
          drinkImageUrlSnapshot: drink.imageUrl,
          sizeNameSnapshot: it.sizeName?.trim() || 'M',
          unitPriceSnapshot: 0,
          quantity: qty,
          lineTotal: 0,
        });
      }

      return tx.order.create({
        data: {
          orderCode: replacementCode,
          customerId: parent.customerId,
          orderType: OrderType.REPLACEMENT,
          parentOrderId: parent.id,
          customerNameSnapshot: parent.customerNameSnapshot,
          customerPhoneSnapshot: parent.customerPhoneSnapshot,
          shippingAddressSnapshot: parent.shippingAddressSnapshot,
          deliveryNoteSnapshot: input.replacementReason?.trim()
            ? `[Đơn bù cho ${parent.orderCode}] ${input.replacementReason.trim()}`
            : `[Đơn bù cho ${parent.orderCode}]`,
          deliveryZoneId: parent.deliveryZoneId,
          deliveryZoneNameSnapshot: parent.deliveryZoneNameSnapshot,
          shippingFeeSnapshot: 0,
          discountAmount: 0,
          subtotalAmount: 0,
          totalAmount: 0,
          paymentMethod: PaymentMethod.COD,
          paymentStatus: PaymentStatus.PAID,
          status: OrderStatus.CONFIRMED,
          stockDeductedAt: new Date(),
          items: { create: itemsToCreate },
        },
        include: { items: true },
      });
    });
  }

  private async executeCancelAndRestock(
    orderId: string,
    cancelReason: string,
    targetStatus: OrderStatus = OrderStatus.CANCELLED
  ) {
    const order = await this.orderRepo.findById(orderId);
    if (!order) throw new AppError('Không tìm thấy đơn hàng', 404);

    return prisma.$transaction(async (tx) => {
      if (order.stockDeductedAt && !order.stockRestoredAt) {
        for (const item of order.items) {
          if (item.drinkId) {
            const drink = await tx.drink.findUnique({ where: { id: item.drinkId } });
            if (drink && drink.stockQuantity !== null) {
              await tx.drink.update({
                where: { id: drink.id },
                data: { stockQuantity: { increment: item.quantity } },
              });
            }
          }
          for (const top of item.toppings) {
            if (top.toppingId) {
              const topping = await tx.topping.findUnique({ where: { id: top.toppingId } });
              if (topping && topping.stockQuantity !== null) {
                await tx.topping.update({
                  where: { id: topping.id },
                  data: { stockQuantity: { increment: item.quantity * top.quantity } },
                });
              }
            }
          }
        }
      }

      if (order.voucherId) {
        await tx.voucher.updateMany({
          where: { id: order.voucherId, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: {
          status: targetStatus,
          cancelReason,
          cancelledAt: new Date(),
          ...(order.stockDeductedAt && !order.stockRestoredAt ? { stockRestoredAt: new Date() } : {}),
        },
        include: { items: { include: { toppings: true } } },
      });
    });
  }
}