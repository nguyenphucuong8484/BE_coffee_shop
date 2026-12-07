import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export class VoucherRepository {
  findById(id: string) {
    return prisma.voucher.findUnique({ where: { id } });
  }

  findByCode(code: string) {
    return prisma.voucher.findUnique({ where: { code } });
  }

  listPublicActive(now: Date) {
    return prisma.voucher.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        expiresAt: { gt: now },
      },
      orderBy: { expiresAt: 'asc' },
    });
  }

  listAll() {
    return prisma.voucher.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  create(data: Prisma.VoucherCreateInput) {
    return prisma.voucher.create({ data });
  }

  update(id: string, data: Prisma.VoucherUpdateInput) {
    return prisma.voucher.update({ where: { id }, data });
  }

  countUserUsage(voucherId: string, userId: string) {
    return prisma.order.count({
      where: {
        voucherId,
        userId,
        status: { not: OrderStatus.CANCELLED },
      },
    });
  }
}