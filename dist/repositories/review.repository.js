"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewRepository = void 0;
const prisma_1 = require("../config/prisma");
class ReviewRepository {
    findById(id) {
        return prisma_1.prisma.review.findUnique({ where: { id } });
    }
    findExistingReview(userId, orderId, drinkId) {
        return prisma_1.prisma.review.findFirst({
            where: { userId, orderId, drinkId },
        });
    }
    async listByDrink(drinkId, skip, take) {
        const where = {
            drinkId,
            isVisible: true,
        };
        return prisma_1.prisma.$transaction([
            prisma_1.prisma.review.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: { select: { id: true, fullName: true } },
                },
            }),
            prisma_1.prisma.review.count({ where }),
        ]);
    }
    async listAllAdmin(skip, take) {
        return prisma_1.prisma.$transaction([
            prisma_1.prisma.review.findMany({
                skip,
                take,
                orderBy: { createdAt: 'desc' },
                include: {
                    user: { select: { id: true, email: true, fullName: true } },
                    drink: { select: { id: true, name: true } },
                    order: { select: { id: true, orderCode: true } },
                },
            }),
            prisma_1.prisma.review.count(),
        ]);
    }
}
exports.ReviewRepository = ReviewRepository;
