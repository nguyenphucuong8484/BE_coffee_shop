import { OrderStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ReviewRepository } from '../repositories/review.repository';
import { AppError } from '../utils/app-error';

export class ReviewService {
  private reviewRepo = new ReviewRepository();

  async createReview(
    userId: string,
    input: { orderId: string; drinkId: string; rating: number; comment?: string }
  ) {
    const rating = Number(input.rating);
    if (!input.orderId || !input.drinkId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new AppError('orderId, drinkId và số sao đánh giá (1–5) là bắt buộc', 400);
    }

    const order = await prisma.order.findUnique({
      where: { id: input.orderId },
      include: { items: true },
    });

    if (!order || order.customerId !== userId) {
      throw new AppError('Không tìm thấy đơn hàng hợp lệ của bạn', 404);
    }
    if (order.status !== OrderStatus.COMPLETED) {
      throw new AppError('Bạn chỉ có thể đánh giá sau khi đơn hàng đã hoàn tất', 400);
    }

    const boughtThisDrink = order.items.some((it) => it.drinkId === input.drinkId);
    if (!boughtThisDrink) {
      throw new AppError('Món này không nằm trong đơn hàng đã chọn', 400);
    }

    const review = await prisma.review.upsert({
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
    const agg = await prisma.review.aggregate({
      where: { drinkId: input.drinkId, isVisible: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await prisma.drink.update({
      where: { id: input.drinkId },
      data: {
        averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 0,
        reviewCount: agg._count.rating,
      },
    });

    return review;
  }

  async getDrinkReviews(drinkId: string, page = 1, limit = 15) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const [items, total] = await this.reviewRepo.listByDrink(
      drinkId,
      (safePage - 1) * safeLimit,
      safeLimit
    );

    return { items, total, page: safePage, limit: safeLimit };
  }

  async listReviewsAdmin(page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const [items, total] = await this.reviewRepo.listAllAdmin((safePage - 1) * safeLimit, safeLimit);
    return { items, total, page: safePage, limit: safeLimit };
  }

  async toggleReviewVisibility(reviewId: string, isVisible: boolean) {
    const existing = await this.reviewRepo.findById(reviewId);
    if (!existing) throw new AppError('Không tìm thấy đánh giá', 404);

    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: { isVisible: Boolean(isVisible) },
    });

    if (existing.drinkId) {
      const agg = await prisma.review.aggregate({
        where: { drinkId: existing.drinkId, isVisible: true },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await prisma.drink.update({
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