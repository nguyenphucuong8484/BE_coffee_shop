"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeRoles = authorizeRoles;
const app_error_1 = require("../utils/app-error");
function authorizeRoles(...allowedRoles) {
    return (req, _res, next) => {
        if (!req.user) {
            throw new app_error_1.AppError('Chưa xác thực người dùng', 401, 'UNAUTHORIZED');
        }
        if (!allowedRoles.includes(req.user.role)) {
            throw new app_error_1.AppError('Bạn không có quyền thực hiện thao tác này', 403, 'FORBIDDEN');
        }
        next();
    };
}
