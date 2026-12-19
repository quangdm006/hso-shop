# Chợ Nick HSO

Web để người chơi Hiệp Sĩ Online tự đăng tin bán nick. Web chỉ đăng tin: người mua xem thông tin liên hệ
(Zalo / SĐT / Facebook) và tự giao dịch với người bán. Tin hiện ngay khi đăng (không cần duyệt),
người xem có thể báo cáo, admin xử lý. Hoàn toàn miễn phí, không có tính năng thu tiền.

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
| `SEED_DEMO` | `true` = tạo tin mẫu khi database trống |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Tài khoản admin tạo khi khởi động |
| `TRUST_PROXY` | Số lớp proxy phía trước (để rate limit lấy đúng IP) |

## Trang
| Đường dẫn | Nội dung |
|---|---|
| `/` | Trang chủ: tin mới, hướng dẫn, mẹo an toàn, tin tức diễn đàn |
| `/nick` | Chợ nick: lọc server/phái/giá, sắp xếp, tìm kiếm |
| `/nick/:id` | Chi tiết tin, liên hệ người bán, báo cáo |
| `/dang-tin`, `/nick/:id/sua` | Đăng / sửa tin (tối đa 6 ảnh) |
| `/tin-cua-toi`, `/tai-khoan` | Quản lý tin, liên hệ mặc định |
| `/nguoi-ban/:username` | Trang người bán |
| `/admin` | Xử lý báo cáo lừa đảo, danh sách đen |

## API (tóm tắt, tiền tố `/api`)
- `auth/register`, `auth/login`, `auth/logout`, `auth/me`, `me/profile`, `sellers/:username`
- `listings` (GET lọc, POST), `listings/:id` (GET, PUT, DELETE), `listings/:id/status`, `listings/:id/reports`
- `uploads` (multipart, field `files`; `?kind=evidence` cho ảnh bằng chứng, chỉ admin xem)
- `health`
- `admin/reports`, `admin/listings/:id/confirm-fraud|dismiss-reports`, `admin/blacklist`, `admin/evidence/:file`

Đăng nhập bằng cookie httpOnly `hso_token` (JWT, 30 ngày).

## Trước khi chạy thật
- Chạy sau HTTPS, đặt `COOKIE_SECURE=true`, đổi mật khẩu admin, tắt `SEED_DEMO`.
- Sao lưu volume `db-data` và `uploads` định kỳ.
