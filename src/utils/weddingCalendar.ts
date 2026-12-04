import type { AnnouncementItem } from '../types/sihli';

export const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

export const TURKISH_WEEKDAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const;

const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;

function normalizeTrAscii(input: string): string {
  return input
    .toLowerCase()
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/i̇/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();
}

const MONTH_NAME_MAP: Record<string, number> = {
  ocak: 1,
  subat: 2,
  mart: 3,
  nisan: 4,
  mayis: 5,
  haziran: 6,
  temmuz: 7,
  agustos: 8,
  eylul: 9,
  ekim: 10,
  kasim: 11,
  aralik: 12,
};

function isValidYmd(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 2020 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function formatYmd(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getTodayIstanbulDateKey(): string {
  const d = new Date(Date.now() + ISTANBUL_OFFSET_MS);
  return formatYmd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/**
 * Converts Turkish or numeric wedding date labels ("12 Aralık 2026", "2026-12-12", "12.12.2026")
 * into canonical YYYY-MM-DD key.
 */
export function parseWeddingDateKey(rawLabel?: string | null): string | null {
  if (!rawLabel || typeof rawLabel !== 'string') return null;
  const trimmed = rawLabel.trim();
  if (!trimmed) return null;

  // ISO format YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    return isValidYmd(y, m, d) ? formatYmd(y, m, d) : null;
  }

  // Numeric DD.MM.YYYY or DD/MM/YYYY
  const dmyMatch = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/.exec(trimmed);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    return isValidYmd(y, m, d) ? formatYmd(y, m, d) : null;
  }

  // Turkish month name e.g. "12 Aralık 2026" or "12 Aralık 2026 Cumartesi"
  const norm = normalizeTrAscii(trimmed);
  const trMatch = /(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?/.exec(norm);
  if (trMatch) {
    const d = Number(trMatch[1]);
    const monthWord = trMatch[2];
    const m = MONTH_NAME_MAP[monthWord];
    const y = trMatch[3] ? Number(trMatch[3]) : new Date(Date.now() + ISTANBUL_OFFSET_MS).getUTCFullYear();
    if (m && isValidYmd(y, m, d)) {
      return formatYmd(y, m, d);
    }
  }

  return null;
}

export function formatWeddingDateTurkish(dateKey: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!parts) return dateKey;
  const year = Number(parts[1]);
  const month = Number(parts[2]);
  const day = Number(parts[3]);
  const monthName = TURKISH_MONTHS[month - 1];
  if (!monthName) return dateKey;
  return `${day} ${monthName} ${year}`;
}

export interface WeddingBookingMaps {
  approvedByDate: Map<string, AnnouncementItem[]>;
  pendingByDate: Map<string, AnnouncementItem[]>;
}

export function getWeddingBookingMaps(
  announcements: AnnouncementItem[],
  excludeId?: string
): WeddingBookingMaps {
  const approvedByDate = new Map<string, AnnouncementItem[]>();
  const pendingByDate = new Map<string, AnnouncementItem[]>();

  for (const item of announcements) {
    if (!item || item.category !== 'dugun') continue;
    if (excludeId && item.id === excludeId) continue;
    const key = parseWeddingDateKey(item.dateLabel);
    if (!key) continue;

    if (item.approvalStatus === 'approved' && item.published) {
      const list = approvedByDate.get(key) || [];
      list.push(item);
      approvedByDate.set(key, list);
    } else if (item.approvalStatus === 'pending') {
      const list = pendingByDate.get(key) || [];
      list.push(item);
      pendingByDate.set(key, list);
    }
  }

  return { approvedByDate, pendingByDate };
}

export function findApprovedWeddingConflict(
  announcements: AnnouncementItem[],
  dateLabel: string,
  excludeId?: string
): AnnouncementItem | null {
  const key = parseWeddingDateKey(dateLabel);
  if (!key) return null;
  for (const item of announcements) {
    if (!item || item.category !== 'dugun') continue;
    if (excludeId && item.id === excludeId) continue;
    if (item.approvalStatus === 'approved' && item.published) {
      const existingKey = parseWeddingDateKey(item.dateLabel);
      if (existingKey === key) {
        return item;
      }
    }
  }
  return null;
}
