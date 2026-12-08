"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
async function authenticate(req, _res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new app_error_1.AppError('Vui lòng đăng nhập để tiếp tục', 401, 'UNAUTHORIZED');
    }
    const token = authHeader.slice(7).trim();
    let decoded;
    try {
        decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwtAccessSecret);
    }
    catch {
        throw new app_error_1.AppError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn', 401, 'INVALID_TOKEN');
    }
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, role: true, isBlocked: true },
    });
    if (!user) {
        throw new app_error_1.AppError('Tài khoản không tồn tại', 401, 'USER_NOT_FOUND');
    }
    if (user.isBlocked) {
        throw new app_error_1.AppError('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quán để được hỗ trợ.', 403, 'USER_BLOCKED');
    }
    req.user = { userId: user.id, role: user.role };
    next();
}
