import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/app-error';

export interface AuthUserPayload {
  userId: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Vui lòng đăng nhập để tiếp tục', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  let decoded: AuthUserPayload;
  try {
    decoded = jwt.verify(token, env.jwtAccessSecret) as AuthUserPayload;
  } catch {
    throw new AppError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn', 401, 'INVALID_TOKEN');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: { id: true, role: true, isBlocked: true },
  });

  if (!user) {
    throw new AppError('Tài khoản không tồn tại', 401, 'USER_NOT_FOUND');
  }

  if (user.isBlocked) {
    throw new AppError('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quán để được hỗ trợ.', 403, 'USER_BLOCKED');
  }

  req.user = { userId: user.id, role: user.role };
  next();
}