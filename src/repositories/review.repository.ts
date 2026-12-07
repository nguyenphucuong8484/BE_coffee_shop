import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export class ReviewRepository {
  findById(id: string) {
    return prisma.review.findUnique({ where: { id } });
  }

  findExistingReview(userId: string, orderId: string, drinkId: string) {
    return prisma.review.findFirst({
      where: { userId, orderId, drinkId },
    });
  }

  async listByDrink(drinkId: string, skip: number, take: number) {
    const where: Prisma.ReviewWhereInput = {
      drinkId,
      isVisible: true,
    };

    return prisma.$transaction([
      prisma.review.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, fullName: true } },
        },
      }),
      prisma.review.count({ where }),
    ]);
  }

  async listAllAdmin(skip: number, take: number) {
    return prisma.$transaction([
      prisma.review.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, fullName: true } },
          drink: { select: { id: true, name: true } },
          order: { select: { id: true, orderCode: true } },
        },
      }),
      prisma.review.count(),
    ]);
  }
}