import multer from 'multer';
import { AppError } from '../utils/app-error';

const storage = multer.memoryStorage();

export const uploadSingleImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new AppError('Chỉ chấp nhận file ảnh định dạng JPG, PNG hoặc WebP', 400));
      return;
    }
    cb(null, true);
  },
}).single('image');