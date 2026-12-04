import { useState } from 'react';
import {
  Briefcase,
  CalendarHeart,
  CheckCircle2,
  Clock,
  HandHeart,
  MapPin,
  MessageSquare,
  Send,
  XCircle,
} from 'lucide-react';
import type {
  AnnouncementItem,
  FormReplyMessage,
  NavTab,
  VolunteerApplication,
} from '../../types/sihli';
import { sortAnnouncementsNewestFirst } from '../../utils/text';
import { WeddingCalendar } from '../ui/WeddingCalendar';

interface ReservationsViewProps {
  memberFullName: string;
  memberPhone?: string;
  isAdmin?: boolean;
  announcements: AnnouncementItem[];
  volunteers: VolunteerApplication[];
  onNavigate: (tab: NavTab) => void;
  onSelectAnnouncement: (item: AnnouncementItem) => void;
  onOpenSubmission: (mode: 'wedding' | 'job' | 'volunteer', preselectedDate?: string) => void;
  onReplyAnnouncement?: (annId: string, text: string) => void;
  onReplyVolunteer?: (volId: string, text: string) => void;
}

function ReplyThreadBox({
  replies,
  onSendReply,
  placeholder,
}: {
  replies?: FormReplyMessage[];
  onSendReply?: (text: string) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');

  if ((!replies || replies.length === 0) && !onSendReply) return null;

  return (
    <div className="mt-2.5 pt-2.5 border-t border-[#ECECEF] dark:border-[#2A2D36] space-y-2">
      {replies && replies.length > 0 && (
        <div className="space-y-1.5">
          {replies.map((rep) => {
            const isFromAdmin = rep.senderRole === 'admin';
            return (
              <div
                key={rep.id}
                className={`rounded-xl px-3 py-2 text-xs ${
                  isFromAdmin
                    ? 'bg-[#981F35]/8 dark:bg-[#981F35]/18 border border-[#981F35]/20'
                    : 'bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1 mb-0.5">
                  <span
                    className={`font-semibold text-[11px] ${
                      isFromAdmin
                        ? 'text-[#981F35] dark:text-[#E56B7F]'
                        : 'text-[#202124] dark:text-[#F3F4F6]'
                    }`}
                  >
                    {isFromAdmin ? 'Dernek Yönetimi' : rep.senderName}
                  </span>
                  <span className="text-[10px] text-[#85858B] dark:text-[#A1A5B0]">
                    {rep.createdAt}
                  </span>
                </div>
                <p className="text-[#202124]/90 dark:text-[#E5E7EB] leading-relaxed">
                  {rep.text}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {onSendReply && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = draft.trim();
            if (!trimmed) return;
            onSendReply(trimmed);
            setDraft('');
          }}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] text-xs text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
          />
          <button
            type="submit"
            className="min-h-[36px] px-3 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Send className="w-3 h-3" />
            <span>Gönder</span>
          </button>
        </form>
      )}
    </div>
  );
}

export function ReservationsView({
  memberFullName,
  memberPhone = '',
  announcements,
  volunteers,
  onNavigate,
  onSelectAnnouncement,
  onOpenSubmission,
  onReplyAnnouncement,
  onReplyVolunteer,
}: ReservationsViewProps) {
  const memberDigits = memberPhone.replace(/\D/g, '');
  const memberLower = memberFullName.trim().toLowerCase();

  const matchesMember = (name?: string, phone?: string) => {
    const pDigits = (phone || '').replace(/\D/g, '');
    if (memberDigits && pDigits && pDigits === memberDigits) return true;
    if (name && name.trim().toLowerCase() === memberLower) return true;
    return false;
  };

  const approvedWeddings = sortAnnouncementsNewestFirst(
    announcements.filter(
      (a) => a.category === 'dugun' && a.published && a.approvalStatus === 'approved'
    )
  );

  const mySubmittedAnnouncements = sortAnnouncementsNewestFirst(
    announcements.filter(
      (a) => a.submittedBy && matchesMember(a.submittedBy, a.contactPhone)
    )
  );

  const myVolunteers = volunteers.filter((v) =>
    matchesMember(v.fullName, v.phone)
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Main Rezervasyon & Üye Bildirim Hub (Moved from HomeView) */}
      <section
        aria-labelledby="reservation-hub-heading"
        className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-[#981F35] dark:text-[#E56B7F] uppercase tracking-wider">
              Rezervasyon & Üye Bildirim Alanı
            </p>
            <h2
              id="reservation-hub-heading"
              className="font-display text-base sm:text-xl font-bold text-[#202124] dark:text-[#F3F4F6] mt-0.5"
            >
              Düğün Tarihleri, İş İlanı ve Gönüllü Başvurusu
            </h2>
            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-1">
              Köy konağı salon rezervasyonları, düğün/nişan tarih bildirimi, iş ilanı önerisi ve gönüllülük başvurularınızı buradan iletebilirsiniz.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('announcements')}
            className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline text-left sm:text-right cursor-pointer shrink-0"
          >
            Tüm Takvimi Gör
          </button>
        </div>

        {/* 3 Compact Action Buttons for Member Submissions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenSubmission('wedding')}
            className="min-h-[38px] px-3 py-2 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer"
          >
            <CalendarHeart className="w-4 h-4 shrink-0" />
            <span>Düğün Tarihi Ekle</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenSubmission('job')}
            className="min-h-[38px] px-3 py-2 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF] dark:hover:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer"
          >
            <Briefcase className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F] shrink-0" />
            <span>İş İlanı Ekle</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenSubmission('volunteer')}
            className="min-h-[38px] px-3 py-2 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF] dark:hover:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] text-[#202124] dark:text-[#F3F4F6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer"
          >
            <HandHeart className="w-4 h-4 text-[#25865B] dark:text-[#4ADE80] shrink-0" />
            <span>Gönüllü / Talep Ekle</span>
          </button>
        </div>
      </section>

      {/* Interactive Wedding Availability Calendar */}
      <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CalendarHeart className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
              <h3 className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
                Düğün & Nişan Doluluk Takvimi
              </h3>
            </div>
            <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
              Kırmızı renkli günler onaylanmış düğün olduğu için doludur. Boş bir güne dokunarak o güne düğün talebi girebilirsiniz.
            </p>
          </div>
        </div>

        <WeddingCalendar
          mode="browse"
          announcements={announcements}
          onSelectEmptyDate={(_dateKey, formatted) => onOpenSubmission('wedding', formatted)}
          onSelectBookedAnnouncement={onSelectAnnouncement}
        />
      </section>

      {/* Upcoming Approved Weddings & Engagements */}
      <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarHeart className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
            <h3 className="font-display text-sm sm:text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
              Yaklaşan Onaylı Düğün & Nişan Tarihleri ({approvedWeddings.length})
            </h3>
          </div>
        </div>

        {approvedWeddings.length === 0 ? (
          <p className="text-sm text-[#85858B] dark:text-[#A1A5B0]">
            Şu anda onaylanmış yaklaşan düğün veya nişan tarihi bulunmuyor.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {approvedWeddings.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onSelectAnnouncement(w)}
                className="text-left rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] hover:bg-[#ECECEF]/70 dark:hover:bg-[#23262E] border border-[#ECECEF] dark:border-[#2A2D36] px-4 py-3.5 transition-colors cursor-pointer space-y-1"
              >
                <p className="text-xs font-semibold text-[#981F35] dark:text-[#E56B7F]">
                  {w.dateLabel}
                  {w.timeLabel ? ` · ${w.timeLabel}` : ''}
                </p>
                <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                  {w.title}
                </p>
                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F] shrink-0 mt-0.5" />
                  <span className="leading-snug">{w.location}</span>
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Member's Submitted Reservations & Applications Status (Strictly Private to Owner) */}
      {(mySubmittedAnnouncements.length > 0 || myVolunteers.length > 0) && (
        <section className="rounded-3xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
              Gönderdiğim Rezervasyon & Bildirim Talepleri
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#85858B] dark:text-[#A1A5B0]">
              <MessageSquare className="w-3.5 h-3.5 text-[#981F35] dark:text-[#E56B7F]" />
              <span>Yalnızca size görünür</span>
            </span>
          </div>
          <div className="divide-y divide-[#ECECEF] dark:divide-[#2A2D36]">
            {mySubmittedAnnouncements.map((item) => (
              <div key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                      {item.dateLabel} · {item.location}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                      item.approvalStatus === 'approved'
                        ? 'text-[#25865B] dark:text-[#4ADE80]'
                        : item.approvalStatus === 'rejected'
                        ? 'text-[#C9364B]'
                        : 'text-[#981F35] dark:text-[#E56B7F]'
                    }`}
                  >
                    {item.approvalStatus === 'approved' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : item.approvalStatus === 'rejected' ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {item.approvalStatus === 'approved'
                        ? 'Onaylandı'
                        : item.approvalStatus === 'rejected'
                        ? 'Reddedildi'
                        : 'Onay Bekliyor'}
                    </span>
                  </span>
                </div>
                <ReplyThreadBox
                  replies={item.replies}
                  onSendReply={
                    onReplyAnnouncement
                      ? (text) => onReplyAnnouncement(item.id, text)
                      : undefined
                  }
                  placeholder="Yönetime bu talep hakkında yanıt yazın..."
                />
              </div>
            ))}
            {myVolunteers.map((v) => (
              <div key={v.id} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold text-[#202124] dark:text-[#F3F4F6]">
                      Gönüllü Başvurusu · {v.skillArea}
                    </p>
                    <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">{v.note}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      v.status === 'Onaylandı'
                        ? 'text-[#25865B] dark:text-[#4ADE80]'
                        : v.status === 'Reddedildi'
                        ? 'text-[#C9364B]'
                        : 'text-[#981F35] dark:text-[#E56B7F]'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>
                <ReplyThreadBox
                  replies={v.replies}
                  onSendReply={
                    onReplyVolunteer ? (text) => onReplyVolunteer(v.id, text) : undefined
                  }
                  placeholder="Yönetime gönüllülük başvurunuz hakkında yanıt yazın..."
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
