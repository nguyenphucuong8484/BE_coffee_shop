"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadDrinkImage = uploadDrinkImage;
exports.deleteCloudinaryImage = deleteCloudinaryImage;
const cloudinary_1 = require("cloudinary");
const app_error_1 = require("../utils/app-error");
const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const isCloudinaryConfigured = Boolean(cloudName && apiKey && apiSecret) &&
    cloudName !== 'your-cloudinary-cloud-name' &&
    apiKey !== 'your-cloudinary-api-key';
if (isCloudinaryConfigured) {
    cloudinary_1.v2.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
    });
}
async function uploadDrinkImage(buffer, folder = 'coffee-shop/drinks') {
    if (!isCloudinaryConfigured) {
        throw new app_error_1.AppError('Chưa cấu hình Cloudinary trong file .env (CLOUDINARY_CLOUD_NAME, API_KEY, API_SECRET)', 500, 'CLOUDINARY_NOT_CONFIGURED');
    }
    return new Promise((resolve, reject) => {
        const stream = cloudinary_1.v2.uploader.upload_stream({
            folder,
            resource_type: 'image',
            transformation: [{ width: 900, height: 900, crop: 'limit', quality: 'auto' }],
        }, (error, result) => {
            if (error || !result) {
                reject(new app_error_1.AppError('Tải ảnh lên Cloudinary thất bại', 502, 'CLOUDINARY_UPLOAD_FAILED'));
                return;
            }
            resolve({ url: result.secure_url, publicId: result.public_id });
        });
        stream.end(buffer);
    });
}
async function deleteCloudinaryImage(publicId) {
    if (!publicId || !isCloudinaryConfigured)
        return;
    try {
        await cloudinary_1.v2.uploader.destroy(publicId);
    }
    catch (err) {
        console.warn(`Không thể xóa ảnh Cloudinary (${publicId}):`, err);
    }
}
