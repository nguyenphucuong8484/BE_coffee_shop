"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderRepository = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../config/prisma");
class OrderRepository {
    findById(id) {
        return prisma_1.prisma.order.findUnique({
            where: { id },
            include: {
                customer: { select: { id: true, email: true, fullName: true, phone: true } },
                deliveryZone: true,
                voucher: { select: { id: true, code: true, discountType: true, discountValue: true } },
                paymentConfirmedBy: { select: { id: true, fullName: true, email: true } },
                items: {
                    include: {
                        toppings: true,
                    },
                },
                replacementOrders: {
                    select: { id: true, orderCode: true, status: true, createdAt: true },
                },
            },
        });
    }
    findByOrderCode(orderCode) {
        return prisma_1.prisma.order.findUnique({
            where: { orderCode },
            include: {
                items: { include: { toppings: true } },
                deliveryZone: true,
            },
        });
    }
    countActivePendingByUser(customerId) {
        return prisma_1.prisma.order.count({
            where: {
                customerId,
                orderType: client_1.OrderType.NORMAL,
                status: client_1.OrderStatus.PENDING,
            },
        });
    }
    async listByUser(customerId, skip, take) {
        const where = { customerId };
        return prisma_1.prisma.$transaction([
            prisma_1.prisma.order.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: 'desc' },
                include: {
                    items: { include: { toppings: true } },
                    deliveryZone: { select: { id: true, name: true, etaMinutes: true } },
                },
            }),
            prisma_1.prisma.order.count({ where }),
        ]);
    }
    async listAllAdmin(params) {
        const where = {
            ...(params.status ? { status: params.status } : {}),
            ...(params.q
                ? {
                    OR: [
                        { orderCode: { contains: params.q } },
                        { customerNameSnapshot: { contains: params.q } },
                        { customerPhoneSnapshot: { contains: params.q } },
                    ],
                }
                : {}),
        };
        return prisma_1.prisma.$transaction([
            prisma_1.prisma.order.findMany({
                where,
                skip: params.skip,
                take: params.take,
                orderBy: { createdAt: 'desc' },
                include: {
                    customer: { select: { id: true, email: true, fullName: true, phone: true } },
                    items: { include: { toppings: true } },
                    deliveryZone: { select: { id: true, name: true } },
                },
            }),
            prisma_1.prisma.order.count({ where }),
        ]);
    }
}
exports.OrderRepository = OrderRepository;
