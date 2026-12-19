// Dữ liệu tĩnh dùng chung cho giao diện.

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

