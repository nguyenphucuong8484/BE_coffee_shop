import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { UserRole } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { sendEmail } from '../config/mailer';
import { UserRepository } from '../repositories/user.repository';
import { AppError } from '../utils/app-error';
import { generateNumericOtp, hashOtp, sha256 } from '../utils/crypto';

const googleClient = new OAuth2Client(env.googleClientId);

interface DeviceMeta {
  deviceInfo?: string;
  ipAddress?: string;
}

export class AuthService {
  private userRepo = new UserRepository();

  private sanitizeUser(user: {
    id: string;
    email: string;
    fullName: string;
    phone: string | null;
    role: UserRole;
    isBlocked: boolean;
    blockedReason?: string | null;
    blockedAt?: Date | null;
    defaultAddress: string | null;
    defaultDeliveryNote: string | null;
    defaultZoneId: string | null;
    loyaltyPoints: number;
    createdAt: Date;
  }) {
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

  private async issueTokenPair(userId: string, role: UserRole, meta: DeviceMeta) {
    const accessToken = jwt.sign({ userId, role }, env.jwtAccessSecret, {
      expiresIn: env.jwtAccessExpiresIn as SignOptions['expiresIn'],
    });

    const refreshToken = jwt.sign(
      { userId, role, nonce: `${Date.now()}-${Math.random()}` },
      env.jwtRefreshSecret,
      { expiresIn: env.jwtRefreshExpiresIn as SignOptions['expiresIn'] }
    );

    const decodedRefresh = jwt.decode(refreshToken) as { exp?: number } | null;
    const expiresAt = decodedRefresh?.exp
      ? new Date(decodedRefresh.exp * 1000)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await this.userRepo.createRefreshToken({
      userId,
      tokenHash: sha256(refreshToken),
      deviceInfo: meta.deviceInfo?.slice(0, 255),
      ipAddress: meta.ipAddress?.slice(0, 45),
      expiresAt,
    });

    return { accessToken, refreshToken };
  }

  async register(
    input: { email: string; password: string; fullName: string; phone?: string },
    meta: DeviceMeta
  ) {
    const email = input.email.trim().toLowerCase();
    if (!email || !input.password || input.password.length < 6 || !input.fullName?.trim()) {
      throw new AppError('Email, họ tên và mật khẩu (tối thiểu 6 ký tự) là bắt buộc', 400);
    }

    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new AppError('Email này đã được sử dụng', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await this.userRepo.createUser({
      email,
      passwordHash,
      fullName: input.fullName.trim(),
      phone: input.phone?.trim() || null,
      role: UserRole.CUSTOMER,
    });

    const tokens = await this.issueTokenPair(user.id, user.role, meta);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async login(input: { email: string; password: string }, meta: DeviceMeta) {
    const email = input.email?.trim().toLowerCase();
    if (!email || !input.password) {
      throw new AppError('Vui lòng nhập email và mật khẩu', 400);
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user || !user.passwordHash) {
      throw new AppError('Email hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
    }

    if (user.isBlocked) {
      throw new AppError('Tài khoản của bạn đã bị khóa', 403, 'USER_BLOCKED');
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Email hoặc mật khẩu không chính xác', 401, 'INVALID_CREDENTIALS');
    }

    const tokens = await this.issueTokenPair(user.id, user.role, meta);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async loginWithGoogle(idToken: string, meta: DeviceMeta) {
    if (!env.googleClientId) {
      throw new AppError('Chưa cấu hình GOOGLE_CLIENT_ID trên server', 500);
    }
    if (!idToken) {
      throw new AppError('Thiếu Google idToken', 400);
    }

    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.sub) {
      throw new AppError('Không thể xác thực tài khoản Google', 401);
    }
    if (!payload.email_verified) {
      throw new AppError('Email Google chưa được xác minh', 403, 'GOOGLE_EMAIL_UNVERIFIED');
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
      } else {
        user = await this.userRepo.createUser({
          email,
          googleId: payload.sub,
          fullName: payload.name || email.split('@')[0],
          role: UserRole.CUSTOMER,
        });
      }
    }

    if (user.isBlocked) {
      throw new AppError('Tài khoản của bạn đã bị khóa', 403, 'USER_BLOCKED');
    }

    const tokens = await this.issueTokenPair(user.id, user.role, meta);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async refreshToken(rawRefreshToken: string, meta: DeviceMeta) {
    if (!rawRefreshToken) {
      throw new AppError('Thiếu refreshToken', 400);
    }

    try {
      jwt.verify(rawRefreshToken, env.jwtRefreshSecret);
    } catch {
      throw new AppError('Refresh token không hợp lệ hoặc đã hết hạn', 401);
    }

    const tokenHash = sha256(rawRefreshToken);
    const stored = await this.userRepo.findRefreshTokenByHash(tokenHash);

    if (!stored || stored.revokedAt || stored.expiresAt <= new Date()) {
      throw new AppError('Phiên đăng nhập đã bị thu hồi hoặc hết hạn', 401);
    }

    if (stored.user.isBlocked) {
      throw new AppError('Tài khoản của bạn đã bị khóa', 403, 'USER_BLOCKED');
    }

    // Xoay vòng refresh token (thu hồi token cũ, cấp cặp token mới cho thiết bị hiện tại)
    await this.userRepo.revokeRefreshTokenById(stored.id);
    const tokens = await this.issueTokenPair(stored.user.id, stored.user.role, meta);
    return { user: this.sanitizeUser(stored.user), ...tokens };
  }

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;
    const stored = await this.userRepo.findRefreshTokenByHash(sha256(rawRefreshToken));
    if (stored && !stored.revokedAt) {
      await this.userRepo.revokeRefreshTokenById(stored.id);
    }
  }

  async logoutAllDevices(userId: string) {
    await this.userRepo.revokeAllUserRefreshTokens(userId);
  }

  async getProfile(userId: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new AppError('Không tìm thấy người dùng', 404);
    return {
      ...this.sanitizeUser(user),
      defaultZone: user.defaultZone,
    };
  }

  async updateProfile(
    userId: string,
    input: {
      fullName?: string;
      phone?: string;
      defaultAddress?: string;
      defaultDeliveryNote?: string;
      defaultZoneId?: string | null;
    }
  ) {
    if (input.defaultZoneId) {
      const zone = await prisma.deliveryZone.findUnique({ where: { id: input.defaultZoneId } });
      if (!zone || !zone.isActive) {
        throw new AppError('Khu vực giao hàng không hợp lệ hoặc đang tạm ngưng', 400);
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

  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    if (!newPassword || newPassword.length < 6) {
      throw new AppError('Mật khẩu mới phải có ít nhất 6 ký tự', 400);
    }
    const user = await this.userRepo.findById(userId);
    if (!user) throw new AppError('Không tìm thấy người dùng', 404);

    if (user.passwordHash) {
      const ok = await bcrypt.compare(oldPassword || '', user.passwordHash);
      if (!ok) throw new AppError('Mật khẩu hiện tại không đúng', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      // Thu hồi toàn bộ phiên đăng nhập cũ khi đổi mật khẩu
      prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  async requestForgotPasswordOtp(rawEmail: string) {
    const email = rawEmail?.trim().toLowerCase();
    if (!email) throw new AppError('Vui lòng nhập email', 400);

    const user = await this.userRepo.findByEmail(email);
    // Trả thông báo chung để tránh lộ email có tồn tại hay không
    if (!user || user.isBlocked) {
      return { message: 'Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi.' };
    }

    const latestOtp = await this.userRepo.getLatestPasswordResetOtp(user.id);
    const now = new Date();
    if (latestOtp) {
      const elapsedSeconds = (now.getTime() - latestOtp.lastSentAt.getTime()) / 1000;
      if (elapsedSeconds < env.otpResendCooldownSeconds) {
        const wait = Math.ceil(env.otpResendCooldownSeconds - elapsedSeconds);
        throw new AppError(`Vui lòng đợi ${wait} giây trước khi yêu cầu gửi lại mã OTP`, 429);
      }
    }

    const otp = generateNumericOtp(6);
    const otpHash = hashOtp(otp, user.id);
    const expiresAt = new Date(now.getTime() + env.otpExpiresMinutes * 60 * 1000);

    await this.userRepo.createPasswordResetOtp({
      userId: user.id,
      otpHash,
      expiresAt,
      maxAttempts: env.otpMaxAttempts,
      lastSentAt: now,
    });

    await sendEmail({
      to: user.email,
      subject: 'Mã OTP đặt lại mật khẩu',
      html: `<p>Xin chào <b>${user.fullName}</b>,</p>
             <p>Mã OTP đặt lại mật khẩu của bạn là: <b style="font-size:20px">${otp}</b></p>
             <p>Mã có hiệu lực trong ${env.otpExpiresMinutes} phút. Không chia sẻ mã này cho bất kỳ ai.</p>`,
    });

    return { message: 'Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi.' };
  }

  async resetPasswordWithOtp(input: { email: string; otp: string; newPassword: string }) {
    const email = input.email?.trim().toLowerCase();
    if (!email || !input.otp || !input.newPassword || input.newPassword.length < 6) {
      throw new AppError('Vui lòng nhập đủ email, mã OTP và mật khẩu mới (tối thiểu 6 ký tự)', 400);
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user) throw new AppError('Mã OTP không hợp lệ hoặc đã hết hạn', 400);

    const record = await this.userRepo.getLatestPasswordResetOtp(user.id);
    const now = new Date();
    if (!record || record.expiresAt <= now) {
      throw new AppError('Mã OTP không hợp lệ hoặc đã hết hạn', 400);
    }

    if (record.attemptCount >= record.maxAttempts) {
      throw new AppError('Bạn đã nhập sai OTP quá số lần cho phép. Vui lòng yêu cầu mã mới.', 429);
    }

    const incomingHash = hashOtp(input.otp.trim(), user.id);
    if (incomingHash !== record.otpHash) {
      await this.userRepo.updatePasswordResetOtp(record.id, {
        attemptCount: { increment: 1 },
      });
      throw new AppError('Mã OTP không chính xác', 400);
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 10);
    await prisma.$transaction([
      prisma.passwordResetOtp.update({
        where: { id: record.id },
        data: { usedAt: now },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      // Thu hồi toàn bộ phiên trên mọi thiết bị sau khi đặt lại mật khẩu
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    return { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' };
  }

  // Quản trị (Admin / Super Admin) khóa hoặc mở khóa tài khoản chống bom hàng
  async setUserBlockStatus(
    actorId: string,
    actorRole: UserRole,
    targetUserId: string,
    isBlocked: boolean,
    reason?: string
  ) {
    if (actorId === targetUserId) {
      throw new AppError('Không thể tự khóa tài khoản của chính mình', 400);
    }

    const target = await this.userRepo.findById(targetUserId);
    if (!target) throw new AppError('Không tìm thấy tài khoản', 404);
    if (target.role === UserRole.SUPER_ADMIN) {
      throw new AppError('Không thể khóa tài khoản SUPER_ADMIN', 403);
    }
    if (actorRole !== UserRole.SUPER_ADMIN && target.role === UserRole.ADMIN) {
      throw new AppError('Chỉ SUPER_ADMIN mới có quyền khóa hoặc mở khóa tài khoản ADMIN', 403);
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
  async updateUserRole(actorId: string, targetUserId: string, newRole: UserRole) {
    if (actorId === targetUserId) {
      throw new AppError('Không thể tự thay đổi quyền của chính mình', 400);
    }

    if (newRole !== UserRole.CUSTOMER && newRole !== UserRole.ADMIN) {
      throw new AppError('Role hợp lệ chỉ có thể là CUSTOMER hoặc ADMIN', 400);
    }

    const target = await this.userRepo.findById(targetUserId);
    if (!target) throw new AppError('Không tìm thấy tài khoản', 404);
    if (target.role === UserRole.SUPER_ADMIN) {
      throw new AppError('Không thể thay đổi quyền của tài khoản SUPER_ADMIN khác', 403);
    }

    const updated = await this.userRepo.updateUser(targetUserId, { role: newRole });
    return this.sanitizeUser(updated);
  }
}