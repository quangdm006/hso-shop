// Dữ liệu tĩnh + tin mẫu ban đầu (chỉ dùng khi chưa có backend).

export const SERVERS = [
  { id: 'sv1', name: 'Server 1 - Rồng Lửa' },
  { id: 'sv2', name: 'Server 2 - Bạch Hổ' },
  { id: 'sv3', name: 'Server 3 - Huyền Vũ' },
  { id: 'sv4', name: 'Server 4 - Chu Tước' },
];

export const CLASSES = ['Chiến Binh', 'Sát Thủ', 'Pháp Sư', 'Xạ Thủ'];

export const PRICE_RANGES = [
  { id: 'all', label: 'Tất cả giá', test: () => true },
  { id: 'lt300', label: 'Dưới 300k', test: (p) => p < 300_000 },
  { id: '300-1m', label: '300k – 1 triệu', test: (p) => p >= 300_000 && p <= 1_000_000 },
  { id: 'gt1m', label: 'Trên 1 triệu', test: (p) => p > 1_000_000 },
];

// Báo cáo lừa đảo cần bằng chứng và làm tin bị tạm ẩn ngay (xem api.reportListing)
export const FRAUD_REASON = 'Lừa đảo — tôi đã bị mất tiền / acc';

export const REPORT_REASONS = [
  FRAUD_REASON,
  'Nghi ngờ lừa đảo (chưa mất tiền)',
  'Thông tin sai sự thật',
  'Acc đã bán nhưng chưa gỡ tin',
  'Spam / đăng trùng lặp',
  'Nội dung không phù hợp',
];


// ---------- Dịch vụ trả phí ----------
export const PROMO_PACKAGES = [
  {
    id: 'bump',
    name: 'Đẩy tin',
    icon: '🚀',
    price: 10_000,
    days: 0,
    desc: 'Đưa tin lên đầu danh sách ngay lập tức.',
    perks: ['Lên đầu mục “Mới nhất”', 'Hiệu lực ngay khi được duyệt'],
  },
  {
    id: 'vip3',
    name: 'VIP 3 ngày',
    icon: '⭐',
    price: 25_000,
    days: 3,
    desc: 'Tin nổi bật, luôn nằm trên tin thường trong 3 ngày.',
    perks: ['Khung vàng + nhãn VIP', 'Luôn xếp trên tin thường', 'Hiện ở mục “Tin VIP” trang chủ', 'Kèm 1 lần đẩy tin'],
  },
  {
    id: 'vip7',
    name: 'VIP 7 ngày',
    icon: '👑',
    price: 50_000,
    days: 7,
    best: true,
    desc: 'Như VIP 3 ngày nhưng kéo dài 7 ngày, tiết kiệm hơn.',
    perks: ['Khung vàng + nhãn VIP', 'Luôn xếp trên tin thường', 'Hiện ở mục “Tin VIP” trang chủ', 'Kèm 1 lần đẩy tin'],
  },
];

export const VERIFY_PLAN = {
  price: 50_000,
  days: 365,
  perks: [
    'Huy hiệu ✔ “Đã xác minh danh tính” cạnh tên ở mọi tin',
    'Người mua lọc riêng được tin của người bán đã xác minh',
    'Người mua yên tâm hơn vì biết bạn là người thật, truy vết được',
  ],
  // Điều kiện người dùng phải đồng ý trước khi gửi yêu cầu
  terms: [
    'Phí phải chuyển từ tài khoản ngân hàng ĐỨNG TÊN CHÍNH BẠN. Tên chủ tài khoản không khớp họ tên khai báo sẽ bị từ chối và hoàn tiền.',
    'Thông tin xác minh (họ tên, SĐT, tài khoản ngân hàng) không hiển thị công khai; chỉ cung cấp cho cơ quan công an khi có yêu cầu chính thức.',
    'Nếu bị xác định lừa đảo: tài khoản bị khóa, thu hồi huy hiệu không hoàn phí, họ tên / SĐT / số tài khoản bị đưa vào danh sách đen.',
    'Huy hiệu chỉ xác nhận danh tính, KHÔNG phải bảo đảm của website cho giao dịch.',
  ],
};

/** Giải thích ý nghĩa huy hiệu — hiện khi người dùng bấm vào huy hiệu. */
export const BADGE_EXPLAIN = {
  does: [
    'Người bán đã xác thực số điện thoại bằng mã OTP.',
    'Đã trả phí xác minh từ tài khoản ngân hàng đứng tên chính họ; admin đã đối chiếu tên chủ tài khoản khớp với họ tên khai báo.',
    'Danh tính có thể truy vết khi trình báo công an.',
  ],
  doesNot: [
    'KHÔNG phải website bảo đảm giao dịch hay chất lượng acc.',
    'KHÔNG có nghĩa người bán chắc chắn uy tín.',
  ],
};

