"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateUserBlockStatus = exports.updateUserRole = exports.getAllUsers = void 0;
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
const getAllUsers = async (params) => {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(50, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;
    const where = {};
    if (params.role)
        where.role = params.role;
    if (params.isBlocked !== undefined)
        where.isBlocked = params.isBlocked;
    if (params.q && params.q.trim()) {
        const keyword = params.q.trim();
        where.OR = [
            { email: { contains: keyword } },
            { fullName: { contains: keyword } },
            { phone: { contains: keyword } },
        ];
    }
    const [items, total] = await Promise.all([
        prisma_1.prisma.user.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                email: true,
                fullName: true,
                phone: true,
                role: true,
                isBlocked: true,
                blockedReason: true,
                blockedAt: true,
                loyaltyPoints: true,
                createdAt: true,
            },
        }),
        prisma_1.prisma.user.count({ where }),
    ]);
    return {
        items,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
exports.getAllUsers = getAllUsers;
const updateUserRole = async (actorId, targetUserId, newRole) => {
    if (actorId === targetUserId) {
        throw new app_error_1.AppError('Không thể tự thay đổi quyền của chính tài khoản SUPER_ADMIN đang đăng nhập.', 400);
    }
    if (!['CUSTOMER', 'ADMIN'].includes(newRole)) {
        throw new app_error_1.AppError('Role hợp lệ chỉ có thể là CUSTOMER hoặc ADMIN.', 400);
    }
    const targetUser = await prisma_1.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
        throw new app_error_1.AppError('Không tìm thấy tài khoản mục tiêu.', 404);
    }
    if (targetUser.role === 'SUPER_ADMIN') {
        throw new app_error_1.AppError('Không thể thay đổi quyền của tài khoản SUPER_ADMIN khác.', 403);
    }
    return prisma_1.prisma.user.update({
        where: { id: targetUserId },
        data: { role: newRole },
        select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            isBlocked: true,
        },
    });
};
exports.updateUserRole = updateUserRole;
const updateUserBlockStatus = async (actorId, actorRole, targetUserId, isBlocked, blockedReason) => {
    if (actorId === targetUserId) {
        throw new app_error_1.AppError('Không thể tự khóa tài khoản của chính mình.', 400);
    }
    const targetUser = await prisma_1.prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) {
        throw new app_error_1.AppError('Không tìm thấy tài khoản mục tiêu.', 404);
    }
    if (targetUser.role === 'SUPER_ADMIN') {
        throw new app_error_1.AppError('Không thể khóa tài khoản SUPER_ADMIN.', 403);
    }
    if (actorRole !== 'SUPER_ADMIN' && targetUser.role !== 'CUSTOMER') {
        throw new app_error_1.AppError('Chỉ SUPER_ADMIN mới có quyền khóa/mở khóa tài khoản ADMIN.', 403);
    }
    return prisma_1.prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
            where: { id: targetUserId },
            data: {
                isBlocked,
                blockedReason: isBlocked ? blockedReason?.trim() || 'Vi phạm quy định đặt hàng' : null,
                blockedAt: isBlocked ? new Date() : null,
            },
            select: {
                id: true,
                email: true,
                fullName: true,
                role: true,
                isBlocked: true,
                blockedReason: true,
                blockedAt: true,
            },
        });
        if (isBlocked) {
            await tx.refreshToken.updateMany({
                where: { userId: targetUserId, revokedAt: null },
                data: { revokedAt: new Date() },
            });
        }
        return user;
    });
};
exports.updateUserBlockStatus = updateUserBlockStatus;
