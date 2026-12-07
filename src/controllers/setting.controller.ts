import { Request, Response } from 'express';
import { SettingService } from '../services/setting.service';

const settingService = new SettingService();

export class SettingController {
  async getPublicSettings(_req: Request, res: Response) {
    const data = await settingService.getPublicShopInfo();
    res.json({ success: true, data });
  }

  async updateSettings(req: Request, res: Response) {
    const data = await settingService.updateShopSetting(req.body);
    res.json({ success: true, data });
  }

  async getPublicZones(_req: Request, res: Response) {
    const data = await settingService.listDeliveryZones(false);
    res.json({ success: true, data });
  }

  async adminGetZones(_req: Request, res: Response) {
    const data = await settingService.listDeliveryZones(true);
    res.json({ success: true, data });
  }

  async createZone(req: Request, res: Response) {
    const data = await settingService.createDeliveryZone(req.body);
    res.status(201).json({ success: true, data });
  }

  async updateZone(req: Request, res: Response) {
    const data = await settingService.updateDeliveryZone(String(req.params.id), req.body);
    res.json({ success: true, data });
  }
}