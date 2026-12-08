"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadSingleImage = void 0;
const multer_1 = __importDefault(require("multer"));
const app_error_1 = require("../utils/app-error");
const storage = multer_1.default.memoryStorage();
exports.uploadSingleImage = (0, multer_1.default)({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowed.includes(file.mimetype)) {
            cb(new app_error_1.AppError('Chỉ chấp nhận file ảnh định dạng JPG, PNG hoặc WebP', 400));
            return;
        }
        cb(null, true);
    },
}).single('image');
