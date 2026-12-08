"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const prisma_1 = require("../config/prisma");
class UserRepository {
    findById(id) {
        return prisma_1.prisma.user.findUnique({
            where: { id },
            include: { defaultZone: true },
        });
    }
    findByEmail(email) {
        return prisma_1.prisma.user.findUnique({ where: { email } });
    }
    findByGoogleId(googleId) {
        return prisma_1.prisma.user.findUnique({ where: { googleId } });
    }
    createUser(data) {
        return prisma_1.prisma.user.create({ data });
    }
    updateUser(id, data) {
        return prisma_1.prisma.user.update({ where: { id }, data });
    }
    createRefreshToken(data) {
        return prisma_1.prisma.refreshToken.create({ data });
    }
    findRefreshTokenByHash(tokenHash) {
        return prisma_1.prisma.refreshToken.findUnique({
            where: { tokenHash },
            include: { user: true },
        });
    }
    revokeRefreshTokenById(id) {
        return prisma_1.prisma.refreshToken.update({
            where: { id },
            data: { revokedAt: new Date() },
        });
    }
    revokeAllUserRefreshTokens(userId) {
        return prisma_1.prisma.refreshToken.updateMany({
            where: { userId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }
    getLatestPasswordResetOtp(userId) {
        return prisma_1.prisma.passwordResetOtp.findFirst({
            where: { userId, usedAt: null },
            orderBy: { createdAt: 'desc' },
        });
    }
    createPasswordResetOtp(data) {
        return prisma_1.prisma.passwordResetOtp.create({ data });
    }
    updatePasswordResetOtp(id, data) {
        return prisma_1.prisma.passwordResetOtp.update({ where: { id }, data });
    }
    listUsers(params) {
        const where = {
            ...(params.role ? { role: params.role } : {}),
            ...(params.isBlocked !== undefined ? { isBlocked: params.isBlocked } : {}),
        };
        return prisma_1.prisma.$transaction([
            prisma_1.prisma.user.findMany({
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
            prisma_1.prisma.user.count({ where }),
        ]);
    }
}
exports.UserRepository = UserRepository;
