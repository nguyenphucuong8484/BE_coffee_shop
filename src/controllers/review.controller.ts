import { Request, Response } from 'express';
import { ReviewService } from '../services/review.service';

const reviewService = new ReviewService();

export class ReviewController {
  async getDrinkReviews(req: Request, res: Response) {
    const data = await reviewService.getDrinkReviews(
      String(req.params.drinkId),
      Number(req.query.page || 1),
      Number(req.query.limit || 15)
    );
    res.json({ success: true, data });
  }

  async createReview(req: Request, res: Response) {
    const data = await reviewService.createReview(req.user!.userId, req.body);
    res.status(201).json({ success: true, data });
  }

  async adminGetReviews(req: Request, res: Response) {
    const data = await reviewService.listReviewsAdmin(
      Number(req.query.page || 1),
      Number(req.query.limit || 20)
    );
    res.json({ success: true, data });
  }

  async toggleVisibility(req: Request, res: Response) {
    const data = await reviewService.toggleReviewVisibility(
      String(req.params.id),
      Boolean(req.body?.isVisible)
    );
    res.json({ success: true, data });
  }
}