import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { UserRepository } from '../repositories/user.repository';
import { UserRole } from '@prisma/client';

const authService = new AuthService();
const userRepo = new UserRepository();

function getDeviceMeta(req: Request) {
  return {
    deviceInfo: req.headers['user-agent'],
    ipAddress: req.ip,
  };
}

export class AuthController {
  async register(req: Request, res: Response) {
    const data = await authService.register(req.body, getDeviceMeta(req));
    res.status(201).json({ success: true, data });
  }

  async login(req: Request, res: Response) {
    const data = await authService.login(req.body, getDeviceMeta(req));
    res.json({ success: true, data });
  }

  async googleLogin(req: Request, res: Response) {
    const data = await authService.loginWithGoogle(req.body.idToken, getDeviceMeta(req));
    res.json({ success: true, data });
  }

  async refresh(req: Request, res: Response) {
    const data = await authService.refreshToken(req.body.refreshToken, getDeviceMeta(req));
    res.json({ success: true, data });
  }

  async logout(req: Request, res: Response) {
    await authService.logout(req.body.refreshToken);
    res.json({ success: true, message: 'Đăng xuất thành công' });
  }

  async logoutAll(req: Request, res: Response) {
    await authService.logoutAllDevices(req.user!.userId);
    res.json({ success: true, message: 'Đã đăng xuất khỏi tất cả thiết bị' });
  }

  async getMe(req: Request, res: Response) {
    const data = await authService.getProfile(req.user!.userId);
    res.json({ success: true, data });
  }

  async updateMe(req: Request, res: Response) {
    const data = await authService.updateProfile(req.user!.userId, req.body);
    res.json({ success: true, data });
  }

  async changePassword(req: Request, res: Response) {
    await authService.changePassword(req.user!.userId, req.body.oldPassword, req.body.newPassword);
    res.json({ success: true, message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' });
  }

async forgotPassword(req: Request, res: Response) {
  const result = await authService.requestForgotPasswordOtp(req.body?.email);
  res.json({ success: true, ...result });
}

  async resetPassword(req: Request, res: Response) {
    const result = await authService.resetPasswordWithOtp(req.body);
    res.json({ success: true, ...result });
  }

  // Admin quản lý khách hàng
  async listCustomers(req: Request, res: Response) {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const isBlocked =
      req.query.isBlocked === 'true' ? true : req.query.isBlocked === 'false' ? false : undefined;

    const [items, total] = await userRepo.listUsers({
      role: UserRole.CUSTOMER,
      isBlocked,
      skip: (page - 1) * limit,
      take: limit,
    });
    res.json({ success: true, data: { items, total, page, limit } });
  }

async toggleBlockUser(req: Request, res: Response) {
    const data = await authService.setUserBlockStatus(
      String(req.params.id),
      Boolean(req.body.isBlocked),
      req.body.reason
    );
    res.json({ success: true, data });
  }
}