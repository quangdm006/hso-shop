import { prisma } from './db.js';
import { HttpError, normDigits, normName } from './util.js';

export const BLOCKED_MSG = 'Thông tin này nằm trong danh sách đen do liên quan đến lừa đảo. Liên hệ quản trị nếu có nhầm lẫn.';

/** Tìm mục danh sách đen trùng với SĐT / số TK / họ tên / username. */
export async function findBlacklisted({ phones = [], bankAccounts = [], names = [], usernames = [] }) {
  const or = [
    ...phones.map(normDigits).filter(Boolean).map((value) => ({ type: 'phone', value })),
    ...bankAccounts.map(normDigits).filter(Boolean).map((value) => ({ type: 'bank', value })),
    ...names.map(normName).filter(Boolean).map((value) => ({ type: 'name', value })),
    ...usernames.filter(Boolean).map((u) => ({ type: 'username', value: u.toLowerCase() })),
  ];
  if (or.length === 0) return null;
  return prisma.blacklist.findFirst({ where: { OR: or } });
}

export async function assertNotBlacklisted(q) {
  if (await findBlacklisted(q)) throw new HttpError(403, BLOCKED_MSG);
}
