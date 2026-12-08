"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewController = void 0;
const review_service_1 = require("../services/review.service");
const reviewService = new review_service_1.ReviewService();
class ReviewController {
    async getDrinkReviews(req, res) {
        const data = await reviewService.getDrinkReviews(String(req.params.drinkId), Number(req.query.page || 1), Number(req.query.limit || 15));
        res.json({ success: true, data });
    }
    async createReview(req, res) {
        const data = await reviewService.createReview(req.user.userId, req.body);
        res.status(201).json({ success: true, data });
    }
    async adminGetReviews(req, res) {
        const data = await reviewService.listReviewsAdmin(Number(req.query.page || 1), Number(req.query.limit || 20));
        res.json({ success: true, data });
    }
    async toggleVisibility(req, res) {
        const data = await reviewService.toggleReviewVisibility(String(req.params.id), Boolean(req.body?.isVisible));
        res.json({ success: true, data });
    }
}
exports.ReviewController = ReviewController;
