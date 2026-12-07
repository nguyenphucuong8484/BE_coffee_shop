import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/app-error';

export function errorMiddleware(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
    });
    return;
  }

  // Lỗi trùng khóa unique của Prisma (P2002)
  if (typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002') {
    res.status(409).json({
      success: false,
      code: 'UNIQUE_CONSTRAINT',
      message: 'Dữ liệu đã tồn tại trong hệ thống',
    });
    return;
  }

  console.error('Unhandled Error:', err);
  res.status(500).json({
    success: false,
    message: 'Lỗi hệ thống nội bộ',
  });
}