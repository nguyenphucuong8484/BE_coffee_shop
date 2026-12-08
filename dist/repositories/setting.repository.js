"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingRepository = void 0;
const prisma_1 = require("../config/prisma");
class SettingRepository {
    getShopSetting() {
        return prisma_1.prisma.shopSetting.findUnique({ where: { id: 1 } });
    }
    upsertShopSetting(data) {
        return prisma_1.prisma.shopSetting.upsert({
            where: { id: 1 },
            update: data,
            create: {
                id: 1,
                shopName: data.shopName || 'Cà Phê Phố Nhỏ',
            },
        });
    }
    listDeliveryZones(includeInactive = false) {
        return prisma_1.prisma.deliveryZone.findMany({
            where: includeInactive ? {} : { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        });
    }
    findDeliveryZoneById(id) {
        return prisma_1.prisma.deliveryZone.findUnique({ where: { id } });
    }
    createDeliveryZone(data) {
        return prisma_1.prisma.deliveryZone.create({ data });
    }
    updateDeliveryZone(id, data) {
        return prisma_1.prisma.deliveryZone.update({ where: { id }, data });
    }
}
exports.SettingRepository = SettingRepository;
