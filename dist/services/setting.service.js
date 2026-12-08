"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingService = void 0;
const setting_repository_1 = require("../repositories/setting.repository");
const app_error_1 = require("../utils/app-error");
const validators_1 = require("../utils/validators");
class SettingService {
    settingRepo = new setting_repository_1.SettingRepository();
    async getPublicShopInfo() {
        const setting = await this.settingRepo.getShopSetting();
        if (!setting) {
            throw new app_error_1.AppError('Chưa khởi tạo cấu hình cửa hàng', 404);
        }
        return setting;
    }
    async updateShopSetting(input) {
        if (input.zaloContactUrl !== undefined && !(0, validators_1.isValidZaloContactUrl)(input.zaloContactUrl)) {
            throw new app_error_1.AppError('Link Zalo chỉ chấp nhận định dạng https:// hoặc zalo.me/...', 400);
        }
        if (input.shopName !== undefined && !input.shopName.trim()) {
            throw new app_error_1.AppError('Tên quán không được để trống', 400);
        }
        const numericFields = [
            'defaultLowStockThreshold',
            'bestSellerDailyTarget',
            'newDrinkDays',
            'maxPendingOrdersPerCustomer',
            'pendingOrderExpireMinutes',
            'pointsPerOrder',
        ];
        for (const field of numericFields) {
            if (input[field] !== undefined && Number(input[field]) < 0) {
                throw new app_error_1.AppError(`Giá trị ${field} không được âm`, 400);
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
    createDeliveryZone(input) {
        const name = input.name?.trim();
        if (!name)
            throw new app_error_1.AppError('Tên khu vực giao hàng là bắt buộc', 400);
        if (input.shippingFee !== undefined && Number(input.shippingFee) < 0) {
            throw new app_error_1.AppError('Phí giao hàng không được âm', 400);
        }
        return this.settingRepo.createDeliveryZone({
            name,
            shippingFee: Number(input.shippingFee ?? 0),
            etaMinutes: Number(input.etaMinutes ?? 30),
            isActive: input.isActive ?? true,
            sortOrder: Number(input.sortOrder ?? 0),
        });
    }
    async updateDeliveryZone(id, input) {
        const existing = await this.settingRepo.findDeliveryZoneById(id);
        if (!existing)
            throw new app_error_1.AppError('Không tìm thấy khu vực giao hàng', 404);
        if (input.shippingFee !== undefined && Number(input.shippingFee) < 0) {
            throw new app_error_1.AppError('Phí giao hàng không được âm', 400);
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
exports.SettingService = SettingService;
