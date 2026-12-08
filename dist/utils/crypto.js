"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sha256 = sha256;
exports.hashOtp = hashOtp;
exports.generateNumericOtp = generateNumericOtp;
const crypto_1 = __importDefault(require("crypto"));
const env_1 = require("../config/env");
function sha256(value) {
    return crypto_1.default.createHash('sha256').update(value).digest('hex');
}
function hashOtp(otp, userId) {
    return crypto_1.default
        .createHmac('sha256', env_1.env.otpHashPepper)
        .update(`${userId}:${otp}`)
        .digest('hex');
}
function generateNumericOtp(length = 6) {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return String(crypto_1.default.randomInt(min, max + 1));
}
