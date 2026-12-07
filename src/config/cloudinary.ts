import { v2 as cloudinary } from 'cloudinary';
import { AppError } from '../utils/app-error';

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

const isCloudinaryConfigured =
  Boolean(cloudName && apiKey && apiSecret) &&
  cloudName !== 'your-cloudinary-cloud-name' &&
  apiKey !== 'your-cloudinary-api-key';

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
}

export async function uploadDrinkImage(
  buffer: Buffer,
  folder = 'coffee-shop/drinks'
): Promise<{ url: string; publicId: string }> {
  if (!isCloudinaryConfigured) {
    throw new AppError(
      'Chưa cấu hình Cloudinary trong file .env (CLOUDINARY_CLOUD_NAME, API_KEY, API_SECRET)',
      500,
      'CLOUDINARY_NOT_CONFIGURED'
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 900, height: 900, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error || !result) {
          reject(new AppError('Tải ảnh lên Cloudinary thất bại', 502, 'CLOUDINARY_UPLOAD_FAILED'));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteCloudinaryImage(publicId?: string | null): Promise<void> {
  if (!publicId || !isCloudinaryConfigured) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn(`Không thể xóa ảnh Cloudinary (${publicId}):`, err);
  }
}