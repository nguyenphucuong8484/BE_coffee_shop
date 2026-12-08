"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorMiddleware = errorMiddleware;
const app_error_1 = require("../utils/app-error");
function errorMiddleware(err, _req, res, _next) {
    if (err instanceof app_error_1.AppError) {
        res.status(err.statusCode).json({
            success: false,
            code: err.code,
            message: err.message,
        });
        return;
    }
    // Lỗi trùng khóa unique của Prisma (P2002)
    if (typeof err === 'object' && err !== null && err.code === 'P2002') {
        res.status(409).json({
            success: false,
            code: 'UNIQUE_CONSTRAINT',
            message: 'Dữ liệu đã tồn tại trong hệ thống',
        });
        return;
    }
    console.error('Unhandled Error:', err);
    res.status(500).json({
        success: false,
        message: 'Lỗi hệ thống nội bộ',
    });
}
