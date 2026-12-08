"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const requiredEnv = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'OTP_HASH_PEPPER'];
for (const key of requiredEnv) {
    if (!process.env[key]) {
        throw new Error(`Thiếu biến môi trường bắt buộc: ${key}`);
    }
}
exports.env = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT || 3000),
    timezone: process.env.APP_TIMEZONE || 'Asia/Ho_Chi_Minh',
    databaseUrl: process.env.DATABASE_URL,
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
    jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
    otpHashPepper: process.env.OTP_HASH_PEPPER,
    otpExpiresMinutes: Number(process.env.OTP_EXPIRES_MINUTES || 10),
    otpResendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60),
    otpMaxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
};
