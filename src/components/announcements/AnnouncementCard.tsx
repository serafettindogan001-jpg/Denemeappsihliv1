import { useState, type FormEvent } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { AnnouncementItem, EventApplication } from '../../types/sihli';
import {
  CommunityEventIcon,
  JobListingIcon,
  MourningRibbonIcon,
  SafeImage,
  WeddingRingsIcon,
} from '../ui/BrandMark';

interface AnnouncementCardProps {
  item: AnnouncementItem;
  onSelect: (item: AnnouncementItem) => void;
  approvedCount?: number;
  myApplication?: EventApplication;
  isRead?: boolean;
}

export function AnnouncementCard({
  item,
  onSelect,
  approvedCount = 0,
  myApplication,
  isRead,
}: AnnouncementCardProps) {
  const showReadState = typeof isRead === 'boolean';

  // İş İlanları: Crisp crafted icon + title, company & location
  if (item.category === 'is') {
    return (
      <button
        type="button"
        onClick={() => onSelect(item)}
        className={`w-full min-h-[72px] text-left rounded-2xl bg-gradient-to-br from-[#F7F7F9] to-[#ECEEF2] dark:from-[#191B20] dark:to-[#1F2229] border px-4 py-3.5 transition-all duration-150 active:scale-[0.99] hover:border-[#981F35]/35 cursor-pointer ${
          showReadState && !isRead
            ? 'border-[#981F35]/45 shadow-xs'
            : showReadState && isRead
              ? 'border-[#E3E5EA] dark:border-[#2A2D36] opacity-85'
              : 'border-[#E3E5EA] dark:border-[#2A2D36]'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#981F35]/10 dark:bg-[#981F35]/20 ring-1 ring-[#981F35]/15 flex items-center justify-center shrink-0 text-[#981F35] dark:text-[#E56B7F]">
              <JobListingIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F] break-words">
                  İş İlanı · {item.employmentType || 'Tam Zamanlı'}
                </p>
                {showReadState && (
                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                      isRead
                        ? 'bg-[#202124]/8 dark:bg-white/10 text-[#616268] dark:text-[#A1A5B0]'
                        : 'bg-[#981F35] text-white'
                    }`}
                  >
                    {isRead ? 'Okundu' : 'Yeni'}
                  </span>
                )}
              </div>
              <p className="font-display text-[15px] font-semibold text-[#202124] dark:text-[#F3F4F6] leading-snug mt-0.5 break-words">
                {item.title}
              </p>
              <p className="text-xs text-[#616268] dark:text-[#A1A5B0] mt-0.5 font-medium break-words">
                {item.companyName || 'Şıhlı İşletmesi'}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0" />
        </div>
      </button>
    );
  }

  if (item.category === 'cenaze') {
    return (
      <button
        type="button"
        onClick={() => onSelect(item)}
        className={`w-full text-left rounded-2xl bg-gradient-to-br from-[#232429] to-[#131417] text-white p-4 shadow-sm transition-transform duration-150 active:scale-[0.99] cursor-pointer ${
          showReadState && isRead ? 'opacity-85' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/14 ring-1 ring-white/20 flex items-center justify-center shrink-0 text-white">
              <MourningRibbonIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[11px] font-medium text-white/65">
                  Cenaze & Taziye · {item.burialDate || item.dateLabel}
                  {item.burialTime ? ` · ${item.burialTime}` : ''}
                </p>
                {showReadState && (
                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                      isRead ? 'bg-white/15 text-white/75' : 'bg-[#FDE68A] text-[#1A1B1F]'
                    }`}
                  >
                    {isRead ? 'Okundu' : 'Yeni'}
                  </span>
                )}
              </div>
              <h3 className="font-display text-[15px] font-semibold text-white mt-0.5 leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-white/75 mt-1.5 line-clamp-2 leading-relaxed">
                {item.condolenceHouse
                  ? `Taziye: ${item.condolenceHouse} — Konumu görüntüleyin`
                  : item.summary}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-white/50 shrink-0 mt-1" />
        </div>
      </button>
    );
  }

  if (item.category === 'dugun') {
    return (
      <button
        type="button"
        onClick={() => onSelect(item)}
        className={`w-full text-left rounded-2xl bg-gradient-to-br from-[#981F35] to-[#681525] text-white p-4 shadow-sm transition-transform duration-150 active:scale-[0.99] cursor-pointer ${
          showReadState && isRead ? 'opacity-85' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/14 ring-1 ring-white/20 flex items-center justify-center shrink-0 text-[#FCE7B2]">
              <WeddingRingsIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[11px] font-medium text-white/75">
                  Düğün & Nişan · {item.dateLabel}
                </p>
                {showReadState && (
                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                      isRead ? 'bg-white/15 text-white/80' : 'bg-white text-[#981F35]'
                    }`}
                  >
                    {isRead ? 'Okundu' : 'Yeni'}
                  </span>
                )}
              </div>
              <h3 className="font-display text-[15px] font-semibold text-white mt-0.5 leading-snug">
                {item.title}
              </h3>
              <p className="text-xs text-white/80 mt-1.5 line-clamp-2 leading-relaxed">
                {item.summary}
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-white/60 shrink-0 mt-1" />
        </div>
      </button>
    );
  }

  // Etkinlik
  const isLimited = item.capacityType === 'limited';
  const statusLabel = myApplication
    ? myApplication.status === 'approved'
      ? 'Başvurunuz Kabul Edildi'
      : myApplication.status === 'rejected'
      ? 'Başvurunuz Reddedildi'
      : 'Başvuru Değerlendiriliyor'
    : null;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`w-full text-left rounded-2xl bg-gradient-to-br from-[#25865B] to-[#17593B] text-white p-4 shadow-sm transition-transform duration-150 active:scale-[0.99] cursor-pointer ${
        showReadState && isRead ? 'opacity-85' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/14 ring-1 ring-white/20 flex items-center justify-center shrink-0 text-white">
            <CommunityEventIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-[11px] font-medium text-white/80">
                Etkinlik · {item.dateLabel} ·{' '}
                {isLimited
                  ? `${item.capacityLimit || 70} Kişi Sınırlı (${approvedCount}/${item.capacityLimit || 70})`
                  : 'Sınırsız · Herkese Açık'}
              </p>
              {showReadState && (
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                    isRead ? 'bg-white/15 text-white/80' : 'bg-white text-[#17593B]'
                  }`}
                >
                  {isRead ? 'Okundu' : 'Yeni'}
                </span>
              )}
            </div>
            <h3 className="font-display text-[15px] font-semibold text-white mt-0.5 leading-snug">
              {item.title}
            </h3>
            <p className="text-xs text-white/80 mt-1.5 line-clamp-2 leading-relaxed">
              {item.summary}
            </p>
            {statusLabel && (
              <p className="text-[11px] font-semibold text-[#FDE68A] mt-1.5">
                {statusLabel}
              </p>
            )}
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-white/60 shrink-0 mt-1" />
      </div>
    </button>
  );
}

export function AnnouncementDetailModal({
  item,
  onClose,
  onShareFeedback,
  eventApplications = [],
  currentMemberName,
  onSubmitEventApplication,
}: {
  item: AnnouncementItem | null;
  onClose: () => void;
  onShareFeedback: (msg: string) => void;
  eventApplications?: EventApplication[];
  currentMemberName?: string;
  onSubmitEventApplication?: (
    eventId: string,
    answers: { question: string; answer: string }[]
  ) => void;
}) {
  const [unlimitedJoined, setUnlimitedJoined] = useState(false);
  const [jobApplied, setJobApplied] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [questionAnswers, setQuestionAnswers] = useState<Record<number, string>>({});
  const [formError, setFormError] = useState('');

  if (!item) return null;

  const categoryNames: Record<AnnouncementItem['category'], string> = {
    cenaze: 'Cenaze & Taziye Duyurusu',
    dugun: 'Düğün & Nişan Daveti',
    etkinlik: 'Köy & Topluluk Etkinliği',
    is: 'İş İlanı Detayı',
  };

  const eventApps = eventApplications.filter((a) => a.eventId === item.id);
  const approvedForEvent = eventApps.filter((a) => a.status === 'approved').length;
  const myApp = eventApps.find(
    (a) => currentMemberName && a.applicantName.toLowerCase() === currentMemberName.toLowerCase()
  );

  const isLimitedEvent = item.category === 'etkinlik' && item.capacityType === 'limited';
  const questions = item.eventQuestions && item.eventQuestions.length > 0 ? item.eventQuestions : [];
  const answeredCount = questions.filter((_, idx) => (questionAnswers[idx] || '').trim().length > 0).length;

  const handleEventFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const missingIdx = questions.findIndex((_, idx) => !(questionAnswers[idx] || '').trim());
    if (missingIdx !== -1) {
      setFormError(`Lütfen ${missingIdx + 1}. soruyu yanıtlayın.`);
      return;
    }
    const payload = questions.map((q, idx) => ({
      question: q,
      answer: (questionAnswers[idx] || '').trim(),
    }));
    onSubmitEventApplication?.(item.id, payload);
    setShowEventForm(false);
    setQuestionAnswers({});
  };

  const condolenceMapTarget = item.condolenceMapQuery || item.mapQuery || item.condolenceLocation || item.location;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="announcement-detail-title"
    >
      <div className="w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-[#191B20] rounded-t-3xl sm:rounded-3xl shadow-xl border border-transparent dark:border-[#2A2D36] flex flex-col overflow-hidden">
        <div className="sm:hidden w-10 h-1 bg-[#ECECEF] dark:bg-[#2A2D36] rounded-full mx-auto mt-3 shrink-0" />

        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                item.category === 'cenaze'
                  ? 'bg-[#202124] dark:bg-[#2E323C] text-white'
                  : 'bg-[#981F35]/10 dark:bg-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F]'
              }`}
            >
              {item.category === 'cenaze' ? (
                <MourningRibbonIcon className="w-4 h-4" />
              ) : item.category === 'dugun' ? (
                <WeddingRingsIcon className="w-4 h-4" />
              ) : item.category === 'etkinlik' ? (
                <CommunityEventIcon className="w-4 h-4" />
              ) : (
                <JobListingIcon className="w-4 h-4" />
              )}
            </span>
            <span>{categoryNames[item.category]}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {item.image && !showEventForm && (
            <div className="w-full aspect-video rounded-2xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36]">
              <SafeImage
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover"
                fallbackTitle={item.title}
              />
            </div>
          )}

          <div>
            <h2
              id="announcement-detail-title"
              className="font-display text-xl font-bold text-[#202124] dark:text-[#F3F4F6] leading-snug"
            >
              {item.title}
            </h2>
            {item.companyName && (
              <p className="text-sm font-semibold text-[#981F35] dark:text-[#E56B7F] mt-1">{item.companyName}</p>
            )}
          </div>

          {/* Event Capacity & Application Status Banner */}
          {item.category === 'etkinlik' && (
            <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#202124] dark:text-[#F3F4F6]">
                  <Users className="w-4 h-4 text-[#25865B] dark:text-[#4ADE80]" />
                  {isLimitedEvent
                    ? `Sınırlı Kontenjan · ${item.capacityLimit || 70} Kişi`
                    : 'Sınırsız Katılım · Herkese Açık'}
                </span>
                {isLimitedEvent && (
                  <span className="font-mono text-xs font-semibold text-[#25865B] dark:text-[#4ADE80] tabular-nums">
                    {approvedForEvent} / {item.capacityLimit || 70} Onaylı
                  </span>
                )}
              </div>

              {isLimitedEvent && questions.length > 0 && !myApp && (
                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] leading-relaxed">
                  Bu etkinlik {item.capacityLimit || 70} kişi ile sınırlıdır. Başvuru yapmak için yönetici tarafından belirlenen{' '}
                  <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">{questions.length} soruyu</span> yanıtlamalısınız.
                </p>
              )}

              {myApp && (
                <div
                  className={`rounded-xl p-3 border flex items-center gap-2.5 ${
                    myApp.status === 'approved'
                      ? 'bg-[#25865B]/10 border-[#25865B]/25 text-[#25865B] dark:text-[#4ADE80]'
                      : myApp.status === 'rejected'
                      ? 'bg-[#C9364B]/10 border-[#C9364B]/25 text-[#C9364B]'
                      : 'bg-[#981F35]/8 border-[#981F35]/20 text-[#981F35] dark:text-[#E56B7F]'
                  }`}
                >
                  {myApp.status === 'approved' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : myApp.status === 'rejected' ? (
                    <XCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 shrink-0" />
                  )}
                  <div className="text-xs">
                    <p className="font-bold">
                      {myApp.status === 'approved'
                        ? 'Etkinlik Başvurunuz Kabul Edildi'
                        : myApp.status === 'rejected'
                        ? 'Etkinlik Başvurunuz Reddedildi'
                        : 'Başvurunuz Yönetici Değerlendirmesinde'}
                    </p>
                    <p className="opacity-85">
                      {myApp.answers.length > 0
                        ? `${myApp.answers.length} soruluk formunuz yönetime iletildi (${myApp.submittedAt}).`
                        : `Etkinlik başvurunuz yönetime iletildi (${myApp.submittedAt}).`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Event Application Form (Questions) */}
          {isLimitedEvent && showEventForm && !myApp ? (
            <form id="event-app-form" onSubmit={handleEventFormSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Etkinlik Başvuru Soruları
                </h3>
                <span className="font-mono text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] tabular-nums">
                  {answeredCount}/{questions.length} Yanıt
                </span>
              </div>

              <div className="space-y-3">
                {questions.map((questionText, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] p-3.5 space-y-2">
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] leading-snug">
                      {idx + 1}. {questionText}
                    </label>
                    <input
                      type="text"
                      required
                      value={questionAnswers[idx] || ''}
                      onChange={(e) =>
                        setQuestionAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      placeholder="Yanıtınızı yazın..."
                      className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                    />
                  </div>
                ))}
              </div>

              {formError && <p className="text-xs font-medium text-[#C9364B]">{formError}</p>}
            </form>
          ) : (
            <>
              <p className="text-sm text-[#202124]/85 dark:text-[#E5E7EB] leading-relaxed">{item.description}</p>

              {/* CENAZE & TAZİYE ÖZEL DİKEY ALANLAR */}
              {item.category === 'cenaze' && (
                <div className="border-t border-[#ECECEF] dark:border-[#2A2D36] pt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] p-3.5">
                      <span className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0] block">Defin Tarihi</span>
                      <span className="text-sm font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5 block">
                        {item.burialDate || item.dateLabel}
                      </span>
                    </div>
                    <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] p-3.5">
                      <span className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0] block">Defin Saati</span>
                      <span className="text-sm font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5 block">
                        {item.burialTime || item.timeLabel || 'Öğle Namazı'}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] p-3.5 space-y-1">
                    <span className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0] block">Defin Yeri</span>
                    <span className="text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] block">
                      {item.burialPlace || item.location}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#202124] text-white p-4 space-y-2.5">
                    <div>
                      <span className="text-[11px] text-white/65 block">Taziyeevi</span>
                      <p className="font-display text-sm font-bold text-white mt-0.5">
                        {item.condolenceHouse || 'Şıhlı Taziye Evi'}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-white/65 block">Taziye Yerinin Konumu</span>
                      <p className="text-xs text-white/90 mt-0.5 leading-relaxed">
                        {item.condolenceLocation || item.location}
                      </p>
                    </div>
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(condolenceMapTarget)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[40px] w-full rounded-xl bg-white text-[#202124] hover:bg-[#F7F7F5] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5 text-[#981F35]" />
                      <span>Taziye Yerinin Konumunu Haritada Aç</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#85858B]" />
                    </a>
                  </div>

                  {item.contactName && (
                    <div className="flex items-start gap-3 pt-1">
                      <Phone className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Taziye İletişim</span>
                        <span className="font-medium text-[#202124] dark:text-[#F3F4F6]">
                          {item.contactName}
                          {item.contactPhone ? ` · ${item.contactPhone}` : ''}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* İŞ İLANI DİKEY DETAY LİSTESİ */}
              {item.category === 'is' && (
                <div className="border-t border-[#ECECEF] dark:border-[#2A2D36] pt-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <Briefcase className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Aranan Unvan</span>
                      <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">{item.title}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Building2 className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Firma Adı</span>
                      <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">
                        {item.companyName || 'Belirtilmedi'}
                      </span>
                    </div>
                  </div>

                  {item.contactName && (
                    <div className="flex items-start gap-3">
                      <User className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Yöneticinin Adı</span>
                        <span className="font-semibold text-[#202124] dark:text-[#F3F4F6]">{item.contactName}</span>
                      </div>
                    </div>
                  )}

                  {item.contactPhone && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Yönetici İletişim / Telefon</span>
                        <a
                          href={`tel:${item.contactPhone.replace(/\s+/g, '')}`}
                          className="font-mono font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline tabular-nums"
                        >
                          {item.contactPhone}
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                    <div className="text-sm flex-1">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">İş Yerinin Konumu</span>
                      <span className="font-medium text-[#202124] dark:text-[#F3F4F6] block">{item.location}</span>
                      {item.mapQuery && (
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(item.mapQuery)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline mt-1"
                        >
                          <span>Konumu Haritada Aç</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {item.employmentType && (
                    <div className="text-sm pt-1">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Çalışma Şekli</span>
                      <span className="font-medium text-[#202124] dark:text-[#F3F4F6]">{item.employmentType}</span>
                    </div>
                  )}

                  {item.salaryRange && (
                    <div className="text-sm">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Ücret & Yan Haklar</span>
                      <span className="font-medium text-[#202124] dark:text-[#F3F4F6]">{item.salaryRange}</span>
                    </div>
                  )}

                  {item.requirements && item.requirements.length > 0 && (
                    <div className="text-sm">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs mb-1.5">İşin Özellikleri & Nitelikler</span>
                      <ul className="space-y-1.5 text-sm text-[#202124]/85 dark:text-[#E5E7EB] list-disc pl-4">
                        {item.requirements.map((req, idx) => (
                          <li key={idx}>{req}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* DÜĞÜN & ETKİNLİK STANDART ALANLARI */}
              {(item.category === 'dugun' || item.category === 'etkinlik') && (
                <div className="border-t border-[#ECECEF] dark:border-[#2A2D36] pt-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Tarih & Saat</span>
                      <span className="font-medium text-[#202124] dark:text-[#F3F4F6]">
                        {item.dateLabel}
                        {item.timeLabel ? ` · ${item.timeLabel}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                    <div className="text-sm flex-1">
                      <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">Konum</span>
                      <span className="font-medium text-[#202124] dark:text-[#F3F4F6] block">{item.location}</span>
                      {item.mapQuery && (
                        <a
                          href={`https://maps.google.com/?q=${encodeURIComponent(item.mapQuery)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline mt-1"
                        >
                          <span>Haritada Aç</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {item.contactName && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-[#85858B] dark:text-[#A1A5B0] shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <span className="text-[#85858B] dark:text-[#A1A5B0] block text-xs">İletişim</span>
                        <span className="font-medium text-[#202124] dark:text-[#F3F4F6]">
                          {item.contactName}
                          {item.contactPhone ? ` · ${item.contactPhone}` : ''}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] flex items-center gap-3 shrink-0">
          {isLimitedEvent ? (
            myApp ? (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#202124] text-white text-sm font-semibold hover:bg-black transition-colors cursor-pointer"
              >
                Tamam
              </button>
            ) : showEventForm ? (
              <button
                type="submit"
                form="event-app-form"
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Başvuruyu Gönder
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (questions.length === 0) {
                    onSubmitEventApplication?.(item.id, []);
                  } else {
                    setShowEventForm(true);
                  }
                }}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {questions.length > 0 ? `Başvuru Yap (${questions.length} Soru)` : 'Başvuru Yap'}
              </button>
            )
          ) : item.category === 'etkinlik' ? (
            <button
              type="button"
              onClick={() => {
                setUnlimitedJoined(true);
                onShareFeedback('Etkinlik katılım kaydınız alındı.');
              }}
              disabled={unlimitedJoined}
              className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                unlimitedJoined
                  ? 'bg-[#25865B] text-white'
                  : 'bg-[#981F35] hover:bg-[#681525] text-white'
              }`}
            >
              {unlimitedJoined ? 'Katılımınız Kaydedildi' : 'Etkinliğe Katıl (Sınırsız)'}
            </button>
          ) : item.category === 'is' ? (
            <button
              type="button"
              onClick={() => {
                setJobApplied(true);
                onShareFeedback('İş ilanı başvurunuz firma yöneticisine iletildi.');
              }}
              disabled={jobApplied}
              className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                jobApplied
                  ? 'bg-[#25865B] text-white'
                  : 'bg-[#981F35] hover:bg-[#681525] text-white'
              }`}
            >
              {jobApplied ? 'Başvurunuz İletildi' : 'İlana Başvur'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#202124] text-white text-sm font-semibold hover:bg-black transition-colors cursor-pointer"
            >
              Tamam
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
