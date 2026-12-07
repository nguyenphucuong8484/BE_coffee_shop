import { Prisma, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';

export class UserRepository {
  findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: { defaultZone: true },
    });
  }

  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  findByGoogleId(googleId: string) {
    return prisma.user.findUnique({ where: { googleId } });
  }

  createUser(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  }

  updateUser(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data });
  }

  createRefreshToken(data: Prisma.RefreshTokenUncheckedCreateInput) {
    return prisma.refreshToken.create({ data });
  }

  findRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
  }

  revokeRefreshTokenById(id: string) {
    return prisma.refreshToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  revokeAllUserRefreshTokens(userId: string) {
    return prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  getLatestPasswordResetOtp(userId: string) {
    return prisma.passwordResetOtp.findFirst({
      where: { userId, usedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  createPasswordResetOtp(data: Prisma.PasswordResetOtpUncheckedCreateInput) {
    return prisma.passwordResetOtp.create({ data });
  }

  updatePasswordResetOtp(id: string, data: Prisma.PasswordResetOtpUpdateInput) {
    return prisma.passwordResetOtp.update({ where: { id }, data });
  }

  listUsers(params: { role?: UserRole; isBlocked?: boolean; skip: number; take: number }) {
    const where: Prisma.UserWhereInput = {
      ...(params.role ? { role: params.role } : {}),
      ...(params.isBlocked !== undefined ? { isBlocked: params.isBlocked } : {}),
    };
    return prisma.$transaction([
      prisma.user.findMany({
        where,
        skip: params.skip,
        take: params.take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          isBlocked: true,
          blockedReason: true,
          loyaltyPoints: true,
          createdAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);
  }
}