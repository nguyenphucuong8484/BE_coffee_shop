import crypto from 'crypto';
import { env } from '../config/env';

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashOtp(otp: string, userId: string): string {
  return crypto
    .createHmac('sha256', env.otpHashPepper)
    .update(`${userId}:${otp}`)
    .digest('hex');
}

export function generateNumericOtp(length = 6): string {
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return String(crypto.randomInt(min, max + 1));
}