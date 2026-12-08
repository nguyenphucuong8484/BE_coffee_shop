"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const google_auth_library_1 = require("google-auth-library");
const client_1 = require("@prisma/client");
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
const mailer_1 = require("../config/mailer");
const user_repository_1 = require("../repositories/user.repository");
const app_error_1 = require("../utils/app-error");
const crypto_1 = require("../utils/crypto");
const googleClient = new google_auth_library_1.OAuth2Client(env_1.env.googleClientId);
class AuthService {
    userRepo = new user_repository_1.UserRepository();
    sanitizeUser(user) {
        return {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
            phone: user.phone,
            role: user.role,
            isBlocked: user.isBlocked,
            ...(user.blockedReason !== undefined ? { blockedReason: user.blockedReason } : {}),
            ...(user.blockedAt !== undefined ? { blockedAt: user.blockedAt } : {}),
            defaultAddress: user.defaultAddress,
            defaultDeliveryNote: user.defaultDeliveryNote,
            defaultZoneId: user.defaultZoneId,
            loyaltyPoints: user.loyaltyPoints,
            createdAt: user.createdAt,
        };
    }
    async issueTokenPair(userId, role, meta) {
        const accessToken = jsonwebtoken_1.default.sign({ userId, role }, env_1.env.jwtAccessSecret, {
            expiresIn: env_1.env.jwtAccessExpiresIn,
        });
        const refreshToken = jsonwebtoken_1.default.sign({ userId, role, nonce: `${Date.now()}-${Math.random()}` }, env_1.env.jwtRefreshSecret, { expiresIn: env_1.env.jwtRefreshExpiresIn });
        const decodedRefresh = jsonwebtoken_1.default.decode(refreshToken);
        const expiresAt = decodedRefresh?.exp
            ? new Date(decodedRefresh.exp * 1000)
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await this.userRepo.createRefreshToken({
            userId,
            tokenHash: (0, crypto_1.sha256)(refreshToken),
            deviceInfo: meta.deviceInfo?.slice(0, 255),
            ipAddress: meta.ipAddress?.slice(0, 45),
            expiresAt,
        });
        return { accessToken, refreshToken };
    }
    async register(input, meta) {
        const email = input.email.trim().toLowerCase();
        if (!email || !input.password || input.password.length < 6 || !input.fullName?.trim()) {
            throw new app_error_1.AppError('Email, họ tên và mật khẩu (tối thiểu 6 ký tự) là bắt buộc', 400);
        }
        const existing = await this.userRepo.findByEmail(email);
        if (existing) {
            throw new app_error_1.AppError('Email này đã được sử dụng', 409, 'EMAIL_EXISTS');
        }
        const passwordHash = await bcrypt_1.default.hash(input.password, 10);
        const user = await this.userRepo.createUser({
            email,
            passwordHash,
            fullName: input.fullName.trim(),
            phone: input.phone?.trim() || null,
            role: client_1.UserRole.CUSTOMER,
        });
        const tokens = await this.issueTokenPair(user.id, user.role, meta);
        return { user: this.sanitizeUser(user), ...tokens };
    }
    async login(input, meta) {
        const email = input.email?.trim().toLowerCase();
        if (!email || !input.password) {
            throw new app_error_1.AppError('Vui lòng nhập email và mật khẩu', 400);
        }
        const user = await this.userRepo.findByEmail(email);
        if (!user || !user.passwordHash) {
            throw new app_error_1.AppError('Email hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
        }
        if (user.isBlocked) {
            throw new app_error_1.AppError('Tài khoản của bạn đã bị khóa', 403, 'USER_BLOCKED');
        }
        const isMatch = await bcrypt_1.default.compare(input.password, user.passwordHash);
        if (!isMatch) {
            throw new app_error_1.AppError('Email hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
        }
        const tokens = await this.issueTokenPair(user.id, user.role, meta);
        return { user: this.sanitizeUser(user), ...tokens };
    }
    async loginWithGoogle(idToken, meta) {
        if (!env_1.env.googleClientId) {
            throw new app_error_1.AppError('Chưa cấu hình GOOGLE_CLIENT_ID trên server', 500);
        }
        if (!idToken) {
            throw new app_error_1.AppError('Thiếu Google idToken', 400);
        }
        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: env_1.env.googleClientId,
        });
        const payload = ticket.getPayload();
        if (!payload || !payload.email || !payload.sub) {
            throw new app_error_1.AppError('Không thể xác thực tài khoản Google', 401);
        }
        if (!payload.email_verified) {
            throw new app_error_1.AppError('Email Google chưa được xác minh', 403, 'GOOGLE_EMAIL_UNVERIFIED');
        }
        const email = payload.email.toLowerCase();
        let user = await this.userRepo.findByGoogleId(payload.sub);
        if (!user) {
            const existingByEmail = await this.userRepo.findByEmail(email);
            if (existingByEmail) {
                user = await this.userRepo.updateUser(existingByEmail.id, {
                    googleId: payload.sub,
                    fullName: existingByEmail.fullName || payload.name || email.split('@')[0],
                });
            }
            else {
                user = await this.userRepo.createUser({
                    email,
                    googleId: payload.sub,
                    fullName: payload.name || email.split('@')[0],
                    role: client_1.UserRole.CUSTOMER,
                });
            }
        }
        if (user.isBlocked) {
            throw new app_error_1.AppError('Tài khoản của bạn đã bị khóa', 403, 'USER_BLOCKED');
        }
        const tokens = await this.issueTokenPair(user.id, user.role, meta);
        return { user: this.sanitizeUser(user), ...tokens };
    }
    async refreshToken(rawRefreshToken, meta) {
        if (!rawRefreshToken) {
            throw new app_error_1.AppError('Thiếu refreshToken', 400);
        }
        try {
            jsonwebtoken_1.default.verify(rawRefreshToken, env_1.env.jwtRefreshSecret);
        }
        catch {
            throw new app_error_1.AppError('Refresh token không hợp lệ hoặc đã hết hạn', 401);
        }
        const tokenHash = (0, crypto_1.sha256)(rawRefreshToken);
        const stored = await this.userRepo.findRefreshTokenByHash(tokenHash);
        if (!stored || stored.revokedAt || stored.expiresAt <= new Date()) {
            throw new app_error_1.AppError('Phiên đăng nhập đã bị thu hồi hoặc hết hạn', 401);
        }
        if (stored.user.isBlocked) {
            throw new app_error_1.AppError('Tài khoản của bạn đã bị khóa', 403, 'USER_BLOCKED');
        }
        // Xoay vòng refresh token (thu hồi token cũ, cấp cặp token mới cho thiết bị hiện tại)
        await this.userRepo.revokeRefreshTokenById(stored.id);
        const tokens = await this.issueTokenPair(stored.user.id, stored.user.role, meta);
        return { user: this.sanitizeUser(stored.user), ...tokens };
    }
    async logout(rawRefreshToken) {
        if (!rawRefreshToken)
            return;
        const stored = await this.userRepo.findRefreshTokenByHash((0, crypto_1.sha256)(rawRefreshToken));
        if (stored && !stored.revokedAt) {
            await this.userRepo.revokeRefreshTokenById(stored.id);
        }
    }
    async logoutAllDevices(userId) {
        await this.userRepo.revokeAllUserRefreshTokens(userId);
    }
    async getProfile(userId) {
        const user = await this.userRepo.findById(userId);
        if (!user)
            throw new app_error_1.AppError('Không tìm thấy người dùng', 404);
        return {
            ...this.sanitizeUser(user),
            defaultZone: user.defaultZone,
        };
    }
    async updateProfile(userId, input) {
        if (input.defaultZoneId) {
            const zone = await prisma_1.prisma.deliveryZone.findUnique({ where: { id: input.defaultZoneId } });
            if (!zone || !zone.isActive) {
                throw new app_error_1.AppError('Khu vực giao hàng không hợp lệ hoặc đang tạm ngưng', 400);
            }
        }
        const updated = await this.userRepo.updateUser(userId, {
            ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
            ...(input.phone !== undefined ? { phone: input.phone.trim() || null } : {}),
            ...(input.defaultAddress !== undefined ? { defaultAddress: input.defaultAddress.trim() || null } : {}),
            ...(input.defaultDeliveryNote !== undefined
                ? { defaultDeliveryNote: input.defaultDeliveryNote.trim() || null }
                : {}),
            ...(input.defaultZoneId !== undefined
                ? { defaultZone: input.defaultZoneId ? { connect: { id: input.defaultZoneId } } : { disconnect: true } }
                : {}),
        });
        return this.sanitizeUser(updated);
    }
    async changePassword(userId, oldPassword, newPassword) {
        if (!newPassword || newPassword.length < 6) {
            throw new app_error_1.AppError('Mật khẩu mới phải có ít nhất 6 ký tự', 400);
        }
        const user = await this.userRepo.findById(userId);
        if (!user)
            throw new app_error_1.AppError('Không tìm thấy người dùng', 404);
        if (user.passwordHash) {
            const ok = await bcrypt_1.default.compare(oldPassword || '', user.passwordHash);
            if (!ok)
                throw new app_error_1.AppError('Mật khẩu hiện tại không đúng', 400);
        }
        const passwordHash = await bcrypt_1.default.hash(newPassword, 10);
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
            // Thu hồi toàn bộ phiên đăng nhập cũ khi đổi mật khẩu
            prisma_1.prisma.refreshToken.updateMany({
                where: { userId, revokedAt: null },
                data: { revokedAt: new Date() },
            }),
        ]);
    }
    async requestForgotPasswordOtp(rawEmail) {
        const email = rawEmail?.trim().toLowerCase();
        if (!email)
            throw new app_error_1.AppError('Vui lòng nhập email', 400);
        const user = await this.userRepo.findByEmail(email);
        // Trả thông báo chung để tránh lộ email có tồn tại hay không
        if (!user || user.isBlocked) {
            return { message: 'Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi.' };
        }
        const latestOtp = await this.userRepo.getLatestPasswordResetOtp(user.id);
        const now = new Date();
        if (latestOtp) {
            const elapsedSeconds = (now.getTime() - latestOtp.lastSentAt.getTime()) / 1000;
            if (elapsedSeconds < env_1.env.otpResendCooldownSeconds) {
                const wait = Math.ceil(env_1.env.otpResendCooldownSeconds - elapsedSeconds);
                throw new app_error_1.AppError(`Vui lòng đợi ${wait} giây trước khi yêu cầu gửi lại mã OTP`, 429);
            }
        }
        const otp = (0, crypto_1.generateNumericOtp)(6);
        const otpHash = (0, crypto_1.hashOtp)(otp, user.id);
        const expiresAt = new Date(now.getTime() + env_1.env.otpExpiresMinutes * 60 * 1000);
        await this.userRepo.createPasswordResetOtp({
            userId: user.id,
            otpHash,
            expiresAt,
            maxAttempts: env_1.env.otpMaxAttempts,
            lastSentAt: now,
        });
        await (0, mailer_1.sendEmail)({
            to: user.email,
            subject: 'Mã OTP đặt lại mật khẩu',
            html: `<p>Xin chào <b>${user.fullName}</b>,</p>
             <p>Mã OTP đặt lại mật khẩu của bạn là: <b style="font-size:20px">${otp}</b></p>
             <p>Mã có hiệu lực trong ${env_1.env.otpExpiresMinutes} phút. Không chia sẻ mã này cho bất kỳ ai.</p>`,
        });
        return { message: 'Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi.' };
    }
    async resetPasswordWithOtp(input) {
        const email = input.email?.trim().toLowerCase();
        if (!email || !input.otp || !input.newPassword || input.newPassword.length < 6) {
            throw new app_error_1.AppError('Vui lòng nhập đủ email, mã OTP và mật khẩu mới (tối thiểu 6 ký tự)', 400);
        }
        const user = await this.userRepo.findByEmail(email);
        if (!user)
            throw new app_error_1.AppError('Mã OTP không hợp lệ hoặc đã hết hạn', 400);
        const record = await this.userRepo.getLatestPasswordResetOtp(user.id);
        const now = new Date();
        if (!record || record.expiresAt <= now) {
            throw new app_error_1.AppError('Mã OTP không hợp lệ hoặc đã hết hạn', 400);
        }
        if (record.attemptCount >= record.maxAttempts) {
            throw new app_error_1.AppError('Bạn đã nhập sai OTP quá số lần cho phép. Vui lòng yêu cầu mã mới.', 429);
        }
        const incomingHash = (0, crypto_1.hashOtp)(input.otp.trim(), user.id);
        if (incomingHash !== record.otpHash) {
            await this.userRepo.updatePasswordResetOtp(record.id, {
                attemptCount: { increment: 1 },
            });
            throw new app_error_1.AppError('Mã OTP không chính xác', 400);
        }
        const passwordHash = await bcrypt_1.default.hash(input.newPassword, 10);
        await prisma_1.prisma.$transaction([
            prisma_1.prisma.passwordResetOtp.update({
                where: { id: record.id },
                data: { usedAt: now },
            }),
            prisma_1.prisma.user.update({
                where: { id: user.id },
                data: { passwordHash },
            }),
            // Thu hồi toàn bộ phiên trên mọi thiết bị sau khi đặt lại mật khẩu
            prisma_1.prisma.refreshToken.updateMany({
                where: { userId: user.id, revokedAt: null },
                data: { revokedAt: now },
            }),
        ]);
        return { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' };
    }
    // Quản trị (Admin / Super Admin) khóa hoặc mở khóa tài khoản chống bom hàng
    async setUserBlockStatus(actorId, actorRole, targetUserId, isBlocked, reason) {
        if (actorId === targetUserId) {
            throw new app_error_1.AppError('Không thể tự khóa tài khoản của chính mình', 400);
        }
        const target = await this.userRepo.findById(targetUserId);
        if (!target)
            throw new app_error_1.AppError('Không tìm thấy tài khoản', 404);
        if (target.role === client_1.UserRole.SUPER_ADMIN) {
            throw new app_error_1.AppError('Không thể khóa tài khoản SUPER_ADMIN', 403);
        }
        if (actorRole !== client_1.UserRole.SUPER_ADMIN && target.role === client_1.UserRole.ADMIN) {
            throw new app_error_1.AppError('Chỉ SUPER_ADMIN mới có quyền khóa hoặc mở khóa tài khoản ADMIN', 403);
        }
        const updated = await this.userRepo.updateUser(targetUserId, {
            isBlocked,
            blockedReason: isBlocked ? reason?.trim() || 'Vi phạm chính sách đặt hàng' : null,
            blockedAt: isBlocked ? new Date() : null,
        });
        if (isBlocked) {
            await this.userRepo.revokeAllUserRefreshTokens(targetUserId);
        }
        return this.sanitizeUser(updated);
    }
    // SUPER_ADMIN nâng hoặc hạ quyền tài khoản (CUSTOMER <-> ADMIN)
    async updateUserRole(actorId, targetUserId, newRole) {
        if (actorId === targetUserId) {
            throw new app_error_1.AppError('Không thể tự thay đổi quyền của chính mình', 400);
        }
        if (newRole !== client_1.UserRole.CUSTOMER && newRole !== client_1.UserRole.ADMIN) {
            throw new app_error_1.AppError('Role hợp lệ chỉ có thể là CUSTOMER hoặc ADMIN', 400);
        }
        const target = await this.userRepo.findById(targetUserId);
        if (!target)
            throw new app_error_1.AppError('Không tìm thấy tài khoản', 404);
        if (target.role === client_1.UserRole.SUPER_ADMIN) {
            throw new app_error_1.AppError('Không thể thay đổi quyền của tài khoản SUPER_ADMIN khác', 403);
        }
        const updated = await this.userRepo.updateUser(targetUserId, { role: newRole });
        return this.sanitizeUser(updated);
    }
}
exports.AuthService = AuthService;
