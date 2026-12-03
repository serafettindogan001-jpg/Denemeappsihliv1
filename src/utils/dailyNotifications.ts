import type {
  DailyNotificationConfig,
  LugatEntry,
  NavTab,
  ServicePanelTab,
} from '../types/sihli.ts';

export const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_DAILY_NOTIFICATION_TIMES = {
  slot1Time: '10:00',
  slot2Time: '14:30',
  slot3Time: '19:30',
};

export interface IstanbulDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dateKey: string;
  dayNumber: number;
  minutesOfDay: number;
}

export interface DailyNotificationSpec {
  id: string;
  slot: 1 | 2 | 3;
  slotTime: string;
  slotMinutes: number;
  scheduledAtMs: number;
  scheduledForIso: string;
  title: string;
  detail: string;
  targetTab: NavTab;
  targetServiceTab?: ServicePanelTab;
  wordTitle?: string;
}

export function getIstanbulDateParts(nowMs: number = Date.now()): IstanbulDateParts {
  const istanbul = new Date(nowMs + ISTANBUL_OFFSET_MS);
  const year = istanbul.getUTCFullYear();
  const month = istanbul.getUTCMonth() + 1;
  const day = istanbul.getUTCDate();
  const hour = istanbul.getUTCHours();
  const minute = istanbul.getUTCMinutes();
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    year,
    month,
    day,
    hour,
    minute,
    dateKey: `${year}-${pad(month)}-${pad(day)}`,
    dayNumber: Math.floor((nowMs + ISTANBUL_OFFSET_MS) / DAY_MS),
    minutesOfDay: hour * 60 + minute,
  };
}

export function getIstanbulDateKeyFromDayNumber(dayNumber: number): string {
  const d = new Date(dayNumber * DAY_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function parseTimeToMinutes(timeStr: string | undefined, fallback: string): {
  time: string;
  hour: number;
  minute: number;
  totalMinutes: number;
} {
  const candidate = typeof timeStr === 'string' && /^\d{2}:\d{2}$/.test(timeStr.trim())
    ? timeStr.trim()
    : fallback;
  const [hhRaw, mmRaw] = candidate.split(':');
  const hh = Math.min(23, Math.max(0, Number(hhRaw) || 0));
  const mm = Math.min(59, Math.max(0, Number(mmRaw) || 0));
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    time: `${pad(hh)}:${pad(mm)}`,
    hour: hh,
    minute: mm,
    totalMinutes: hh * 60 + mm,
  };
}

export function normalizeDailyNotificationConfig(
  raw?: Partial<DailyNotificationConfig> | null,
  fallbackDayNumber?: number
): DailyNotificationConfig {
  const todayDay = fallbackDayNumber ?? getIstanbulDateParts().dayNumber;
  return {
    enabled: raw?.enabled !== false,
    startDayNumber:
      typeof raw?.startDayNumber === 'number' && Number.isFinite(raw.startDayNumber)
        ? Math.floor(raw.startDayNumber)
        : todayDay,
    slot1Time: parseTimeToMinutes(raw?.slot1Time, DEFAULT_DAILY_NOTIFICATION_TIMES.slot1Time).time,
    slot2Time: parseTimeToMinutes(raw?.slot2Time, DEFAULT_DAILY_NOTIFICATION_TIMES.slot2Time).time,
    slot3Time: parseTimeToMinutes(raw?.slot3Time, DEFAULT_DAILY_NOTIFICATION_TIMES.slot3Time).time,
  };
}

export function getSequentialWordForDay(
  approvedWords: LugatEntry[],
  dayNumber: number,
  startDayNumber: number
): LugatEntry | null {
  if (!approvedWords.length) return null;
  const offset = dayNumber - startDayNumber;
  const idx = ((offset % approvedWords.length) + approvedWords.length) % approvedWords.length;
  return approvedWords[idx] || approvedWords[0] || null;
}

export function buildDailyNotificationsForDay(
  approvedWords: LugatEntry[],
  dayNumber: number,
  config: DailyNotificationConfig
): DailyNotificationSpec[] {
  const dateKey = getIstanbulDateKeyFromDayNumber(dayNumber);
  const istanbulMidnightUtcMs = dayNumber * DAY_MS - ISTANBUL_OFFSET_MS;

  const t1 = parseTimeToMinutes(config.slot1Time, DEFAULT_DAILY_NOTIFICATION_TIMES.slot1Time);
  const t2 = parseTimeToMinutes(config.slot2Time, DEFAULT_DAILY_NOTIFICATION_TIMES.slot2Time);
  const t3 = parseTimeToMinutes(config.slot3Time, DEFAULT_DAILY_NOTIFICATION_TIMES.slot3Time);

  const word = getSequentialWordForDay(approvedWords, dayNumber, config.startDayNumber);
  const wordDetail = word
    ? `“${word.word}” — ${word.meaning}${word.example ? ` (${word.example})` : ''}`
    : 'Şıhlı Yöresel Sözlüğü’nden bugünün yöresel kelimesini hemen inceleyin.';

  const slot1Ms = istanbulMidnightUtcMs + t1.totalMinutes * 60000;
  const slot2Ms = istanbulMidnightUtcMs + t2.totalMinutes * 60000;
  const slot3Ms = istanbulMidnightUtcMs + t3.totalMinutes * 60000;

  return [
    {
      id: `not-daily-${dateKey}-1`,
      slot: 1,
      slotTime: t1.time,
      slotMinutes: t1.totalMinutes,
      scheduledAtMs: slot1Ms,
      scheduledForIso: new Date(slot1Ms).toISOString(),
      title: 'Bu kelimeyi biliyor muydunuz?',
      detail: wordDetail,
      targetTab: 'services',
      targetServiceTab: 'dictionary',
      wordTitle: word?.word,
    },
    {
      id: `not-daily-${dateKey}-2`,
      slot: 2,
      slotTime: t2.time,
      slotMinutes: t2.totalMinutes,
      scheduledAtMs: slot2Ms,
      scheduledForIso: new Date(slot2Ms).toISOString(),
      title: 'Sen de bir sözcük eklemeye ne dersin?',
      detail:
        'Şıhlı Yöresel Sözlüğü’ne bildiğin bir köy kelimesini veya deyimi ekleyerek kültürümüzü yaşatmaya katkı sağla.',
      targetTab: 'services',
      targetServiceTab: 'dictionary',
    },
    {
      id: `not-daily-${dateKey}-3`,
      slot: 3,
      slotTime: t3.time,
      slotMinutes: t3.totalMinutes,
      scheduledAtMs: slot3Ms,
      scheduledForIso: new Date(slot3Ms).toISOString(),
      title: 'Satış sayfamıza hiç baktınız mı?',
      detail:
        'Derneğimizin Store satış sayfasındaki yöresel ve destek ürünlerini hemen inceleyebilirsiniz.',
      targetTab: 'store',
    },
  ];
}

export function buildUpcomingDailyNotifications(
  lugatEntries: LugatEntry[],
  config: DailyNotificationConfig,
  daysAhead: number = 7,
  nowMs: number = Date.now()
): DailyNotificationSpec[] {
  if (!config.enabled) return [];
  const approvedWords = lugatEntries.filter(
    (entry) => !entry.approvalStatus || entry.approvalStatus === 'approved'
  );
  const { dayNumber } = getIstanbulDateParts(nowMs);
  const upcoming: DailyNotificationSpec[] = [];

  for (let d = 0; d <= daysAhead; d++) {
    const specs = buildDailyNotificationsForDay(approvedWords, dayNumber + d, config);
    for (const item of specs) {
      if (item.scheduledAtMs > nowMs + 5000) {
        upcoming.push(item);
      }
    }
  }
  return upcoming;
}
