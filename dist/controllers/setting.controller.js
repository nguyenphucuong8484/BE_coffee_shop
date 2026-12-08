"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingController = void 0;
const setting_service_1 = require("../services/setting.service");
const settingService = new setting_service_1.SettingService();
class SettingController {
    async getPublicSettings(_req, res) {
        const data = await settingService.getPublicShopInfo();
        res.json({ success: true, data });
    }
    async updateSettings(req, res) {
        const data = await settingService.updateShopSetting(req.body);
        res.json({ success: true, data });
    }
    async getPublicZones(_req, res) {
        const data = await settingService.listDeliveryZones(false);
        res.json({ success: true, data });
    }
    async adminGetZones(_req, res) {
        const data = await settingService.listDeliveryZones(true);
        res.json({ success: true, data });
    }
    async createZone(req, res) {
        const data = await settingService.createDeliveryZone(req.body);
        res.status(201).json({ success: true, data });
    }
    async updateZone(req, res) {
        const data = await settingService.updateDeliveryZone(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
}
exports.SettingController = SettingController;
