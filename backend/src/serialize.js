// Chuyển bản ghi DB sang đúng dạng frontend đang dùng (thời gian = số mili giây).
import { ms } from './util.js';

export const LISTING_INCLUDE = {
  seller: { select: { id: true, username: true, banned: true } },
};

/**
 * @param l   Listing kèm seller (và reports nếu có)
 * @param opt.reports  'full' (admin) | 'own' (chủ tin) | 'none' (công khai)
 */
export function listing(l, { reports = 'none' } = {}) {
  const rs = l.reports || [];
  return {
    id: l.id,
    title: l.title,
    server: l.server,
    cls: l.cls,
    level: l.level,
    price: l.price,
    negotiable: l.negotiable,
    gear: l.gear,
    pet: l.pet,
    desc: l.desc,
    images: l.images,
    contact: { zalo: l.contactZalo, phone: l.contactPhone, facebook: l.contactFacebook },
    seller: l.seller.username,
    sellerBanned: l.seller.banned,
    status: l.status,
    views: l.views,
    hold: l.holdSince ? { since: ms(l.holdSince), by: l.holdBy } : null,
    createdAt: ms(l.createdAt),
    updatedAt: ms(l.updatedAt),
    fraudReports: reports === 'none' ? 0 : rs.filter((r) => r.fraud).length,
    reports:
      reports === 'full'
        ? rs.map((r) => ({
            by: r.reporter?.username || 'Khách',
            reason: r.reason,
            fraud: r.fraud,
            note: r.note,
            evidence: r.evidence,
            amountLost: r.amountLost,
            time: ms(r.createdAt),
          }))
        : reports === 'own'
          ? rs.map((r) => ({ reason: r.reason, fraud: r.fraud, time: ms(r.createdAt) }))
          : [],
  };
}

