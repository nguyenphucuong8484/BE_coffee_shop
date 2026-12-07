import { SettingRepository } from '../repositories/setting.repository';
import { AppError } from '../utils/app-error';
import { isValidZaloContactUrl } from '../utils/validators';

export class SettingService {
  private settingRepo = new SettingRepository();

  async getPublicShopInfo() {
    const setting = await this.settingRepo.getShopSetting();
    if (!setting) {
      throw new AppError('Chưa khởi tạo cấu hình cửa hàng', 404);
    }
    return setting;
  }

  async updateShopSetting(input: {
    shopName?: string;
    phone?: string | null;
    address?: string | null;
    isAcceptingOrders?: boolean;
    closedMessage?: string | null;
    zaloEnabled?: boolean;
    zaloContactUrl?: string | null;
    zaloNote?: string | null;
    bankName?: string | null;
    bankAccountNumber?: string | null;
    bankAccountHolder?: string | null;
    bankQrImageUrl?: string | null;
    bankTransferNote?: string | null;
    defaultLowStockThreshold?: number;
    bestSellerDailyTarget?: number;
    newDrinkDays?: number;
    maxPendingOrdersPerCustomer?: number;
    pendingOrderExpireMinutes?: number;
    pointsPerOrder?: number;
    pointsEarnEnabled?: boolean;
  }) {
    if (input.zaloContactUrl !== undefined && !isValidZaloContactUrl(input.zaloContactUrl)) {
      throw new AppError('Link Zalo chỉ chấp nhận định dạng https:// hoặc zalo.me/...', 400);
    }

    if (input.shopName !== undefined && !input.shopName.trim()) {
      throw new AppError('Tên quán không được để trống', 400);
    }

    const numericFields = [
      'defaultLowStockThreshold',
      'bestSellerDailyTarget',
      'newDrinkDays',
      'maxPendingOrdersPerCustomer',
      'pendingOrderExpireMinutes',
      'pointsPerOrder',
    ] as const;

    for (const field of numericFields) {
      if (input[field] !== undefined && Number(input[field]) < 0) {
        throw new AppError(`Giá trị ${field} không được âm`, 400);
      }
    }

    return this.settingRepo.upsertShopSetting({
      ...(input.shopName !== undefined ? { shopName: input.shopName.trim() } : {}),
      ...(input.phone !== undefined ? { phone: input.phone?.trim() || null } : {}),
      ...(input.address !== undefined ? { address: input.address?.trim() || null } : {}),
      ...(input.isAcceptingOrders !== undefined ? { isAcceptingOrders: Boolean(input.isAcceptingOrders) } : {}),
      ...(input.closedMessage !== undefined ? { closedMessage: input.closedMessage?.trim() || null } : {}),
      ...(input.zaloEnabled !== undefined ? { zaloEnabled: Boolean(input.zaloEnabled) } : {}),
      ...(input.zaloContactUrl !== undefined ? { zaloContactUrl: input.zaloContactUrl?.trim() || null } : {}),
      ...(input.zaloNote !== undefined ? { zaloNote: input.zaloNote?.trim() || null } : {}),
      ...(input.bankName !== undefined ? { bankName: input.bankName?.trim() || null } : {}),
      ...(input.bankAccountNumber !== undefined
        ? { bankAccountNumber: input.bankAccountNumber?.trim() || null }
        : {}),
      ...(input.bankAccountHolder !== undefined
        ? { bankAccountHolder: input.bankAccountHolder?.trim() || null }
        : {}),
      ...(input.bankQrImageUrl !== undefined ? { bankQrImageUrl: input.bankQrImageUrl?.trim() || null } : {}),
      ...(input.bankTransferNote !== undefined ? { bankTransferNote: input.bankTransferNote?.trim() || null } : {}),
      ...(input.defaultLowStockThreshold !== undefined
        ? { defaultLowStockThreshold: Number(input.defaultLowStockThreshold) }
        : {}),
      ...(input.bestSellerDailyTarget !== undefined
        ? { bestSellerDailyTarget: Number(input.bestSellerDailyTarget) }
        : {}),
      ...(input.newDrinkDays !== undefined ? { newDrinkDays: Number(input.newDrinkDays) } : {}),
      ...(input.maxPendingOrdersPerCustomer !== undefined
        ? { maxPendingOrdersPerCustomer: Number(input.maxPendingOrdersPerCustomer) }
        : {}),
      ...(input.pendingOrderExpireMinutes !== undefined
        ? { pendingOrderExpireMinutes: Number(input.pendingOrderExpireMinutes) }
        : {}),
      ...(input.pointsPerOrder !== undefined ? { pointsPerOrder: Number(input.pointsPerOrder) } : {}),
      ...(input.pointsEarnEnabled !== undefined ? { pointsEarnEnabled: Boolean(input.pointsEarnEnabled) } : {}),
    });
  }

  // --- DELIVERY ZONE ---
  listDeliveryZones(isAdmin = false) {
    return this.settingRepo.listDeliveryZones(isAdmin);
  }

  createDeliveryZone(input: {
    name: string;
    shippingFee?: number;
    etaMinutes?: number;
    isActive?: boolean;
    sortOrder?: number;
  }) {
    const name = input.name?.trim();
    if (!name) throw new AppError('Tên khu vực giao hàng là bắt buộc', 400);
    if (input.shippingFee !== undefined && Number(input.shippingFee) < 0) {
      throw new AppError('Phí giao hàng không được âm', 400);
    }

    return this.settingRepo.createDeliveryZone({
      name,
      shippingFee: Number(input.shippingFee ?? 0),
      etaMinutes: Number(input.etaMinutes ?? 30),
      isActive: input.isActive ?? true,
      sortOrder: Number(input.sortOrder ?? 0),
    });
  }

  async updateDeliveryZone(
    id: string,
    input: {
      name?: string;
      shippingFee?: number;
      etaMinutes?: number;
      isActive?: boolean;
      sortOrder?: number;
    }
  ) {
    const existing = await this.settingRepo.findDeliveryZoneById(id);
    if (!existing) throw new AppError('Không tìm thấy khu vực giao hàng', 404);

    if (input.shippingFee !== undefined && Number(input.shippingFee) < 0) {
      throw new AppError('Phí giao hàng không được âm', 400);
    }

    return this.settingRepo.updateDeliveryZone(id, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.shippingFee !== undefined ? { shippingFee: Number(input.shippingFee) } : {}),
      ...(input.etaMinutes !== undefined ? { etaMinutes: Number(input.etaMinutes) } : {}),
      ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
    });
  }
}