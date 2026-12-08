"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoucherRepository = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../config/prisma");
class VoucherRepository {
    findById(id) {
        return prisma_1.prisma.voucher.findUnique({ where: { id } });
    }
    findByCode(code) {
        return prisma_1.prisma.voucher.findUnique({ where: { code } });
    }
    listPublicActive(now) {
        return prisma_1.prisma.voucher.findMany({
            where: {
                isActive: true,
                startsAt: { lte: now },
                expiresAt: { gt: now },
            },
            orderBy: { expiresAt: 'asc' },
        });
    }
    listAll() {
        return prisma_1.prisma.voucher.findMany({
            orderBy: { createdAt: 'desc' },
        });
    }
    create(data) {
        return prisma_1.prisma.voucher.create({ data });
    }
    update(id, data) {
        return prisma_1.prisma.voucher.update({ where: { id }, data });
    }
    countUserUsage(voucherId, userId) {
        return prisma_1.prisma.order.count({
            where: {
                voucherId,
                userId,
                status: { not: client_1.OrderStatus.CANCELLED },
            },
        });
    }
}
exports.VoucherRepository = VoucherRepository;
