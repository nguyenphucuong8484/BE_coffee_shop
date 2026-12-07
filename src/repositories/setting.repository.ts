import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export class SettingRepository {
  getShopSetting() {
    return prisma.shopSetting.findUnique({ where: { id: 1 } });
  }

  upsertShopSetting(data: Prisma.ShopSettingUpdateInput) {
    return prisma.shopSetting.upsert({
      where: { id: 1 },
      update: data,
      create: {
        id: 1,
        shopName: (data.shopName as string) || 'Cà Phê Phố Nhỏ',
      },
    });
  }

  listDeliveryZones(includeInactive = false) {
    return prisma.deliveryZone.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  findDeliveryZoneById(id: string) {
    return prisma.deliveryZone.findUnique({ where: { id } });
  }

  createDeliveryZone(data: Prisma.DeliveryZoneCreateInput) {
    return prisma.deliveryZone.create({ data });
  }

  updateDeliveryZone(id: string, data: Prisma.DeliveryZoneUpdateInput) {
    return prisma.deliveryZone.update({ where: { id }, data });
  }
}