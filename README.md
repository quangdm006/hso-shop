# Chợ Nick HSO

Web để người chơi Hiệp Sĩ Online tự đăng tin bán nick. Web chỉ đăng tin: người mua xem thông tin liên hệ
(Zalo / SĐT / Facebook) và tự giao dịch với người bán. Tin hiện ngay khi đăng (không cần duyệt),
người xem có thể báo cáo, admin xử lý. Có dịch vụ trả phí (đẩy tin, VIP, xác minh danh tính) thanh toán bằng chuyển khoản + admin duyệt.

- **Frontend:** React 18 + Vite, chạy trong nginx.
- **Backend:** Node 22 + Express 5 + Prisma + PostgreSQL 16 (thư mục `backend/`).

## Chạy bằng Docker (khuyên dùng)
```bash
cp .env.example .env          # rồi điền POSTGRES_PASSWORD, JWT_SECRET, ADMIN_PASSWORD
docker compose up -d --build  # http://localhost:8080
docker compose logs -f backend
```
- Lần đầu chạy, backend tự chạy migration, tạo tài khoản admin (`ADMIN_USERNAME`/`ADMIN_PASSWORD`) và tin mẫu nếu `SEED_DEMO=true`.
- Dữ liệu nằm trong volume `db-data` (Postgres) và `uploads` (ảnh). `docker compose down -v` sẽ **xóa hết**.

## Chạy khi phát triển
```bash
# 1. Postgres (hoặc dùng: docker compose up -d db, rồi mở cổng 5432)
# 2. Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run dev                   # http://localhost:4000/api/health
# 3. Frontend (thư mục gốc)
npm install
npm run dev                   # http://localhost:5173, tự proxy /api và /uploads sang cổng 4000
```

## Biến môi trường chính
| Biến | Ý nghĩa |
|---|---|
| `JWT_SECRET` | Bắt buộc, chuỗi ngẫu nhiên dài để ký cookie đăng nhập |
| `POSTGRES_PASSWORD` / `DATABASE_URL` | Mật khẩu / chuỗi kết nối database |
| `COOKIE_SECURE` | `true` khi chạy HTTPS |
| `OTP_DEV_MODE` | `true` = chưa có SMS, mã OTP hiện trên màn hình (**chỉ để demo**) |
| `SEED_DEMO` | `true` = tạo tin mẫu khi database trống |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Tài khoản admin tạo khi khởi động |
| `BANK_NAME`, `BANK_NUMBER`, `BANK_OWNER` | Tài khoản nhận tiền hiện ở bước thanh toán |
| `TRUST_PROXY` | Số lớp proxy phía trước (để rate limit lấy đúng IP) |

## Trang
| Đường dẫn | Nội dung |
|---|---|
| `/` | Trang chủ: tin VIP, tin mới, hướng dẫn, tin tức diễn đàn |
| `/nick` | Chợ nick: lọc server/phái/giá/đã xác minh, sắp xếp, tìm kiếm |
| `/nick/:id` | Chi tiết tin, liên hệ người bán, báo cáo |
| `/dang-tin`, `/nick/:id/sua` | Đăng / sửa tin (tối đa 6 ảnh) |
| `/tin-cua-toi`, `/tai-khoan` | Quản lý tin, hồ sơ, đơn dịch vụ |
| `/bang-gia`, `/xac-minh` | Gói đẩy tin/VIP, xác minh danh tính |
| `/nguoi-ban/:username` | Trang người bán |
| `/admin` | Duyệt đơn, xử lý báo cáo, danh sách đen |

## API (tóm tắt, tiền tố `/api`)
- `auth/register`, `auth/login`, `auth/logout`, `auth/me`, `me/profile`, `sellers/:username`
- `listings` (GET lọc, POST), `listings/:id` (GET, PUT, DELETE), `listings/:id/status`, `listings/:id/reports`
- `uploads` (multipart, field `files`; `?kind=evidence` cho ảnh bằng chứng, chỉ admin xem)
- `otp/send`, `otp/check`, `orders`, `orders/mine`, `meta`, `health`
- `admin/orders`, `admin/orders/:id/approve|reject`, `admin/reports`, `admin/listings/:id/confirm-fraud|dismiss-reports`, `admin/users/:username/unverify`, `admin/blacklist`

Đăng nhập bằng cookie httpOnly `hso_token` (JWT, 30 ngày). Giá gói và quyền lợi do server quyết định (`backend/src/config.js`).

## Trước khi chạy thật
- Đặt `OTP_DEV_MODE=false` và nối SMS thật trong `backend/src/sms.js`.
- Chạy sau HTTPS, đặt `COOKIE_SECURE=true`, đổi mật khẩu admin, điền tài khoản ngân hàng thật.
- Sao lưu volume `db-data` và `uploads` định kỳ.
