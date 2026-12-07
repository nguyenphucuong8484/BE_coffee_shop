import { OrderStatus, OrderType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export class OrderRepository {
  findById(id: string) {
    return prisma.order.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, email: true, fullName: true, phone: true } },
        deliveryZone: true,
        voucher: { select: { id: true, code: true, discountType: true, discountValue: true } },
        paymentConfirmedBy: { select: { id: true, fullName: true, email: true } },
        items: {
          include: {
            toppings: true,
          },
        },
        replacementOrders: {
          select: { id: true, orderCode: true, status: true, createdAt: true },
        },
      },
    });
  }

  findByOrderCode(orderCode: string) {
    return prisma.order.findUnique({
      where: { orderCode },
      include: {
        items: { include: { toppings: true } },
        deliveryZone: true,
      },
    });
  }

  countActivePendingByUser(customerId: string) {
    return prisma.order.count({
      where: {
        customerId,
        orderType: OrderType.NORMAL,
        status: OrderStatus.PENDING,
      },
    });
  }

  async listByUser(customerId: string, skip: number, take: number) {
    const where: Prisma.OrderWhereInput = { customerId };
    return prisma.$transaction([
      prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          items: { include: { toppings: true } },
          deliveryZone: { select: { id: true, name: true, etaMinutes: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);
  }

  async listAllAdmin(params: { status?: OrderStatus; q?: string; skip: number; take: number }) {
    const where: Prisma.OrderWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.q
        ? {
            OR: [
              { orderCode: { contains: params.q } },
              { customerNameSnapshot: { contains: params.q } },
              { customerPhoneSnapshot: { contains: params.q } },
            ],
          }
        : {}),
    };

    return prisma.$transaction([
      prisma.order.findMany({
        where,
        skip: params.skip,
        take: params.take,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { id: true, email: true, fullName: true, phone: true } },
          items: { include: { toppings: true } },
          deliveryZone: { select: { id: true, name: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);
  }
}