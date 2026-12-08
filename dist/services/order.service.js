"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderService = void 0;
const client_1 = require("@prisma/client");
const prisma_1 = require("../config/prisma");
const order_repository_1 = require("../repositories/order.repository");
const voucher_service_1 = require("./voucher.service");
const app_error_1 = require("../utils/app-error");
class OrderService {
    orderRepo = new order_repository_1.OrderRepository();
    voucherService = new voucher_service_1.VoucherService();
    generateOrderCode(prefix = 'ORD') {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const rand = Math.floor(1000 + Math.random() * 9000);
        return `${prefix}-${y}${m}${d}-${rand}`;
    }
    // ================= CUSTOMER CREATE ORDER =================
    async createOrder(customerId, input) {
        if (!input.items || !Array.isArray(input.items) || input.items.length === 0) {
            throw new app_error_1.AppError('Giỏ hàng phải có ít nhất 1 món', 400);
        }
        const customerNameSnapshot = (input.customerName || input.recipientName)?.trim();
        const customerPhoneSnapshot = (input.customerPhone || input.recipientPhone)?.trim();
        const shippingAddressSnapshot = (input.shippingAddress || input.deliveryAddress)?.trim();
        if (!customerNameSnapshot || !customerPhoneSnapshot || !shippingAddressSnapshot || !input.deliveryZoneId) {
            throw new app_error_1.AppError('Vui lòng nhập đầy đủ khu vực, tên, SĐT và địa chỉ nhận hàng', 400);
        }
        const setting = await prisma_1.prisma.shopSetting.findUnique({ where: { id: 1 } });
        if (setting && !setting.isAcceptingOrders) {
            throw new app_error_1.AppError(setting.closedMessage || 'Cửa hàng hiện tạm ngưng nhận đơn trực tuyến', 400, 'SHOP_CLOSED');
        }
        const maxPending = setting?.maxPendingOrdersPerCustomer ?? 3;
        const currentPending = await this.orderRepo.countActivePendingByUser(customerId);
        if (currentPending >= maxPending) {
            throw new app_error_1.AppError(`Bạn đang có ${currentPending} đơn chờ xử lý. Vui lòng hoàn tất hoặc hủy bớt trước khi đặt thêm`, 400, 'MAX_PENDING_ORDERS_REACHED');
        }
        const zone = await prisma_1.prisma.deliveryZone.findFirst({
            where: { id: input.deliveryZoneId, isActive: true },
        });
        if (!zone) {
            throw new app_error_1.AppError('Khu vực giao hàng không hợp lệ hoặc tạm ngưng phục vụ', 400);
        }
        let subtotalAmount = 0;
        const drinkQtyToDeduct = {};
        const toppingQtyToDeduct = {};
        const preparedItems = [];
        for (const rawItem of input.items) {
            const qty = Number(rawItem.quantity);
            if (!rawItem.drinkId || !Number.isInteger(qty) || qty <= 0 || qty > 50) {
                throw new app_error_1.AppError('Số lượng mỗi món phải là số nguyên từ 1 đến 50', 400);
            }
            const drink = await prisma_1.prisma.drink.findFirst({
                where: { id: rawItem.drinkId, isDeleted: false, isAvailable: true, category: { isActive: true } },
                include: {
                    sizes: { where: { isActive: true } },
                    drinkToppings: { include: { topping: true } },
                },
            });
            if (!drink) {
                throw new app_error_1.AppError(`Món (${rawItem.drinkId}) không tồn tại hoặc đã ngưng bán`, 400);
            }
            const selectedSize = rawItem.sizeId
                ? drink.sizes.find((s) => s.id === rawItem.sizeId)
                : drink.sizes.find((s) => s.isDefault) || drink.sizes[0];
            if (!selectedSize) {
                throw new app_error_1.AppError(`Kích cỡ không hợp lệ cho món ${drink.name}`, 400);
            }
            const uniqueToppingIds = Array.from(new Set(rawItem.toppingIds || []));
            const allowedToppingMap = {};
            for (const dt of drink.drinkToppings) {
                if (dt.topping.isAvailable) {
                    allowedToppingMap[dt.topping.id] = dt.topping;
                }
            }
            const itemToppings = [];
            let toppingsUnitTotal = 0;
            for (const tId of uniqueToppingIds) {
                const top = allowedToppingMap[tId];
                if (!top) {
                    throw new app_error_1.AppError(`Topping không hợp lệ hoặc hết hàng cho món ${drink.name}`, 400);
                }
                const tPrice = Number(top.price);
                toppingsUnitTotal += tPrice;
                itemToppings.push({
                    toppingId: top.id,
                    toppingNameSnapshot: top.name,
                    toppingPriceSnapshot: tPrice,
                    quantity: 1,
                });
                toppingQtyToDeduct[top.id] = (toppingQtyToDeduct[top.id] || 0) + qty;
            }
            drinkQtyToDeduct[drink.id] = (drinkQtyToDeduct[drink.id] || 0) + qty;
            const unitPriceSnapshot = Number(drink.basePrice) + Number(selectedSize.priceDelta);
            const lineTotal = (unitPriceSnapshot + toppingsUnitTotal) * qty;
            subtotalAmount += lineTotal;
            preparedItems.push({
                drinkId: drink.id,
                drinkSizeId: selectedSize.id,
                drinkNameSnapshot: drink.name,
                drinkImageUrlSnapshot: drink.imageUrl,
                sizeNameSnapshot: selectedSize.name,
                unitPriceSnapshot,
                quantity: qty,
                lineTotal,
                toppings: itemToppings,
            });
        }
        let voucherId = null;
        let voucherCodeSnapshot = null;
        let discountAmount = 0;
        if (input.voucherCode && input.voucherCode.trim()) {
            const evaluated = await this.voucherService.evaluateVoucher(input.voucherCode, subtotalAmount, customerId);
            voucherId = evaluated.voucher.id;
            voucherCodeSnapshot = evaluated.voucher.code;
            discountAmount = evaluated.discountAmount;
        }
        const shippingFeeSnapshot = Number(zone.shippingFee);
        const totalAmount = Math.max(0, subtotalAmount - discountAmount + shippingFeeSnapshot);
        const paymentMethod = input.paymentMethod || client_1.PaymentMethod.BANK_TRANSFER;
        const orderCode = this.generateOrderCode('ORD');
        const expireMinutes = setting?.pendingOrderExpireMinutes ?? 30;
        const expiresAt = paymentMethod === client_1.PaymentMethod.BANK_TRANSFER
            ? new Date(Date.now() + expireMinutes * 60 * 1000)
            : null;
        const deliveryNoteRaw = (input.deliveryNote || input.customerNote)?.trim() || null;
        const createdOrder = await prisma_1.prisma.$transaction(async (tx) => {
            for (const [dId, neededQty] of Object.entries(drinkQtyToDeduct)) {
                const dRecord = await tx.drink.findUnique({ where: { id: dId } });
                if (!dRecord)
                    throw new app_error_1.AppError('Món không tồn tại', 400);
                if (dRecord.stockQuantity !== null) {
                    const updated = await tx.drink.updateMany({
                        where: { id: dId, stockQuantity: { gte: neededQty } },
                        data: { stockQuantity: { decrement: neededQty } },
                    });
                    if (updated.count === 0) {
                        throw new app_error_1.AppError(`Món "${dRecord.name}" không đủ số lượng tồn kho`, 400, 'OUT_OF_STOCK');
                    }
                }
            }
            for (const [tId, neededQty] of Object.entries(toppingQtyToDeduct)) {
                const tRecord = await tx.topping.findUnique({ where: { id: tId } });
                if (tRecord && tRecord.stockQuantity !== null) {
                    const updated = await tx.topping.updateMany({
                        where: { id: tId, stockQuantity: { gte: neededQty } },
                        data: { stockQuantity: { decrement: neededQty } },
                    });
                    if (updated.count === 0) {
                        throw new app_error_1.AppError(`Topping "${tRecord.name}" không đủ số lượng tồn kho`, 400, 'OUT_OF_STOCK');
                    }
                }
            }
            if (voucherId) {
                await tx.voucher.update({
                    where: { id: voucherId },
                    data: { usedCount: { increment: 1 } },
                });
            }
            const initialStatus = paymentMethod === client_1.PaymentMethod.COD ? client_1.OrderStatus.CONFIRMED : client_1.OrderStatus.PENDING;
            return tx.order.create({
                data: {
                    orderCode,
                    customerId,
                    orderType: client_1.OrderType.NORMAL,
                    customerNameSnapshot,
                    customerPhoneSnapshot,
                    shippingAddressSnapshot,
                    deliveryNoteSnapshot: deliveryNoteRaw,
                    deliveryZoneId: zone.id,
                    deliveryZoneNameSnapshot: zone.name,
                    shippingFeeSnapshot,
                    voucherId,
                    voucherCodeSnapshot,
                    discountAmount,
                    subtotalAmount,
                    totalAmount,
                    paymentMethod,
                    paymentStatus: client_1.PaymentStatus.UNPAID,
                    status: initialStatus,
                    expiresAt,
                    stockDeductedAt: new Date(),
                    items: {
                        create: preparedItems.map((it) => ({
                            drinkId: it.drinkId,
                            drinkSizeId: it.drinkSizeId,
                            drinkNameSnapshot: it.drinkNameSnapshot,
                            drinkImageUrlSnapshot: it.drinkImageUrlSnapshot,
                            sizeNameSnapshot: it.sizeNameSnapshot,
                            unitPriceSnapshot: it.unitPriceSnapshot,
                            quantity: it.quantity,
                            lineTotal: it.lineTotal,
                            toppings: {
                                create: it.toppings,
                            },
                        })),
                    },
                },
                include: {
                    items: { include: { toppings: true } },
                    deliveryZone: true,
                },
            });
        });
        return {
            order: createdOrder,
            paymentInstruction: paymentMethod === client_1.PaymentMethod.BANK_TRANSFER
                ? {
                    bankName: setting?.bankName,
                    bankAccountNumber: setting?.bankAccountNumber,
                    bankAccountHolder: setting?.bankAccountHolder,
                    bankQrImageUrl: setting?.bankQrImageUrl,
                    transferContent: `${orderCode} ${customerPhoneSnapshot}`,
                    amount: totalAmount,
                    expiresAt,
                }
                : null,
        };
    }
    // ================= CUSTOMER ACTIONS =================
    async getMyOrders(customerId, page = 1, limit = 15) {
        const safePage = Math.max(1, page);
        const safeLimit = Math.min(50, Math.max(1, limit));
        const [items, total] = await this.orderRepo.listByUser(customerId, (safePage - 1) * safeLimit, safeLimit);
        return { items, total, page: safePage, limit: safeLimit };
    }
    async getOrderDetailForUser(orderId, customerId, isAdmin = false) {
        const order = await this.orderRepo.findById(orderId);
        if (!order)
            throw new app_error_1.AppError('Không tìm thấy đơn hàng', 404);
        if (!isAdmin && order.customerId !== customerId) {
            throw new app_error_1.AppError('Bạn không có quyền xem đơn hàng này', 403);
        }
        return order;
    }
    // Khách báo đã chuyển khoản (ghi chú mã giao dịch để Admin C đối soát)
    async submitBankTransferProof(orderId, customerId, transferReference) {
        const order = await this.orderRepo.findById(orderId);
        if (!order)
            throw new app_error_1.AppError('Không tìm thấy đơn hàng', 404);
        if (order.customerId !== customerId)
            throw new app_error_1.AppError('Không có quyền thao tác đơn hàng này', 403);
        if (order.paymentMethod !== client_1.PaymentMethod.BANK_TRANSFER) {
            throw new app_error_1.AppError('Đơn hàng này không dùng phương thức chuyển khoản', 400);
        }
        if (order.status !== client_1.OrderStatus.PENDING) {
            throw new app_error_1.AppError('Chỉ có thể xác nhận chuyển khoản khi đơn đang chờ thanh toán', 400);
        }
        const proofTag = transferReference?.trim()
            ? `[Khách báo đã CK: ${transferReference.trim()}]`
            : '[Khách báo đã CK]';
        return prisma_1.prisma.order.update({
            where: { id: orderId },
            data: {
                deliveryNoteSnapshot: `${proofTag} ${order.deliveryNoteSnapshot || ''}`.trim(),
            },
            include: { items: { include: { toppings: true } } },
        });
    }
    // Khách tự hủy đơn khi quán chưa bắt đầu pha chế
    async cancelOrderByCustomer(orderId, customerId, reason) {
        const order = await this.orderRepo.findById(orderId);
        if (!order)
            throw new app_error_1.AppError('Không tìm thấy đơn hàng', 404);
        if (order.customerId !== customerId)
            throw new app_error_1.AppError('Không có quyền thao tác đơn hàng này', 403);
        if (order.status !== client_1.OrderStatus.PENDING) {
            throw new app_error_1.AppError('Đơn hàng đã được quán xác nhận hoặc đang pha chế, không thể tự hủy', 400);
        }
        return this.executeCancelAndRestock(order.id, reason || 'Khách hàng tự hủy đơn');
    }
    // ================= ADMIN ACTIONS & 3-WAY RECONCILIATION =================
    async listOrdersAdmin(query) {
        const page = Math.max(1, Number(query.page || 1));
        const limit = Math.min(50, Math.max(1, Number(query.limit || 20)));
        const [items, total] = await this.orderRepo.listAllAdmin({
            status: query.status,
            q: query.q?.trim(),
            skip: (page - 1) * limit,
            take: limit,
        });
        return { items, total, page, limit };
    }
    // Admin (C) duyệt đối soát chuyển khoản (xác nhận nhận tiền -> CONFIRMED)
    async verifyBankPayment(orderId, adminId, approved, note) {
        const order = await this.orderRepo.findById(orderId);
        if (!order)
            throw new app_error_1.AppError('Không tìm thấy đơn hàng', 404);
        if (order.status !== client_1.OrderStatus.PENDING) {
            throw new app_error_1.AppError('Trạng thái đơn hiện tại không thể đối soát thanh toán', 400);
        }
        if (!approved) {
            return prisma_1.prisma.order.update({
                where: { id: orderId },
                data: {
                    paymentStatus: client_1.PaymentStatus.UNPAID,
                    deliveryNoteByB: note?.trim() || 'Quán từ chối xác nhận chuyển khoản (chưa thấy tiền vào)',
                },
            });
        }
        return prisma_1.prisma.order.update({
            where: { id: orderId },
            data: {
                status: client_1.OrderStatus.CONFIRMED,
                paymentStatus: client_1.PaymentStatus.PAID,
                paymentConfirmedAt: new Date(),
                paymentConfirmedById: adminId,
                ...(note?.trim() ? { deliveryNoteByB: note.trim() } : {}),
            },
            include: { items: { include: { toppings: true } } },
        });
    }
    // Admin chuyển trạng thái vận hành & đối soát giao hàng (A - B - C)
    async updateOrderStatusByAdmin(orderId, adminId, input) {
        const order = await this.orderRepo.findById(orderId);
        if (!order)
            throw new app_error_1.AppError('Không tìm thấy đơn hàng', 404);
        if (order.status === client_1.OrderStatus.CANCELLED || order.status === client_1.OrderStatus.COMPLETED) {
            throw new app_error_1.AppError('Đơn hàng đã kết thúc (COMPLETED/CANCELLED), không thể đổi trạng thái', 400);
        }
        if (input.status === client_1.OrderStatus.CANCELLED || input.status === client_1.OrderStatus.FAILED_DELIVERY) {
            return this.executeCancelAndRestock(order.id, input.note || (input.status === client_1.OrderStatus.FAILED_DELIVERY ? 'Giao hàng thất bại' : 'Quán hủy đơn hàng'), input.status);
        }
        if (input.status === client_1.OrderStatus.COMPLETED) {
            const setting = await prisma_1.prisma.shopSetting.findUnique({ where: { id: 1 } });
            const shouldGrantPoints = order.orderType === client_1.OrderType.NORMAL &&
                !order.pointsGrantedAt &&
                (setting?.pointsEarnEnabled ?? true);
            const pointsToEarn = shouldGrantPoints ? setting?.pointsPerOrder ?? 10 : 0;
            const shouldCountSold = order.orderType === client_1.OrderType.NORMAL && !order.soldCountedAt;
            return prisma_1.prisma.$transaction(async (tx) => {
                if (shouldCountSold) {
                    for (const item of order.items) {
                        if (item.drinkId) {
                            await tx.drink.update({
                                where: { id: item.drinkId },
                                data: { soldCount: { increment: item.quantity } },
                            });
                        }
                    }
                }
                if (pointsToEarn > 0) {
                    await tx.user.update({
                        where: { id: order.customerId },
                        data: { loyaltyPoints: { increment: pointsToEarn } },
                    });
                    await tx.pointTransaction.create({
                        data: {
                            userId: order.customerId,
                            orderId: order.id,
                            type: client_1.PointTransactionType.EARN_ORDER,
                            pointsDelta: pointsToEarn,
                            note: `Tích điểm hoàn tất đơn hàng ${order.orderCode}`,
                        },
                    });
                }
                const isPaidNow = order.paymentMethod === client_1.PaymentMethod.COD || Boolean(input.collectCodPaid);
                return tx.order.update({
                    where: { id: order.id },
                    data: {
                        status: client_1.OrderStatus.COMPLETED,
                        remittedToShopAt: new Date(),
                        ...(shouldCountSold ? { soldCountedAt: new Date() } : {}),
                        ...(pointsToEarn > 0 ? { pointsGrantedAt: new Date() } : {}),
                        ...(isPaidNow && order.paymentStatus !== client_1.PaymentStatus.PAID
                            ? {
                                paymentStatus: client_1.PaymentStatus.PAID,
                                paymentConfirmedAt: new Date(),
                                paymentConfirmedById: adminId,
                            }
                            : {}),
                        ...(input.note?.trim() ? { deliveryNoteByB: input.note.trim() } : {}),
                    },
                    include: { items: { include: { toppings: true } } },
                });
            });
        }
        return prisma_1.prisma.order.update({
            where: { id: order.id },
            data: {
                status: input.status,
                ...(input.shipperName !== undefined ? { shipperName: input.shipperName.trim() || null } : {}),
                ...(input.shipperPhone !== undefined ? { shipperPhone: input.shipperPhone.trim() || null } : {}),
                ...(input.note?.trim() ? { deliveryNoteByB: input.note.trim() } : {}),
            },
            include: { items: { include: { toppings: true } } },
        });
    }
    // Tạo đơn đổi/bù (REPLACEMENT - 0đ) gắn với đơn gốc
    async createReplacementOrder(parentOrderId, _adminId, input) {
        const parent = await this.orderRepo.findById(parentOrderId);
        if (!parent)
            throw new app_error_1.AppError('Không tìm thấy đơn hàng gốc', 404);
        if (!input.items || input.items.length === 0) {
            throw new app_error_1.AppError('Đơn đổi/bù phải có ít nhất 1 món', 400);
        }
        const replacementCode = this.generateOrderCode('BU');
        return prisma_1.prisma.$transaction(async (tx) => {
            const itemsToCreate = [];
            for (const it of input.items) {
                const drink = await tx.drink.findUnique({ where: { id: it.drinkId } });
                if (!drink)
                    throw new app_error_1.AppError(`Món (${it.drinkId}) không tồn tại`, 400);
                const qty = Math.max(1, Number(it.quantity || 1));
                if (drink.stockQuantity !== null) {
                    const dec = await tx.drink.updateMany({
                        where: { id: drink.id, stockQuantity: { gte: qty } },
                        data: { stockQuantity: { decrement: qty } },
                    });
                    if (dec.count === 0) {
                        throw new app_error_1.AppError(`Món "${drink.name}" không đủ tồn kho để bù`, 400);
                    }
                }
                itemsToCreate.push({
                    drinkId: drink.id,
                    drinkNameSnapshot: drink.name,
                    drinkImageUrlSnapshot: drink.imageUrl,
                    sizeNameSnapshot: it.sizeName?.trim() || 'M',
                    unitPriceSnapshot: 0,
                    quantity: qty,
                    lineTotal: 0,
                });
            }
            return tx.order.create({
                data: {
                    orderCode: replacementCode,
                    customerId: parent.customerId,
                    orderType: client_1.OrderType.REPLACEMENT,
                    parentOrderId: parent.id,
                    customerNameSnapshot: parent.customerNameSnapshot,
                    customerPhoneSnapshot: parent.customerPhoneSnapshot,
                    shippingAddressSnapshot: parent.shippingAddressSnapshot,
                    deliveryNoteSnapshot: input.replacementReason?.trim()
                        ? `[Đơn bù cho ${parent.orderCode}] ${input.replacementReason.trim()}`
                        : `[Đơn bù cho ${parent.orderCode}]`,
                    deliveryZoneId: parent.deliveryZoneId,
                    deliveryZoneNameSnapshot: parent.deliveryZoneNameSnapshot,
                    shippingFeeSnapshot: 0,
                    discountAmount: 0,
                    subtotalAmount: 0,
                    totalAmount: 0,
                    paymentMethod: client_1.PaymentMethod.COD,
                    paymentStatus: client_1.PaymentStatus.PAID,
                    status: client_1.OrderStatus.CONFIRMED,
                    stockDeductedAt: new Date(),
                    items: { create: itemsToCreate },
                },
                include: { items: true },
            });
        });
    }
    async executeCancelAndRestock(orderId, cancelReason, targetStatus = client_1.OrderStatus.CANCELLED) {
        const order = await this.orderRepo.findById(orderId);
        if (!order)
            throw new app_error_1.AppError('Không tìm thấy đơn hàng', 404);
        return prisma_1.prisma.$transaction(async (tx) => {
            if (order.stockDeductedAt && !order.stockRestoredAt) {
                for (const item of order.items) {
                    if (item.drinkId) {
                        const drink = await tx.drink.findUnique({ where: { id: item.drinkId } });
                        if (drink && drink.stockQuantity !== null) {
                            await tx.drink.update({
                                where: { id: drink.id },
                                data: { stockQuantity: { increment: item.quantity } },
                            });
                        }
                    }
                    for (const top of item.toppings) {
                        if (top.toppingId) {
                            const topping = await tx.topping.findUnique({ where: { id: top.toppingId } });
                            if (topping && topping.stockQuantity !== null) {
                                await tx.topping.update({
                                    where: { id: topping.id },
                                    data: { stockQuantity: { increment: item.quantity * top.quantity } },
                                });
                            }
                        }
                    }
                }
            }
            if (order.voucherId) {
                await tx.voucher.updateMany({
                    where: { id: order.voucherId, usedCount: { gt: 0 } },
                    data: { usedCount: { decrement: 1 } },
                });
            }
            return tx.order.update({
                where: { id: order.id },
                data: {
                    status: targetStatus,
                    cancelReason,
                    cancelledAt: new Date(),
                    ...(order.stockDeductedAt && !order.stockRestoredAt ? { stockRestoredAt: new Date() } : {}),
                },
                include: { items: { include: { toppings: true } } },
            });
        });
    }
}
exports.OrderService = OrderService;
