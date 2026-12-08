"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const auth_service_1 = require("../services/auth.service");
const user_repository_1 = require("../repositories/user.repository");
const client_1 = require("@prisma/client");
const authService = new auth_service_1.AuthService();
const userRepo = new user_repository_1.UserRepository();
function getDeviceMeta(req) {
    return {
        deviceInfo: req.headers['user-agent'],
        ipAddress: req.ip,
    };
}
class AuthController {
    async register(req, res) {
        const data = await authService.register(req.body, getDeviceMeta(req));
        res.status(201).json({ success: true, data });
    }
    async login(req, res) {
        const data = await authService.login(req.body, getDeviceMeta(req));
        res.json({ success: true, data });
    }
    async googleLogin(req, res) {
        const data = await authService.loginWithGoogle(req.body.idToken, getDeviceMeta(req));
        res.json({ success: true, data });
    }
    async refresh(req, res) {
        const data = await authService.refreshToken(req.body.refreshToken, getDeviceMeta(req));
        res.json({ success: true, data });
    }
    async logout(req, res) {
        await authService.logout(req.body.refreshToken);
        res.json({ success: true, message: 'Đăng xuất thành công' });
    }
    async logoutAll(req, res) {
        await authService.logoutAllDevices(req.user.userId);
        res.json({ success: true, message: 'Đã đăng xuất khỏi tất cả thiết bị' });
    }
    async getMe(req, res) {
        const data = await authService.getProfile(req.user.userId);
        res.json({ success: true, data });
    }
    async updateMe(req, res) {
        const data = await authService.updateProfile(req.user.userId, req.body);
        res.json({ success: true, data });
    }
    async changePassword(req, res) {
        await authService.changePassword(req.user.userId, req.body.oldPassword, req.body.newPassword);
        res.json({ success: true, message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' });
    }
    async forgotPassword(req, res) {
        const result = await authService.requestForgotPasswordOtp(req.body?.email);
        res.json({ success: true, ...result });
    }
    async resetPassword(req, res) {
        const result = await authService.resetPasswordWithOtp(req.body);
        res.json({ success: true, ...result });
    }
    // Admin quản lý danh sách khách hàng / tài khoản
    async listCustomers(req, res) {
        const page = Math.max(1, Number(req.query.page || 1));
        const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
        const isBlocked = req.query.isBlocked === 'true' ? true : req.query.isBlocked === 'false' ? false : undefined;
        const role = req.query.role && Object.values(client_1.UserRole).includes(req.query.role)
            ? req.query.role
            : undefined;
        const [items, total] = await userRepo.listUsers({
            role,
            isBlocked,
            skip: (page - 1) * limit,
            take: limit,
        });
        res.json({ success: true, data: { items, total, page, limit } });
    }
    async toggleBlockUser(req, res) {
        const { isBlocked, blockedReason } = req.body;
        const data = await authService.setUserBlockStatus(req.user.userId, req.user.role, String(req.params.id), Boolean(isBlocked), blockedReason);
        res.json({ success: true, data });
    }
    async updateUserRole(req, res) {
        const { role } = req.body;
        const data = await authService.updateUserRole(req.user.userId, String(req.params.id), role);
        res.json({ success: true, data });
    }
}
exports.AuthController = AuthController;
