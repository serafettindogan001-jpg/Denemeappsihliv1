import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Briefcase,
  CalendarHeart,
  Camera,
  HandHeart,
  ImagePlus,
  Send,
  X,
} from 'lucide-react';
import { INITIAL_VOLUNTEER_AREAS } from '../../data/sihliData';
import type { AnnouncementItem } from '../../types/sihli';
import {
  findApprovedWeddingConflict,
  parseWeddingDateKey,
} from '../../utils/weddingCalendar';
import { SafeImage } from '../ui/BrandMark';
import { WeddingCalendar } from '../ui/WeddingCalendar';

export type SheetMode = 'post' | 'wedding' | 'job' | 'volunteer';

interface CreateSheetModalProps {
  open: boolean;
  onClose: () => void;
  defaultMode?: SheetMode;
  photoOnly?: boolean;
  volunteerAreas?: string[];
  announcements?: AnnouncementItem[];
  initialWeddingDate?: string;
  onPublishPost: (content: string, location: string, image?: string) => void;
  onSubmitWeddingRequest: (payload: {
    title: string;
    dateLabel: string;
    timeLabel: string;
    location: string;
    contactName: string;
    contactPhone: string;
    description: string;
  }) => void;
  onSubmitJobProposal: (payload: {
    title: string;
    companyName: string;
    contactName: string;
    contactPhone: string;
    location: string;
    employmentType: string;
    description: string;
  }) => void;
  onSubmitVolunteer: (payload: {
    skillArea: string;
    note: string;
  }) => void;
  onSubmitRequest: (typeLabel: string, title: string, detail: string) => void;
}

export function CreateSheetModal({
  open,
  onClose,
  defaultMode = 'post',
  photoOnly = false,
  volunteerAreas = INITIAL_VOLUNTEER_AREAS,
  announcements = [],
  initialWeddingDate = '',
  onPublishPost,
  onSubmitWeddingRequest,
  onSubmitJobProposal,
  onSubmitVolunteer,
  onSubmitRequest,
}: CreateSheetModalProps) {
  const [mode, setMode] = useState<SheetMode>(photoOnly ? 'post' : defaultMode);
  const [content, setContent] = useState('');
  const [location, setLocation] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<string>('');

  // Wedding fields
  const [wedTitle, setWedTitle] = useState('');
  const [wedDate, setWedDate] = useState(initialWeddingDate);
  const [wedTime, setWedTime] = useState('18:30 – 23:00');
  const [wedLocation, setWedLocation] = useState('Şıhlı Sosyal Tesisleri Düğün Salonu');
  const [wedContactName, setWedContactName] = useState('');
  const [wedContactPhone, setWedContactPhone] = useState('');
  const [wedDesc, setWedDesc] = useState('');

  const wedDateKey = parseWeddingDateKey(wedDate);

  // Job fields
  const [jobTitle, setJobTitle] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobManager, setJobManager] = useState('');
  const [jobPhone, setJobPhone] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobType, setJobType] = useState('Tam Zamanlı');
  const [jobDesc, setJobDesc] = useState('');

  // Volunteer / Support fields
  const [volMode, setVolMode] = useState<'volunteer' | 'support'>('volunteer');
  const [volArea, setVolArea] = useState(volunteerAreas[0] || '');
  const [volNote, setVolNote] = useState('');
  const [supTitle, setSupTitle] = useState('');

  const [error, setError] = useState('');

  useEffect(() => {
    if (volunteerAreas.length > 0 && !volunteerAreas.includes(volArea)) {
      setVolArea(volunteerAreas[0]);
    }
  }, [volunteerAreas, volArea]);

  useEffect(() => {
    if (open) {
      setMode(photoOnly ? 'post' : defaultMode);
      if (initialWeddingDate) {
        setWedDate(initialWeddingDate);
      }
      setError('');
    }
  }, [open, photoOnly, defaultMode, initialWeddingDate]);

  if (!open) return null;

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'post') {
      if (photoOnly && !selectedPhoto) {
        setError('Lütfen paylaşmak için bir fotoğraf seçin veya yükleyin.');
        return;
      }
      if (content.trim().length < 3) {
        setError('Lütfen fotoğrafınız için kısa bir açıklama yazın.');
        return;
      }
      onPublishPost(content.trim(), location.trim() || 'Şıhlı', selectedPhoto || undefined);
      setContent('');
      setLocation('');
      setSelectedPhoto('');
      onClose();
      return;
    }

    if (mode === 'wedding') {
      if (!wedDate.trim() || !parseWeddingDateKey(wedDate)) {
        setError('Lütfen takvimden boş (müsait) bir düğün günü seçin.');
        return;
      }
      const conflict = findApprovedWeddingConflict(announcements, wedDate);
      if (conflict) {
        setError(
          `${wedDate} tarihinde onaylı bir düğün (${conflict.title}) bulunduğu için bu güne ikinci düğün eklenemez. Lütfen boş bir gün seçin.`
        );
        return;
      }
      if (!wedTitle.trim() || !wedLocation.trim() || !wedContactName.trim()) {
        setError('Lütfen düğün başlığı, iletişim kişisi (ad soyad) ve konum alanlarını doldurun.');
        return;
      }
      onSubmitWeddingRequest({
        title: wedTitle.trim(),
        dateLabel: wedDate.trim(),
        timeLabel: wedTime.trim() || '18:30 – 23:00',
        location: wedLocation.trim(),
        contactName: wedContactName.trim(),
        contactPhone: wedContactPhone.trim(),
        description: wedDesc.trim() || `${wedTitle.trim()} daveti.`,
      });
      setWedTitle('');
      setWedDate('');
      setWedContactName('');
      setWedContactPhone('');
      setWedDesc('');
      onClose();
      return;
    }

    if (mode === 'job') {
      if (
        !jobTitle.trim() ||
        !jobCompany.trim() ||
        !jobManager.trim() ||
        !jobPhone.trim() ||
        !jobLocation.trim() ||
        !jobDesc.trim()
      ) {
        setError('Lütfen unvan, firma, yönetici adı, telefon, konum ve iş tanımı alanlarını eksiksiz doldurun.');
        return;
      }
      onSubmitJobProposal({
        title: jobTitle.trim(),
        companyName: jobCompany.trim(),
        contactName: jobManager.trim(),
        contactPhone: jobPhone.trim(),
        location: jobLocation.trim(),
        employmentType: jobType.trim() || 'Tam Zamanlı',
        description: jobDesc.trim(),
      });
      setJobTitle('');
      setJobCompany('');
      setJobManager('');
      setJobPhone('');
      setJobLocation('');
      setJobDesc('');
      onClose();
      return;
    }

    if (volMode === 'volunteer') {
      if (volNote.trim().length < 5) {
        setError('Lütfen gönüllü olmak istediğiniz alan hakkında kısa bir not yazın.');
        return;
      }
      onSubmitVolunteer({
        skillArea: volArea,
        note: volNote.trim(),
      });
      setVolNote('');
      onClose();
    } else {
      if (supTitle.trim().length < 3 || volNote.trim().length < 6) {
        setError('Lütfen talep konusu ve detay alanlarını doldurun.');
        return;
      }
      onSubmitRequest('Öneri & Yardım Talebi', supTitle.trim(), volNote.trim());
      setSupTitle('');
      setVolNote('');
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-sheet-title"
    >
      <div className="w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-[#191B20] rounded-t-3xl sm:rounded-3xl shadow-xl border border-transparent dark:border-[#2A2D36] flex flex-col overflow-hidden">
        <div className="sm:hidden w-10 h-1 bg-[#ECECEF] dark:bg-[#2A2D36] rounded-full mx-auto mt-3 shrink-0" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ECECEF] dark:border-[#2A2D36] shrink-0">
          <div className="flex items-center gap-2">
            {photoOnly && <Camera className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />}
            <h2 id="create-sheet-title" className="font-display text-base font-bold text-[#202124] dark:text-[#F3F4F6]">
              {photoOnly ? 'Fotoğraf Paylaşımı' : 'Rezervasyon & Üye Bildirimi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white hover:bg-[#F7F7F5] dark:hover:bg-[#23262E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          id="create-sheet-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
        >
          {/* Show mode tabs only when NOT in exclusive Photo Share mode */}
          {!photoOnly && (
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36]">
              <button
                type="button"
                onClick={() => {
                  setMode('wedding');
                  setError('');
                }}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer px-2 ${
                  mode === 'wedding' ? 'bg-white dark:bg-[#191B20] text-[#981F35] dark:text-[#E56B7F] shadow-xs' : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white'
                }`}
              >
                <CalendarHeart className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Düğün Tarihi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('job');
                  setError('');
                }}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer px-2 ${
                  mode === 'job' ? 'bg-white dark:bg-[#191B20] text-[#981F35] dark:text-[#E56B7F] shadow-xs' : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">İş İlanı</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('volunteer');
                  setError('');
                }}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer px-2 ${
                  mode === 'volunteer' ? 'bg-white dark:bg-[#191B20] text-[#981F35] dark:text-[#E56B7F] shadow-xs' : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-white'
                }`}
              >
                <HandHeart className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Gönüllü / Talep</span>
              </button>
            </div>
          )}

          {mode === 'post' && (
            <>
              <div>
                <span className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1.5">
                  Fotoğraf Yükle veya Seç
                </span>

                {selectedPhoto && (
                  <div className="mb-2.5 aspect-16/9 w-full rounded-2xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215]">
                    <SafeImage
                      src={selectedPhoto}
                      alt="Paylaşım önizleme"
                      className="w-full h-full object-cover"
                      fallbackTitle="Fotoğraf"
                    />
                  </div>
                )}

                <label className="min-h-[44px] w-full rounded-xl border border-dashed border-[#981F35]/40 bg-[#981F35]/5 hover:bg-[#981F35]/10 text-[#981F35] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  <span>{selectedPhoto ? 'Farklı Fotoğraf Seç' : 'Cihazdan / Galeriden Fotoğraf Seç'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1.5">
                  Konum / Mahalle
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Konum veya mahalle yazın (isteğe bağlı)"
                  className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#16181D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1.5">
                  Fotoğraf Açıklaması
                </label>
                <textarea
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Köyden paylaştığınız kare hakkında birkaç cümle yazın..."
                  className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white resize-none"
                />
              </div>
            </>
          )}

          {mode === 'wedding' && (
            <div className="space-y-3.5">
              <div className="rounded-xl bg-[#981F35]/6 border border-[#981F35]/15 px-3.5 py-2.5 text-xs text-[#981F35] dark:text-[#E56B7F] leading-relaxed">
                Kırmızı dolgulu günler onaylı düğün olduğu için kapalıdır. Takvimden boş bir gün seçip isim, soy isim ve davetinize ait bilgileri girin; yönetici onayladığında seçtiğiniz gün kırmızıya dönecektir.
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1.5">
                  Takvimden Boş Gün Seçin
                </span>
                <WeddingCalendar
                  mode="select"
                  compact
                  announcements={announcements}
                  selectedDateKey={wedDateKey}
                  onSelectEmptyDate={(_key, formatted) => {
                    setWedDate(formatted);
                    setError('');
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Düğün / Nişan Başlığı (Gelin & Damat Ad Soyad)
                </label>
                <input
                  type="text"
                  value={wedTitle}
                  onChange={(e) => setWedTitle(e.target.value)}
                  placeholder="Örn: Ayşe Demir & Ali Yılmaz Düğün Merasimi"
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Seçilen Tarih
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={wedDate}
                    placeholder="Takvimden gün seçin"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm font-semibold text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] cursor-default focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">Saat</label>
                  <input
                    type="text"
                    value={wedTime}
                    onChange={(e) => setWedTime(e.target.value)}
                    placeholder="Örn: 18:30 – 23:00"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Salon / Konum
                </label>
                <input
                  type="text"
                  value={wedLocation}
                  onChange={(e) => setWedLocation(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Ad Soyad (İletişim Kişisi)
                  </label>
                  <input
                    type="text"
                    value={wedContactName}
                    onChange={(e) => setWedContactName(e.target.value)}
                    placeholder="Örn: Ahmet Kaya"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Telefon
                  </label>
                  <input
                    type="tel"
                    value={wedContactPhone}
                    onChange={(e) => setWedContactPhone(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  Davet Notu
                </label>
                <textarea
                  rows={2}
                  value={wedDesc}
                  onChange={(e) => setWedDesc(e.target.value)}
                  placeholder="Yemek ikramı, kına veya servis detayları..."
                  className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                />
              </div>
            </div>
          )}

          {mode === 'job' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36] px-3.5 py-2.5 text-xs text-[#202124] dark:text-[#F3F4F6]">
                Paylaştığınız iş ilanı yönetici onayından sonra <span className="font-semibold text-[#25865B] dark:text-[#4ADE80]">Yayında</span> durumuna geçecektir.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Aranan Unvan
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Örn: Ön Muhasebe Uzmanı"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Hangi Firma Arıyor
                  </label>
                  <input
                    type="text"
                    value={jobCompany}
                    onChange={(e) => setJobCompany(e.target.value)}
                    placeholder="Örn: Anadolu Makina A.Ş."
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Yöneticinin Adı
                  </label>
                  <input
                    type="text"
                    value={jobManager}
                    onChange={(e) => setJobManager(e.target.value)}
                    placeholder="Ad Soyad"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Yönetici Telefon / İletişim
                  </label>
                  <input
                    type="tel"
                    value={jobPhone}
                    onChange={(e) => setJobPhone(e.target.value)}
                    placeholder="05XX XXX XX XX"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    İş Yerinin Konumu
                  </label>
                  <input
                    type="text"
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="Örn: Develi OSB / Kayseri"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Çalışma Şekli
                  </label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                  >
                    <option value="Tam Zamanlı">Tam Zamanlı</option>
                    <option value="Yarı Zamanlı">Yarı Zamanlı</option>
                    <option value="Vardiyalı">Vardiyalı</option>
                    <option value="Proje Bazlı">Proje Bazlı</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  İşin Tanımı ve Özellikleri
                </label>
                <textarea
                  rows={3}
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                  placeholder="Görev tanımı, aranan şartlar, çalışma saatleri ve servis/yemek imkanları..."
                  className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                />
              </div>
            </div>
          )}

          {mode === 'volunteer' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVolMode('volunteer')}
                  className={`min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    volMode === 'volunteer'
                      ? 'border-[#981F35] bg-[#981F35]/8 text-[#981F35]'
                      : 'border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0]'
                  }`}
                >
                  Dernek Gönüllüsü Ol
                </button>
                <button
                  type="button"
                  onClick={() => setVolMode('support')}
                  className={`min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    volMode === 'support'
                      ? 'border-[#981F35] bg-[#981F35]/8 text-[#981F35]'
                      : 'border-[#ECECEF] dark:border-[#2A2D36] text-[#85858B] dark:text-[#A1A5B0]'
                  }`}
                >
                  Öneri & Yardım Talebi
                </button>
              </div>

              {volMode === 'volunteer' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Gönüllülük Alanı
                  </label>
                  <select
                    value={volArea}
                    onChange={(e) => setVolArea(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35]"
                  >
                    {volunteerAreas.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Talep / Öneri Konusu
                  </label>
                  <input
                    type="text"
                    value={supTitle}
                    onChange={(e) => setSupTitle(e.target.value)}
                    placeholder="Talep veya öneri başlığını yazın"
                    className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                  {volMode === 'volunteer' ? 'Deneyim & Müsaitlik Notunuz' : 'Detaylı Açıklama'}
                </label>
                <textarea
                  rows={3}
                  value={volNote}
                  onChange={(e) => setVolNote(e.target.value)}
                  placeholder="Yönetim kurulumuza iletmek istediğiniz detayları yazın..."
                  className="w-full rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] p-3 text-sm text-[#202124] dark:text-[#F3F4F6] dark:placeholder:text-[#717682] focus:outline-none focus:border-[#981F35] resize-none"
                />
              </div>
            </div>
          )}

          {error && <p className="text-xs font-medium text-[#C9364B]">{error}</p>}
        </form>

        {/* Bottom Action Bar */}
        <div className="px-5 py-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] sm:py-3.5 border-t border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#14161A] flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-xl bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            form="create-sheet-form"
            className="flex-1 min-h-[42px] flex items-center justify-center gap-2 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {mode === 'post'
                ? 'Fotoğrafı Paylaş'
                : mode === 'wedding'
                ? 'Düğün Tarihini Onaya Gönder'
                : mode === 'job'
                ? 'İş İlanını Onaya Gönder'
                : 'Yönetime Gönder'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
