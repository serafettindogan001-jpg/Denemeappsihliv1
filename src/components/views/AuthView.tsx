import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  LockKeyhole,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import type { MemberRecord, UserSession } from '../../types/sihli';
import { HERO_MOUNTAIN_IMAGE, MEMBER_AVATAR_IMAGE } from '../../data/sihliData';
import { formatPersonName } from '../../utils/text';
import { MountainSilhouetteOverlay, SafeImage, SihliCrestLogo } from '../ui/BrandMark';
import { PrivacyKvkkModal } from '../modals/PrivacyKvkkModal';

interface AuthViewProps {
  members: MemberRecord[];
  onLoginSuccess: (session: UserSession, targetTab?: 'home' | 'dashboard') => void;
  onRegisterMember: (payload: {
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
    password: string;
    villageAddress: string;
    adanaAddress: string;
    avatar?: string;
  }) => void;
}

type AuthGateTab = 'member-login' | 'member-register' | 'admin-login';

export function AuthView({
  members,
  onLoginSuccess,
  onRegisterMember,
}: AuthViewProps) {
  const [tab, setTab] = useState<AuthGateTab>('member-login');

  // Member Login state (varsayılan ilk giriş normal üye: Ahmet Yıldırım)
  const [loginPhone, setLoginPhone] = useState('0533 412 67 89');
  const [loginPassword, setLoginPassword] = useState('123456');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);

  // Member Registration state
  const [regFirstName, setRegFirstName] = useState('');
  const [regLastName, setRegLastName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regVillageAddress, setRegVillageAddress] = useState('');
  const [regAdanaAddress, setRegAdanaAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [regAvatar, setRegAvatar] = useState<string>('');
  const [regKvkkAccepted, setRegKvkkAccepted] = useState(false);
  const [kvkkOpen, setKvkkOpen] = useState(false);

  // Admin Login state
  const [adminUser, setAdminUser] = useState('yonetici@sihli.org');
  const [adminPassword, setAdminPassword] = useState('sihli2026');
  const [showAdminPass, setShowAdminPass] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  const normalizeDigits = (val: string) => val.replace(/\D/g, '');

  const handleMemberLogin = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (forgotMode) {
      if (normalizeDigits(loginPhone).length < 10) {
        setFeedback({ type: 'error', text: 'Lütfen geçerli bir telefon numarası girin.' });
        return;
      }
      setFeedback({
        type: 'success',
        text: 'Şifre sıfırlama doğrulama kodu telefonunuza gönderildi.',
      });
      setForgotMode(false);
      return;
    }

    const inputDigits = normalizeDigits(loginPhone);
    if (inputDigits.length < 10 || loginPassword.trim().length < 4) {
      setFeedback({
        type: 'error',
        text: 'Telefon numarası ve en az 4 haneli şifre gereklidir.',
      });
      return;
    }

    const found = members.find((m) => normalizeDigits(m.phone) === inputDigits);
    if (!found) {
      setFeedback({
        type: 'error',
        text: 'Bu numara ile kayıtlı üyelik bulunamadı. Lütfen "Üye Ol" sekmesinden kayıt oluşturun.',
      });
      return;
    }

    const expectedPassword = found.password || '123456';
    if (loginPassword.trim() !== expectedPassword) {
      setFeedback({
        type: 'error',
        text: 'Girdiğiniz şifre hatalı. Lütfen kontrol edip tekrar deneyin.',
      });
      return;
    }

    onLoginSuccess(
      {
        role: found.role === 'Yönetici' ? 'admin' : 'member',
        fullName: formatPersonName(found.fullName),
        firstName: found.firstName ? formatPersonName(found.firstName) : undefined,
        lastName: found.lastName ? formatPersonName(found.lastName) : undefined,
        phone: found.phone,
        neighborhood: found.neighborhood,
        villageAddress: found.villageAddress || 'Şıhlı Köyü, Yukarı Mahalle',
        adanaAddress: found.adanaAddress || 'Seyhan / Adana',
        status: found.status,
        avatar: found.avatar || MEMBER_AVATAR_IMAGE,
      },
      'home'
    );
  };

  const handleRegAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setRegAvatar(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleMemberRegister = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!regFirstName.trim() || !regLastName.trim()) {
      setFeedback({ type: 'error', text: 'Lütfen adınızı ve soyadınızı girin.' });
      return;
    }
    const digits = normalizeDigits(regPhone);
    if (digits.length < 10) {
      setFeedback({ type: 'error', text: 'Lütfen geçerli bir telefon numarası girin.' });
      return;
    }
    if (members.some((m) => normalizeDigits(m.phone) === digits)) {
      setFeedback({
        type: 'error',
        text: 'Bu telefon numarası zaten kayıtlı. "Üye Girişi" sekmesinden giriş yapabilirsiniz.',
      });
      return;
    }
    if (!regVillageAddress.trim() || !regAdanaAddress.trim()) {
      setFeedback({
        type: 'error',
        text: 'Lütfen hem köy ikametgahı hem de Adana / Akçatekir ikametgahı bilgilerini girin.',
      });
      return;
    }
    if (regPassword.trim().length < 6) {
      setFeedback({ type: 'error', text: 'Şifreniz en az 6 karakter olmalıdır.' });
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      setFeedback({
        type: 'error',
        text: 'Girdiğiniz şifreler birbiriyle eşleşmiyor. Lütfen kontrol edin.',
      });
      return;
    }
    if (!regKvkkAccepted) {
      setFeedback({
        type: 'error',
        text: 'Üyeliği tamamlamak için Gizlilik Politikası ve KVKK Aydınlatma Metnini onaylamanız gerekmektedir.',
      });
      return;
    }

    const formattedFirstName = formatPersonName(regFirstName);
    const formattedLastName = formatPersonName(regLastName);
    const combinedFullName = `${formattedFirstName} ${formattedLastName}`.trim();

    onRegisterMember({
      firstName: formattedFirstName,
      lastName: formattedLastName,
      fullName: combinedFullName,
      phone: regPhone.trim(),
      password: regPassword.trim(),
      villageAddress: regVillageAddress.trim(),
      adanaAddress: regAdanaAddress.trim(),
      avatar: regAvatar || undefined,
    });

    onLoginSuccess(
      {
        role: 'member',
        fullName: combinedFullName,
        firstName: formattedFirstName,
        lastName: formattedLastName,
        phone: regPhone.trim(),
        neighborhood: regVillageAddress.trim(),
        villageAddress: regVillageAddress.trim(),
        adanaAddress: regAdanaAddress.trim(),
        status: 'Onay Bekliyor',
        avatar: regAvatar || undefined,
      },
      'home'
    );
  };

  const handleAdminLogin = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!adminUser.trim() || adminPassword.trim().length < 4) {
      setFeedback({
        type: 'error',
        text: 'Yönetici kullanıcı adı ve şifresi gereklidir.',
      });
      return;
    }

    if (
      adminUser.trim().toLowerCase() !== 'yonetici@sihli.org' ||
      adminPassword.trim() !== 'sihli2026'
    ) {
      setFeedback({
        type: 'error',
        text: 'Yönetici bilgileri hatalı. Lütfen kontrol edip tekrar deneyin.',
      });
      return;
    }

    onLoginSuccess(
      {
        role: 'admin',
        fullName: 'Mehmet Yılmaz',
        firstName: 'Mehmet',
        lastName: 'Yılmaz',
        phone: '0532 555 12 34',
        neighborhood: 'Yukarı Mahalle',
        villageAddress: 'Şıhlı Köyü, Yukarı Mahalle No: 12',
        adanaAddress: 'Akçatur Cad. No: 8, Seyhan / Adana',
        status: 'Aktif',
        avatar: MEMBER_AVATAR_IMAGE,
      },
      'dashboard'
    );
  };

  const passwordsMatch =
    regPassword.length >= 6 && regPasswordConfirm.length > 0 && regPassword === regPasswordConfirm;

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] flex flex-col lg:flex-row relative">
      {/* Left Brand & Scenic Panel */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#8E1B30] via-[#751426] to-[#520D1A] text-white lg:w-[44%] lg:min-h-screen flex flex-col justify-between px-5 py-6 sm:px-8 sm:py-8">
        <div className="absolute inset-0 pointer-events-none">
          <SafeImage
            src={HERO_MOUNTAIN_IMAGE}
            alt="Şıhlı köyü ve dağları"
            className="w-full h-full object-cover opacity-25 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#520D1A] via-[#751426]/80 to-[#8E1B30]/60" />
        </div>
        <MountainSilhouetteOverlay className="absolute bottom-0 inset-x-0 h-20 lg:h-36 text-[#340710] pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white overflow-hidden shadow-md shrink-0 flex items-center justify-center">
            <SihliCrestLogo variant="full" className="w-full h-full object-cover scale-[1.24]" />
          </div>
          <div>
            <p className="font-display text-sm sm:text-base font-bold leading-snug">
              Şıhlı Yardımlaşma ve Dayanışma Derneği
            </p>
            <p className="text-xs text-[#C4A46B] font-medium">
              Köklerden gelen miras · Birlik &amp; Dayanışma
            </p>
          </div>
        </div>

        <div className="relative z-10 my-6 lg:my-0 space-y-2.5 max-w-md">
          <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight leading-tight text-balance">
            Şıhlıya dair her şey cebinizde olacak.
          </h1>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            Toroslar’ın yaylasından sıla ve gurbete uzanan gönül köprümüz. Telefon numaranızla giriş yapın veya hemen üyelik kaydınızı oluşturun.
          </p>
        </div>

        <div className="relative z-10 hidden lg:flex items-center gap-5 text-xs text-white/70">
          <span>Duyurular & Taziye</span>
          <span>·</span>
          <span>405 & Akçatekir Ulaşım</span>
          <span>·</span>
          <span>Resmi Store</span>
        </div>
      </div>

      {/* Right Standalone Login / Registration / Admin Card */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-10">
        <div className="w-full max-w-md bg-white dark:bg-[#191B20] rounded-3xl border border-[#ECECEF] dark:border-[#2A2D36] p-6 sm:p-7 shadow-sm space-y-5">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F7F7F5] dark:bg-[#111215] border border-[#ECECEF] dark:border-[#2A2D36]">
            <button
              type="button"
              onClick={() => {
                setTab('member-login');
                setForgotMode(false);
                setFeedback(null);
              }}
              className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap px-2 ${
                tab === 'member-login'
                  ? 'bg-white dark:bg-[#23262E] text-[#981F35] dark:text-[#E56B7F] shadow-xs'
                  : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span>Üye Girişi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('member-register');
                setFeedback(null);
              }}
              className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap px-2 ${
                tab === 'member-register'
                  ? 'bg-white dark:bg-[#23262E] text-[#981F35] dark:text-[#E56B7F] shadow-xs'
                  : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              <span>Üye Ol</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('admin-login');
                setFeedback(null);
              }}
              className={`min-h-[42px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap px-2 ${
                tab === 'admin-login'
                  ? 'bg-[#202124] dark:bg-[#981F35] text-white shadow-xs'
                  : 'text-[#85858B] dark:text-[#A1A5B0] hover:text-[#202124] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Yönetici</span>
            </button>
          </div>

          {/* 1. ÜYE GİRİŞİ */}
          {tab === 'member-login' && (
            <form onSubmit={handleMemberLogin} className="space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[#202124] dark:text-[#F3F4F6]">
                  {forgotMode ? 'Şifre Sıfırlama' : 'Üye Girişi'}
                </h2>
                {forgotMode && (
                  <p className="text-xs text-[#85858B] dark:text-[#A1A5B0]">
                    Kayıtlı telefon numaranıza doğrulama kodu gönderilecektir.
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Telefon Numarası
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#85858B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      placeholder="05XX XXX XX XX"
                      className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-10 pr-3.5 text-sm font-mono tabular-nums text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                  </div>
                </div>

                {!forgotMode && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                        Şifre
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotMode(true);
                          setFeedback(null);
                        }}
                        className="text-xs font-medium text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer"
                      >
                        Şifremi Unuttum
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#85858B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showLoginPass ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••"
                        className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-10 pr-10 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPass((prev) => !prev)}
                        aria-label={showLoginPass ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#85858B] hover:text-[#202124] dark:hover:text-[#F3F4F6] cursor-pointer"
                      >
                        {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {feedback && (
                <p
                  className={`text-xs font-medium ${
                    feedback.type === 'error'
                      ? 'text-[#C9364B] dark:text-[#FB7185]'
                      : 'text-[#25865B] dark:text-[#4ADE80]'
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>{forgotMode ? 'Doğrulama Kodu Gönder' : 'Üye Girişi'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {forgotMode ? (
                <button
                  type="button"
                  onClick={() => setForgotMode(false)}
                  className="w-full text-center text-xs font-semibold text-[#85858B] hover:text-[#202124] dark:hover:text-[#F3F4F6] cursor-pointer"
                >
                  Giriş ekranına dön
                </button>
              ) : (
                <p className="text-center text-xs text-[#85858B] dark:text-[#A1A5B0]">
                  Üyeliğiniz yok mu?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setTab('member-register');
                      setFeedback(null);
                    }}
                    className="font-semibold text-[#981F35] dark:text-[#E56B7F] hover:underline cursor-pointer"
                  >
                    Yeni Üyelik Oluştur
                  </button>
                </p>
              )}
            </form>
          )}

          {/* 2. YENİ ÜYELİK OLUŞTUR */}
          {tab === 'member-register' && (
            <form onSubmit={handleMemberRegister} className="space-y-3.5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Yeni Üyelik Başvurusu
                </h2>
                <p className="text-xs text-[#85858B] dark:text-[#A1A5B0] mt-0.5">
                  Profil fotoğrafı isteğe bağlıdır. Bilgilerinizi girerek kaydınızı tamamlayın.
                </p>
              </div>

              <div className="space-y-3">
                {/* Optional Profile Photo */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] shrink-0 flex items-center justify-center">
                    {regAvatar ? (
                      <SafeImage src={regAvatar} alt="Profil fotoğrafı" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5 text-[#85858B]" />
                    )}
                  </div>
                  <label className="flex-1 min-h-[40px] px-3 rounded-xl border border-dashed border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] hover:border-[#981F35]/40 text-xs font-medium text-[#202124] dark:text-[#F3F4F6] flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <ImagePlus className="w-4 h-4 text-[#981F35] dark:text-[#E56B7F]" />
                    <span>
                      {regAvatar ? 'Fotoğrafı Değiştir (İsteğe Bağlı)' : 'Profil Fotoğrafı Ekle (İsteğe Bağlı)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleRegAvatarChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Adı & Soyadı */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Adı
                    </label>
                    <input
                      type="text"
                      required
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      placeholder="Örn: Mustafa"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Soyadı
                    </label>
                    <input
                      type="text"
                      required
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      placeholder="Örn: Demir"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] px-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                  </div>
                </div>

                {/* Telefon Numarası */}
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Telefon Numarası
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#85858B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="05XX XXX XX XX"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-10 pr-3.5 text-sm font-mono tabular-nums text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                  </div>
                </div>

                {/* Köy İkametgahı */}
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Köy İkametgahı
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#85858B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={regVillageAddress}
                      onChange={(e) => setRegVillageAddress(e.target.value)}
                      placeholder="Örn: Şıhlı Köyü / Akçatekir Mevkii"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-10 pr-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                  </div>
                </div>

                {/* Adana İkametgahı */}
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Adana İkametgahı
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#85858B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={regAdanaAddress}
                      onChange={(e) => setRegAdanaAddress(e.target.value)}
                      placeholder="Örn: Akçatur Mah. 12045 Sk. Seyhan / Adana"
                      className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-10 pr-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                  </div>
                </div>

                {/* Şifre & Şifre Onayı */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6]">
                        Şifre
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowRegPass((p) => !p)}
                        className="text-[11px] font-medium text-[#85858B] hover:text-[#202124] dark:hover:text-[#F3F4F6] cursor-pointer"
                      >
                        {showRegPass ? 'Gizle' : 'Göster'}
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#85858B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="En az 6 karakter"
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-9 pr-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                      Şifre Onayı (Tekrar)
                    </label>
                    <div className="relative">
                      <LockKeyhole className="w-4 h-4 text-[#85858B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showRegPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regPasswordConfirm}
                        onChange={(e) => setRegPasswordConfirm(e.target.value)}
                        placeholder="Şifreyi tekrar girin"
                        className="w-full min-h-[42px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-9 pr-3 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                      />
                    </div>
                  </div>
                </div>

                {regPasswordConfirm.length > 0 && (
                  <p
                    className={`text-[11px] font-medium flex items-center gap-1 ${
                      passwordsMatch
                        ? 'text-[#25865B] dark:text-[#4ADE80]'
                        : 'text-[#C9364B] dark:text-[#FB7185]'
                    }`}
                  >
                    {passwordsMatch && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>
                      {passwordsMatch
                        ? 'Şifreler birbiriyle eşleşiyor.'
                        : 'Şifreler henüz eşleşmiyor.'}
                    </span>
                  </p>
                )}
              </div>

              <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={regKvkkAccepted}
                  onChange={(e) => setRegKvkkAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#981F35] shrink-0"
                />
                <span className="text-[11px] text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed">
                  <button
                    type="button"
                    onClick={() => setKvkkOpen(true)}
                    className="font-semibold text-[#981F35] dark:text-[#E56B7F] underline cursor-pointer"
                  >
                    Gizlilik Politikası ve KVKK Aydınlatma Metni
                  </button>
                  &apos;ni okudum, kişisel verilerimin dernek üyeliği kapsamında işlenmesini kabul ediyorum.
                </span>
              </label>

              {feedback && (
                <p className="text-xs font-medium text-[#C9364B] dark:text-[#FB7185]">
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Üyeliği Tamamla ve Başla</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* 3. AYRI YÖNETİCİ (ADMIN) GİRİŞİ */}
          {tab === 'admin-login' && (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#202124] dark:text-[#F3F4F6]">
                  Yönetici Girişi
                </h2>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Yönetici E-posta / Kullanıcı Adı
                  </label>
                  <div className="relative">
                    <ShieldCheck className="w-4 h-4 text-[#85858B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={adminUser}
                      onChange={(e) => setAdminUser(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-10 pr-3.5 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#202124] dark:focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202124] dark:text-[#F3F4F6] mb-1">
                    Yönetici Şifresi
                  </label>
                  <div className="relative">
                    <LockKeyhole className="w-4 h-4 text-[#85858B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showAdminPass ? 'text' : 'password'}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[#ECECEF] dark:border-[#2A2D36] bg-[#F7F7F5] dark:bg-[#111215] pl-10 pr-10 text-sm text-[#202124] dark:text-[#F3F4F6] focus:outline-none focus:border-[#202124] dark:focus:border-[#981F35] focus:bg-white dark:focus:bg-[#191B20]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPass((p) => !p)}
                      aria-label={showAdminPass ? 'Şifreyi gizle' : 'Şifreyi göster'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#85858B] hover:text-[#202124] dark:hover:text-[#F3F4F6] cursor-pointer"
                    >
                      {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {feedback && (
                <p className="text-xs font-medium text-[#C9364B] dark:text-[#FB7185]">
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#202124] dark:bg-[#981F35] hover:bg-black dark:hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Yönetici Paneline Giriş Yap</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-[#ECECEF] dark:border-[#2A2D36] text-center">
            <button
              type="button"
              onClick={() => setKvkkOpen(true)}
              className="text-[11px] font-medium text-[#85858B] dark:text-[#A1A5B0] hover:text-[#981F35] dark:hover:text-[#E56B7F] underline cursor-pointer"
            >
              Gizlilik Politikası & KVKK Aydınlatma Metni
            </button>
          </div>
        </div>
      </div>

      <PrivacyKvkkModal open={kvkkOpen} onClose={() => setKvkkOpen(false)} />
    </div>
  );
}
