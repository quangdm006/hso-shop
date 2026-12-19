# CLAUDE.md — Chợ Nick HSO

Ghi chú dự án và các quyết định đã thống nhất với chủ dự án. Trả lời người dùng bằng **tiếng Việt**.

## Dự án là gì
Web **chợ đăng tin mua bán nick (tài khoản) game Hiệp Sĩ Online (HSO)**. Người dùng tự đăng tin bán nick,
người mua xem thông tin liên hệ rồi **tự giao dịch với nhau**. Frontend React + Vite (`src/`),
backend Node/Express + Prisma + PostgreSQL (`backend/`), chạy chung bằng `docker-compose.yml`.

## Các quyết định đã chốt (đừng tự ý đổi)
- **Chỉ đăng tin, không trung gian:** web không giữ tiền, không có số dư hay nạp tiền. Người mua liên hệ qua Zalo / SĐT / Facebook.
- **Không duyệt tin trước:** đăng là hiện ngay. Người xem bấm "Báo cáo", admin vào `/admin` để xóa tin hoặc bỏ qua báo cáo.
- **Đã bỏ hẳn** phần shop cũ: mua Xu/Lượng tự động, nạp thẻ, chuyển khoản, số dư, lịch sử giao dịch.
- **Giao diện nền sáng** (kem/trắng, màu nhấn cam-vàng). Người dùng không thích nền tối.
- Không dùng logo hay thương hiệu chính thức của game. Footer ghi "Không phải trang chính thức của nhà phát hành game".

## Lệnh
```bash
docker compose up -d --build   # cả db + backend + web: http://localhost:8080 (cần file .env, xem .env.example)
npm install
npm run dev      # http://localhost:5173, proxy /api/hso-news -> diễn đàn, /api + /uploads -> localhost:4000
cd backend && npm run dev      # backend cổng 4000 (cần backend/.env + Postgres)
npm run build
docker build -t quangdm006/hso-shop:<version> -t quangdm006/hso-shop:latest .
docker push quangdm006/hso-shop:<version> && docker push quangdm006/hso-shop:latest
```
- Docker Hub: `quangdm006/hso-shop` (web) và `quangdm006/hso-shop-backend`. Đã push `0.1.0` = bản shop cũ (lỗi thời). Bản mới **chưa push**.
- File `.env` ở gốc chứa mật khẩu DB, `JWT_SECRET`, mật khẩu admin. Không commit, không đưa vào image.
- Push lên Docker Hub là hành động công khai: **hỏi người dùng trước** mỗi lần push.
- Docker Desktop thường bị tắt: bật bằng `C:\Program Files\Docker\Docker\Docker Desktop.exe` rồi đợi `docker info` chạy được.
- Máy không có Python; viết script bằng Node.

## Nhánh git
- `chua-kinh-doanh` (nhánh này): **chưa có tính năng kiếm tiền nào**. Không có đẩy tin, VIP, xác minh danh tính, OTP, đơn dịch vụ, bảng giá hay thông tin chuyển khoản.
- `main`: có thêm dịch vụ trả phí (đẩy tin/VIP, huy hiệu "Đã xác minh danh tính" qua OTP + đối chiếu tên chủ TK ngân hàng, admin duyệt đơn).
  Khi muốn bật kinh doanh thì lấy từ `main`, đừng viết lại.

## Cấu trúc
- `src/services/api.js`: gọi backend bằng `fetch` (cookie httpOnly `hso_token`). Ảnh dạng data URL được upload lên `/api/uploads` trước khi lưu tin/báo cáo.
- **Backend** (`backend/`): Express 5, Prisma **6.19.3** (ghim, bản 8 còn rc), zod, bcryptjs, JWT, helmet, express-rate-limit, multer.
  - `prisma/schema.prisma`: User, Listing (id bắt đầu từ 1000), Report, Blacklist. Đổi schema thì thêm migration mới trong `prisma/migrations` (`npx prisma migrate dev`), container tự chạy `migrate deploy` khi khởi động.
  - Migration `0001_init` của nhánh này **khác** của `main`: database đã chạy bản `main` thì không dùng lại được cho nhánh này (và ngược lại), phải tạo DB mới.
  - `src/routes/`: auth, listings, admin.
  - Ảnh tin công khai ở `/uploads/<hex>.jpg`; ảnh bằng chứng lừa đảo lưu riêng, chỉ admin xem qua `/api/admin/evidence/...`. Kiểm tra loại ảnh bằng magic bytes, tối đa 3MB/ảnh.
  - Báo cáo chỉ trả cho admin (chủ tin thấy lý do, không thấy người báo cáo); danh sách công khai bỏ tin bị ẩn và người bán bị khóa.
  - Seed: `ensureAdmin` (từ env) + `seedDemo` khi `SEED_DEMO=true` và DB trống.
  - Kiểm thử: script Node gọi API qua `http://localhost:8080` (43 bước: đăng ký, upload, đăng/sửa tin, báo cáo lừa đảo, danh sách đen) và Chrome headless cho giao diện.
- `src/services/news.js` + `src/components/ForumNews.jsx`: tin tức lấy từ diễn đàn chính thức (xem bên dưới).
- `src/services/image.js`: nén ảnh (canvas, tối đa 900px, JPEG 0.72) trước khi upload. Mỗi tin tối đa 6 ảnh.
- `src/data/mock.js`: server, phái, khoảng giá, lý do báo cáo (phải khớp `backend/src/config.js`).
- `src/context/`: `AuthContext` (user, login/register/logout), `ToastContext`.
- Trang: `/` · `/nick` (bộ lọc lưu trên URL) · `/nick/:id` · `/dang-tin` · `/nick/:id/sua` · `/tin-cua-toi` · `/tai-khoan` · `/nguoi-ban/:username` · `/admin` · `/dang-nhap` · `/dang-ky`.
- Sắp xếp mặc định: mới đăng lên trước (`createdAt`).
- **Chống lừa đảo:**
  - Báo cáo `FRAUD_REASON`: bắt buộc đăng nhập, mô tả ≥ 20 ký tự, ≥ 1 ảnh bằng chứng (tối đa 4). Gửi xong thì tin **tạm ẩn ngay** (`holdSince`) và hiện hướng dẫn cho nạn nhân (ngân hàng, công an).
  - Admin (tab Báo cáo): "Xác nhận lừa đảo" khóa tài khoản, ẩn mọi tin của người đó, đưa username + SĐT/Zalo (trên tin và trong hồ sơ) vào **danh sách đen**. "Bác bỏ" mở lại tin. Tab Danh sách đen: "Gỡ" mục username thì mở khóa tài khoản.
  - Danh sách đen chặn: đăng ký (username), đăng/sửa tin và cập nhật hồ sơ (SĐT/Zalo).
  - Nguyên tắc pháp lý đã thống nhất: **không đưa thông tin cá nhân của kẻ lừa đảo cho nạn nhân**, chỉ cung cấp khi công an yêu cầu (Nghị định 13/2023). Không công khai danh sách đen.
- Admin = user có `role = 'admin'` trong DB (tạo từ `ADMIN_USERNAME`/`ADMIN_PASSWORD`). Quyền được kiểm tra ở server (`requireAdmin`).
- CSS thuần trong `src/styles.css`, màu lấy từ biến ở `:root`.
- **Responsive:** mọi rule mobile nằm trong khối `/* ===== Mobile ... */` ở **cuối** `styles.css` (`max-width: 960px` và `640px`). Rule mới thêm vào sau khối này sẽ đè mất mobile, nên rule chung đặt phía trên, rule mobile đặt vào khối đó. Trên mobile: lưới tin 2 cột, popup trượt từ dưới lên, trang chi tiết có thanh liên hệ cố định `.mobile-cta` (ẩn khung liên hệ trong trang; `body.has-cta` chừa chỗ cho footer), tab cuộn ngang. Kiểm tra bằng Chrome headless ở 390px và 360px: `document.documentElement.scrollWidth` phải bằng chiều rộng màn hình.

## Tin tức từ diễn đàn Hiệp Sĩ
- Nguồn: `http://forum.knightageonline.com/app/index.php?for=forum&do=setting&uid=3&p=0&sz=15`, phần bài ghim của ban quản trị.
- Diễn đàn chỉ chạy http và không có CORS, nên phải đi qua proxy `/api/hso-news`:
  - Dev: `server.proxy` trong `vite.config.js`.
  - Docker: `location = /api/hso-news` trong `nginx.conf`, cache 10 phút, dùng `resolver` 1.1.1.1/8.8.8.8. Proxy chỉ cho đúng 1 URL này, không được mở thành proxy tự do.
- Cách đọc: selector `.box_list_chuyenmuc .box_botsss .topic_name a[href*="uid="]` (`.box_botss` là bài của người chơi, bỏ qua). `uid` lớn hơn = bài mới hơn. Chữ `<font color=red>` = bài quan trọng.
- Diễn đàn phản hồi chậm (~5s, xử lý tuần tự), nên component hiện ngay bản cache trong localStorage rồi cập nhật ngầm. Timeout 20s, tự làm mới mỗi 10 phút. Nhãn "Mới" = bài chưa thấy ở lần xem trước.
- Nếu tin tức ngừng cập nhật, có thể diễn đàn đã đổi HTML: sửa `parse()` trong `news.js`.

## Bài học / lỗi đã gặp
- Khi `npm run dev` đang chạy, ghi file vào thư mục tạm rồi `mv` vào `src` để Vite không đọc phải file ghi dở.
- **Trang trắng vì `useEffect(() => window.scrollTo(0, 0))`:** effect viết dạng mũi tên ngắn trả về giá trị khác hàm dọn dẹp, React báo `destroy is not a function` và gỡ cả app. Luôn viết thân effect trong `{ }`.
- Viết nhiều file liền nhau bằng heredoc khi `npm run dev` đang chạy: Vite có thể cache bản đang ghi dở và báo `does not provide an export named 'default'`. Cách sửa: `touch` lại các file trong `src`.
- `npm run build` thành công **không** có nghĩa là app chạy được. Sau khi sửa phải mở trang thật kiểm tra: dùng Chrome headless qua CDP (`--remote-debugging-port`) để bắt lỗi console và chụp màn hình.
- Lúc đầu không đọc được giao diện ngocrong.net (trang render bằng JS, chỉ lấy được tiêu đề), nên giao diện là tự thiết kế.

## Hướng phát triển đã bàn
**Việc tiếp theo, chưa làm:**
1. Đưa web lên mạng (VPS + HTTPS, `COOKIE_SECURE=true`, sao lưu volume `db-data` + `uploads`); kéo người dùng từ các group Facebook/Zalo của game, giai đoạn đầu miễn phí hoàn toàn.
2. Còn thiếu: quên mật khẩu, phân trang phía server khi nhiều tin.

**Doanh thu (để sau, đã làm sẵn mục 1 và 3 ở nhánh `main`):**
1. **Đẩy tin / tin VIP / ghim trang chủ**: hợp với mô hình chỉ đăng tin, ít rủi ro nhất.
2. Giới hạn số tin miễn phí, vượt quá thì trả phí hoặc mua gói "shop" cho người bán chuyên nghiệp.
3. Huy hiệu **"Đã xác minh danh tính"** (trả phí + OTP + đối chiếu tên chủ TK ngân hàng). Ghi "xác minh danh tính", không dùng chữ "uy tín".
4. **Trung gian giao dịch** thu phí %: doanh thu cao nhất nhưng phải giữ tiền, xử lý tranh chấp, lo pháp lý. Để sau, chỉ làm dạng tùy chọn.
5. Phụ: banner quảng cáo, affiliate thẻ cào/nạp game (AdSense có thể không chấp nhận nội dung mua bán acc).

**Rủi ro đã lưu ý với người dùng:** điều khoản của game thường cấm mua bán tài khoản (nhà phát hành có thể khóa acc hoặc yêu cầu gỡ web); khi thu tiền cần tính đến đăng ký kinh doanh và thuế; lừa đảo làm mất uy tín, nên ưu tiên báo cáo và xác minh.
