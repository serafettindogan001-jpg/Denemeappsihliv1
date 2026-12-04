import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarHeart,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
} from 'lucide-react';
import type { AnnouncementItem } from '../../types/sihli';
import {
  formatWeddingDateTurkish,
  formatYmd,
  getTodayIstanbulDateKey,
  getWeddingBookingMaps,
  TURKISH_MONTHS,
  TURKISH_WEEKDAYS_SHORT,
} from '../../utils/weddingCalendar';

interface WeddingCalendarProps {
  announcements: AnnouncementItem[];
  mode?: 'browse' | 'select';
  selectedDateKey?: string | null;
  onSelectEmptyDate?: (dateKey: string, formattedLabel: string) => void;
  onSelectBookedAnnouncement?: (item: AnnouncementItem) => void;
  allowPastDates?: boolean;
  compact?: boolean;
}

export function WeddingCalendar({
  announcements,
  mode = 'browse',
  selectedDateKey = null,
  onSelectEmptyDate,
  onSelectBookedAnnouncement,
  allowPastDates = false,
  compact = false,
}: WeddingCalendarProps) {
  const todayKey = useMemo(() => getTodayIstanbulDateKey(), []);

  const initialMonth = useMemo(() => {
    const base = selectedDateKey || todayKey;
    const match = /^(\d{4})-(\d{2})/.exec(base);
    if (match) {
      return { year: Number(match[1]), month: Number(match[2]) };
    }
    return { year: 2026, month: 12 };
  }, [selectedDateKey, todayKey]);

  const [viewYear, setViewYear] = useState(initialMonth.year);
  const [viewMonth, setViewMonth] = useState(initialMonth.month);
  const [inspectedDateKey, setInspectedDateKey] = useState<string | null>(null);
  const [blockedFeedback, setBlockedFeedback] = useState<string>('');

  const { approvedByDate, pendingByDate } = useMemo(
    () => getWeddingBookingMaps(announcements),
    [announcements]
  );

  const monthCells = useMemo(() => {
    const firstDayUtc = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
    // JS getUTCDay: 0=Sun..6=Sat -> Monday-first 0..6
    const startOffset = (firstDayUtc.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    const cells: Array<{ day: number; dateKey: string } | null> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, dateKey: formatYmd(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    setBlockedFeedback('');
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setBlockedFeedback('');
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const activeInspectedKey = mode === 'select' ? selectedDateKey : inspectedDateKey;
  const inspectedApproved = activeInspectedKey
    ? approvedByDate.get(activeInspectedKey) || []
    : [];
  const inspectedPending = activeInspectedKey
    ? pendingByDate.get(activeInspectedKey) || []
    : [];

  const handleDayClick = (dateKey: string) => {
    const approvedList = approvedByDate.get(dateKey) || [];
    const isPast = dateKey < todayKey;
    const formatted = formatWeddingDateTurkish(dateKey);

    if (mode === 'select') {
      if (approvedList.length > 0) {
        setBlockedFeedback(
          `${formatted} tarihinde onaylı düğün (${approvedList[0].title}) bulunduğundan bu gün doludur. Lütfen boş bir gün seçin.`
        );
        return;
      }
      if (!allowPastDates && isPast) {
        setBlockedFeedback('Geçmiş bir tarih seçilemez. Lütfen bugünden sonraki boş bir günü seçin.');
        return;
      }
      setBlockedFeedback('');
      onSelectEmptyDate?.(dateKey, formatted);
      return;
    }

    // browse mode
    setBlockedFeedback('');
    setInspectedDateKey(dateKey);
  };

  const monthLabel = `${TURKISH_MONTHS[viewMonth - 1]} ${viewYear}`;
  const currentMonthPrefix = `${viewYear}-${String(viewMonth).padStart(2, '0')}`;
  const bookedCountInMonth = Array.from(approvedByDate.keys()).filter((k) =>
    k.startsWith(currentMonthPrefix)
  ).length;

  return (
    <div className="space-y-3">
      {/* Month Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Önceki ay"
            className="min-h-[34px] min-w-[34px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF] dark:hover:bg-[#23262E] flex items-center justify-center text-[#202124] dark:text-[#F3F4F6] cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6] min-w-[125px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Sonraki ay"
            className="min-h-[34px] min-w-[34px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF] dark:hover:bg-[#23262E] flex items-center justify-center text-[#202124] dark:text-[#F3F4F6] cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <span
          className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
            bookedCountInMonth > 0
              ? 'bg-[#DC2626]/10 text-[#DC2626] dark:text-[#F87171]'
              : 'bg-[#25865B]/10 text-[#25865B] dark:text-[#4ADE80]'
          }`}
        >
          {bookedCountInMonth > 0 ? `${bookedCountInMonth} gün dolu` : 'Tüm günler müsait'}
        </span>
      </div>

      {/* Color Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#5E5E64] dark:text-[#A1A5B0]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#DC2626] dark:text-[#F87171]">
          <span className="w-3 h-3 rounded-sm bg-[#DC2626] inline-block shrink-0" />
          <span>Dolu (Onaylı Düğün)</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="w-3 h-3 rounded-sm bg-white dark:bg-[#191B20] border border-[#D1D5DB] dark:border-[#3A3E4A] inline-block shrink-0" />
          <span>Boş / Müsait Gün</span>
        </span>
        {mode === 'select' && (
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#25865B] dark:text-[#4ADE80]">
            <span className="w-3 h-3 rounded-sm bg-[#25865B] inline-block shrink-0" />
            <span>Seçilen Gün</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="w-3 h-3 rounded-sm bg-[#F59E0B]/25 border border-[#F59E0B]/60 inline-block shrink-0" />
          <span>Onay Bekleyen</span>
        </span>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5]/60 dark:bg-[#111215] p-2.5 sm:p-3">
        <div className="grid grid-cols-7 gap-1.5 mb-1.5">
          {TURKISH_WEEKDAYS_SHORT.map((dayName) => (
            <div
              key={dayName}
              className="text-center text-[10px] font-bold uppercase tracking-wider text-[#85858B] dark:text-[#A1A5B0] py-1"
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {monthCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className={compact ? 'h-9' : 'h-10 sm:h-11'} />;
            }
            const { day, dateKey } = cell;
            const approvedList = approvedByDate.get(dateKey) || [];
            const pendingList = pendingByDate.get(dateKey) || [];
            const isBooked = approvedList.length > 0;
            const hasPending = !isBooked && pendingList.length > 0;
            const isSelected = selectedDateKey === dateKey || (!selectedDateKey && inspectedDateKey === dateKey);
            const isPast = dateKey < todayKey;
            const isToday = dateKey === todayKey;

            let cellClass =
              'bg-white dark:bg-[#191B20] border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] hover:border-[#25865B] hover:bg-[#25865B]/8';

            if (isBooked) {
              cellClass =
                'bg-[#DC2626] border-[#B91C1C] text-white font-bold shadow-xs hover:bg-[#B91C1C]';
            } else if (mode === 'select' && selectedDateKey === dateKey) {
              cellClass =
                'bg-[#25865B] border-[#1D6B48] text-white font-bold ring-2 ring-[#25865B]/35';
            } else if (mode === 'browse' && isSelected) {
              cellClass =
                'bg-[#25865B]/12 border-[#25865B] text-[#25865B] dark:text-[#4ADE80] font-bold ring-1 ring-[#25865B]/40';
            } else if (hasPending) {
              cellClass =
                'bg-[#FEF3C7] dark:bg-[#C4A46B]/18 border-[#F59E0B]/50 text-[#92400E] dark:text-[#FBBF24] font-semibold hover:border-[#F59E0B]';
            } else if (isPast && !allowPastDates) {
              cellClass =
                'bg-white/50 dark:bg-[#191B20]/40 border-[#ECECEF]/60 dark:border-[#2A2D36]/50 text-[#85858B]/60 dark:text-[#A1A5B0]/50';
            }

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => handleDayClick(dateKey)}
                title={
                  isBooked
                    ? `${formatWeddingDateTurkish(dateKey)} · DOLU (${approvedList[0].title})`
                    : hasPending
                    ? `${formatWeddingDateTurkish(dateKey)} · Onay bekleyen talep var`
                    : `${formatWeddingDateTurkish(dateKey)} · Müsait`
                }
                aria-label={
                  isBooked
                    ? `${formatWeddingDateTurkish(dateKey)}, Dolu`
                    : `${formatWeddingDateTurkish(dateKey)}, Müsait`
                }
                className={`relative ${
                  compact ? 'h-9 sm:h-10' : 'h-10 sm:h-12'
                } rounded-xl border flex flex-col items-center justify-center text-xs transition-all cursor-pointer select-none ${cellClass} ${
                  isToday && !isBooked && !(mode === 'select' && selectedDateKey === dateKey)
                    ? 'ring-1 ring-[#981F35]/50'
                    : ''
                }`}
              >
                <span className="tabular-nums leading-none">{day}</span>
                {isBooked && (
                  <span className="text-[8px] font-extrabold uppercase tracking-tight leading-none mt-0.5 text-white/95">
                    DOLU
                  </span>
                )}
                {hasPending && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Blocked Selection Feedback */}
      {blockedFeedback && (
        <div className="rounded-xl bg-[#DC2626]/10 border border-[#DC2626]/25 px-3 py-2 flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#F87171]">
          <Lock className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-snug font-medium">{blockedFeedback}</p>
        </div>
      )}

      {/* Selected / Inspected Day Status Box */}
      {activeInspectedKey && (
        <div
          className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
            inspectedApproved.length > 0
              ? 'bg-[#DC2626]/8 border-[#DC2626]/25'
              : 'bg-[#25865B]/8 border-[#25865B]/25'
          }`}
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {inspectedApproved.length > 0 ? (
                <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#25865B] shrink-0" />
              )}
              <span className="text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                {formatWeddingDateTurkish(activeInspectedKey)}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  inspectedApproved.length > 0
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#25865B] text-white'
                }`}
              >
                {inspectedApproved.length > 0 ? 'DOLU (Onaylı Düğün)' : 'MÜSAİT (Boş Gün)'}
              </span>
            </div>

            {inspectedApproved.length > 0 ? (
              <>
                <p className="text-xs font-semibold text-[#991B1B] dark:text-[#FCA5A5] truncate">
                  {inspectedApproved[0].title}
                </p>
                <p className="text-[11px] text-[#5E5E64] dark:text-[#A1A5B0]">
                  {inspectedApproved[0].timeLabel ? `${inspectedApproved[0].timeLabel} · ` : ''}
                  {inspectedApproved[0].location} — Aynı güne başka düğün eklenemez.
                </p>
              </>
            ) : (
              <p className="text-[11px] text-[#5E5E64] dark:text-[#A1A5B0]">
                {inspectedPending.length > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[#92400E] dark:text-[#FBBF24] font-medium">
                    <Clock className="w-3 h-3" />
                    Bu gün için onay bekleyen {inspectedPending.length} talep mevcut, henüz kesinleşmemiştir.
                  </span>
                ) : mode === 'select' ? (
                  'Bu boş gün düğün tarihiniz için seçildi. Aşağıya isim, soy isim ve bilgilerinizi girebilirsiniz.'
                ) : (
                  'Bu gün düğün rezervasyonu için uygundur.'
                )}
              </p>
            )}
          </div>

          {mode === 'browse' && (
            <div className="shrink-0">
              {inspectedApproved.length > 0 ? (
                onSelectBookedAnnouncement && (
                  <button
                    type="button"
                    onClick={() => onSelectBookedAnnouncement(inspectedApproved[0])}
                    className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#191B20] border border-[#DC2626]/30 text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/5 cursor-pointer"
                  >
                    Düğün Detayı
                  </button>
                )
              ) : (
                (allowPastDates || activeInspectedKey >= todayKey) &&
                onSelectEmptyDate && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEmptyDate(
                        activeInspectedKey,
                        formatWeddingDateTurkish(activeInspectedKey)
                      )
                    }
                    className="min-h-[36px] px-3.5 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CalendarHeart className="w-3.5 h-3.5" />
                    <span>Bu Güne Düğün Ekle</span>
                  </button>
                )
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
