"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const auth_middleware_1 = require("../middlewares/auth.middleware");
const role_middleware_1 = require("../middlewares/role.middleware");
const userService = __importStar(require("../services/user.service"));
const router = (0, express_1.Router)();
// GET /api/users/admin
router.get('/admin', auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), async (req, res, next) => {
    try {
        const { q, role, isBlocked, page, limit } = req.query;
        const result = await userService.getAllUsers({
            q: q,
            role: role,
            isBlocked: isBlocked === 'true' ? true : isBlocked === 'false' ? false : undefined,
            page: page ? Number(page) : undefined,
            limit: limit ? Number(limit) : undefined,
        });
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
// PATCH /api/users/admin/:id/role
router.patch('/admin/:id/role', auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.SUPER_ADMIN), async (req, res, next) => {
    try {
        const actorId = req.user.userId;
        const { role } = req.body;
        const result = await userService.updateUserRole(actorId, String(req.params.id), role);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
// PATCH /api/users/admin/:id/block
router.patch('/admin/:id/block', auth_middleware_1.authenticate, (0, role_middleware_1.authorizeRoles)(client_1.UserRole.ADMIN, client_1.UserRole.SUPER_ADMIN), async (req, res, next) => {
    try {
        const { userId, role } = req.user;
        const { isBlocked, blockedReason } = req.body;
        const result = await userService.updateUserBlockStatus(userId, role, String(req.params.id), Boolean(isBlocked), blockedReason);
        res.json({ success: true, data: result });
    }
    catch (err) {
        next(err);
    }
});
exports.default = router;
