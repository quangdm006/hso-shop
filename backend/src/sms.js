// Gửi SMS OTP. Chưa tích hợp nhà cung cấp thật (eSMS, SpeedSMS, Twilio...).
// Khi có: thêm nhánh gọi API của nhà cung cấp ở đây và đặt OTP_DEV_MODE=false.
import { HttpError } from './util.js';

export async function sendSms(phone, text) {
  if (process.env.SMS_PROVIDER) {
    throw new HttpError(501, `Nhà cung cấp SMS "${process.env.SMS_PROVIDER}" chưa được tích hợp.`);
  }
  throw new HttpError(503, 'Chưa cấu hình gửi SMS. Liên hệ quản trị.');
}
