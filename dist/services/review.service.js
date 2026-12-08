"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewService = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../config/prisma");
const review_repository_1 = require("../repositories/review.repository");
const app_error_1 = require("../utils/app-error");
class ReviewService {
    reviewRepo = new review_repository_1.ReviewRepository();
    async createReview(userId, input) {
        const rating = Number(input.rating);
        if (!input.orderId || !input.drinkId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
            throw new app_error_1.AppError('orderId, drinkId và số sao đánh giá (1–5) là bắt buộc', 400);
        }
        const order = await prisma_1.prisma.order.findUnique({
            where: { id: input.orderId },
            include: { items: true },
        });
        if (!order || order.customerId !== userId) {
            throw new app_error_1.AppError('Không tìm thấy đơn hàng hợp lệ của bạn', 404);
        }
        if (order.status !== client_1.OrderStatus.COMPLETED) {
            throw new app_error_1.AppError('Bạn chỉ có thể đánh giá sau khi đơn hàng đã hoàn tất', 400);
        }
        const boughtThisDrink = order.items.some((it) => it.drinkId === input.drinkId);
        if (!boughtThisDrink) {
            throw new app_error_1.AppError('Món này không nằm trong đơn hàng đã chọn', 400);
        }
        const review = await prisma_1.prisma.review.upsert({
            where: {
                userId_drinkId: {
                    userId,
                    drinkId: input.drinkId,
                },
            },
            update: {
                rating,
                comment: input.comment?.trim() || null,
                isVisible: true,
            },
            create: {
                userId,
                drinkId: input.drinkId,
                rating,
                comment: input.comment?.trim() || null,
            },
        });
        // Cập nhật lại averageRating và reviewCount trên bảng Drink
        const agg = await prisma_1.prisma.review.aggregate({
            where: { drinkId: input.drinkId, isVisible: true },
            _avg: { rating: true },
            _count: { rating: true },
        });
        await prisma_1.prisma.drink.update({
            where: { id: input.drinkId },
            data: {
                averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 0,
                reviewCount: agg._count.rating,
            },
        });
        return review;
    }
    async getDrinkReviews(drinkId, page = 1, limit = 15) {
        const safePage = Math.max(1, page);
        const safeLimit = Math.min(50, Math.max(1, limit));
        const [items, total] = await this.reviewRepo.listByDrink(drinkId, (safePage - 1) * safeLimit, safeLimit);
        return { items, total, page: safePage, limit: safeLimit };
    }
    async listReviewsAdmin(page = 1, limit = 20) {
        const safePage = Math.max(1, page);
        const safeLimit = Math.min(50, Math.max(1, limit));
        const [items, total] = await this.reviewRepo.listAllAdmin((safePage - 1) * safeLimit, safeLimit);
        return { items, total, page: safePage, limit: safeLimit };
    }
    async toggleReviewVisibility(reviewId, isVisible) {
        const existing = await this.reviewRepo.findById(reviewId);
        if (!existing)
            throw new app_error_1.AppError('Không tìm thấy đánh giá', 404);
        const updated = await prisma_1.prisma.review.update({
            where: { id: reviewId },
            data: { isVisible: Boolean(isVisible) },
        });
        if (existing.drinkId) {
            const agg = await prisma_1.prisma.review.aggregate({
                where: { drinkId: existing.drinkId, isVisible: true },
                _avg: { rating: true },
                _count: { rating: true },
            });
            await prisma_1.prisma.drink.update({
                where: { id: existing.drinkId },
                data: {
                    averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 0,
                    reviewCount: agg._count.rating,
                },
            });
        }
        return updated;
    }
}
exports.ReviewService = ReviewService;
