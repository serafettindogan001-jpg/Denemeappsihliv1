import { Capacitor } from '@capacitor/core';
import {
  browserPopupRedirectResolver,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  auth,
  computeAuthKey,
  computePasswordHash,
  computePhoneKey,
  googleProvider,
  sanitizeFirestoreId,
} from '../firebase';
import { MEMBER_AVATAR_IMAGE, resolveLocalAssetUrl } from '../data/sihliData';
import type {
  AboutConfig,
  AdBannerItem,
  AidRequestRecord,
  AnnouncementItem,
  AppNotification,
  BankTransferConfig,
  BoardMember,
  BusScheduleRow,
  CommunityPost,
  ContactMessageRecord,
  CultureStory,
  DailyNotificationConfig,
  DolmusStopRecord,
  EventApplication,
  GalleryPhoto,
  ImportantPhone,
  JobApplicationRecord,
  LugatEntry,
  MemberRecord,
  OrderRecord,
  PromoSlide,
  ReportRecord,
  ScheduledNotificationRecord,
  SocialMediaConfig,
  StoreProduct,
  UserSession,
  VolunteerApplication,
  YouTubeConfig,
} from '../types/sihli';
import {
  apiRequest,
  getActiveAuthToken,
  setApiSessionToken,
  WEB_APP_ORIGIN,
} from './sihliApi';

export const ADMIN_BOOTSTRAP_EMAIL = 'serafettindogan001@gmail.com';
export const ADMIN_BOOTSTRAP_EMAILS = [
  'serafettindogan001@gmail.com',
  'serafettindoantoplanti@gmail.com',
];
export const LEGACY_ADMIN_EMAIL = 'yonetici@sihli.org';
export const WEB_ADMIN_DEV_URL = WEB_APP_ORIGIN;

export interface GoogleAuthAttemptResult {
  ok: boolean;
  user?: User;
  error?: string;
  needsStandaloneTab?: boolean;
  standaloneUrl?: string;
}

function matchesAuthorizedDomain(expectedDomain: string, currentHostname: string): boolean {
  const expected = expectedDomain.trim().toLowerCase();
  const host = currentHostname.trim().toLowerCase();
  if (!expected || !host) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(expected)) {
    return host === expected;
  }
  const escaped = expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^(.+\\.${escaped}|${escaped})$`, 'i').test(host);
}

async function checkGoogleAuthEnvironment(): Promise<{
  supported: boolean;
  isIframe: boolean;
  reason?: string;
  standaloneUrl?: string;
}> {
  const isIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  if (Capacitor.isNativePlatform()) {
    return {
      supported: false,
      isIframe: false,
      standaloneUrl: WEB_ADMIN_DEV_URL,
      reason:
        "Android APK içindeki yerel WebView'da Google giriş penceresi açılamıyor. Yönetici doğrulaması için aşağıdaki düğmeyle web adresini Chrome'da açıp Google hesabınızla giriş yapın.",
    };
  }

  if (typeof window === 'undefined') {
    return { supported: true, isIframe: false };
  }

  const hostname = window.location.hostname.toLowerCase();
  const currentHref = window.location.href;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const resp = await fetch(
      `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);

    if (resp.ok) {
      const data = (await resp.json()) as { authorizedDomains?: string[] };
      const domains = Array.isArray(data.authorizedDomains) ? data.authorizedDomains : [];
      if (domains.length > 0 && !domains.some((d) => matchesAuthorizedDomain(d, hostname))) {
        return {
          supported: false,
          isIframe,
          standaloneUrl: WEB_ADMIN_DEV_URL,
          reason: `Bu adres (${hostname}) Firebase Auth yetkili alan adları arasında olmadığı için Google doğrulama penceresi açılamıyor. Yetkili web bağlantısını Chrome'da açarak Google ile giriş yapabilirsiniz.`,
        };
      }
      return { supported: true, isIframe };
    }
  } catch {
    // Offline or blocked preflight falls back to local hostname safety check
  }

  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0') {
    return {
      supported: false,
      isIframe,
      standaloneUrl: WEB_ADMIN_DEV_URL,
      reason: `Yerel adres (${hostname}) Firebase yetkili alan adları listesinde bulunmadığından Google giriş penceresi açılamıyor. Yetkili web bağlantısını Chrome'da açarak giriş yapın.`,
    };
  }

  return {
    supported: true,
    isIframe,
    standaloneUrl: isIframe ? currentHref : undefined,
  };
}

function formatGooglePopupError(err: unknown, isIframe: boolean): GoogleAuthAttemptResult {
  const code =
    typeof (err as { code?: unknown })?.code === 'string'
      ? (err as { code: string }).code
      : '';
  const message = err instanceof Error ? err.message : String(err);
  const currentHref = typeof window !== 'undefined' ? window.location.href : WEB_ADMIN_DEV_URL;
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    message.includes('popup-closed')
  ) {
    return {
      ok: false,
      error: 'Google giriş penceresi kapatıldı.',
    };
  }

  if (code === 'auth/unauthorized-domain' || message.includes('unauthorized-domain')) {
    return {
      ok: false,
      error: `Bu alan adı (${hostname || 'bilinmiyor'}) Firebase Auth için yetkili değil. Yetkili web bağlantısını Chrome'da açıp giriş yapın.`,
      needsStandaloneTab: true,
      standaloneUrl: WEB_ADMIN_DEV_URL,
    };
  }

  if (
    code === 'auth/popup-blocked' ||
    code === 'auth/web-storage-unsupported' ||
    code === 'auth/operation-not-supported-in-this-environment'
  ) {
    return {
      ok: false,
      error:
        'Tarayıcı açılır pencereyi veya çerçeve içi depolamayı engelledi. Uygulamayı tam tarayıcı sekmesinde açıp tekrar deneyin.',
      needsStandaloneTab: true,
      standaloneUrl: currentHref,
    };
  }

  if (code === 'auth/network-request-failed') {
    return {
      ok: false,
      error: 'İnternet bağlantısı sağlanamadı. Bağlantınızı kontrol edip tekrar deneyin.',
    };
  }

  return {
    ok: false,
    error: isIframe
      ? `Önizleme çerçevesi içinde Google girişi tamamlanamadı (${code || 'hata'}). Uygulamayı doğrudan Chrome sekmesinde açıp giriş yapmayı deneyin.`
      : `Google ile giriş tamamlanamadı (${code || 'hata'}).`,
    needsStandaloneTab: isIframe,
    standaloneUrl: isIframe ? currentHref : undefined,
  };
}

export function isBootstrapAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  return ADMIN_BOOTSTRAP_EMAILS.includes(lower) || lower === LEGACY_ADMIN_EMAIL;
}

export async function checkIsFirebaseAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;
  const lowerEmail = user.email?.trim().toLowerCase() || '';
  return ADMIN_BOOTSTRAP_EMAILS.includes(lowerEmail) && Boolean(user.emailVerified);
}

export async function signInAdminWithGoogle(): Promise<GoogleAuthAttemptResult> {
  const envCheck = await checkGoogleAuthEnvironment();
  if (!envCheck.supported) {
    return {
      ok: false,
      error: envCheck.reason || 'Google ile giriş bu ortamda desteklenmiyor.',
      needsStandaloneTab: true,
      standaloneUrl: envCheck.standaloneUrl,
    };
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    const isAdmin = await checkIsFirebaseAdmin(cred.user);
    if (!isAdmin) {
      await signOut(auth).catch(() => undefined);
      return {
        ok: false,
        error: `Bu Google hesabı (${cred.user.email || 'bilinmiyor'}) yönetici yetkisine sahip değil. Lütfen ${ADMIN_BOOTSTRAP_EMAIL} hesabıyla giriş yapın.`,
      };
    }
    await apiRequest('/api/auth/google-session', { method: 'POST' });
    return { ok: true, user: cred.user };
  } catch (err) {
    return formatGooglePopupError(err, envCheck.isIframe);
  }
}

export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; user?: User; session?: UserSession; error?: string }> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
    const isAdmin = await checkIsFirebaseAdmin(cred.user);
    if (isAdmin) {
      await apiRequest('/api/auth/google-session', { method: 'POST' });
      return { ok: true, user: cred.user };
    }
  } catch {
    // Fallback to backend admin credential login (e.g. yonetici@sihli.org)
  }

  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    session?: UserSession;
    error?: string;
  }>('/api/auth/admin-login', {
    method: 'POST',
    body: { email: email.trim(), password: password.trim() },
  });

  if (res.ok && res.data?.ok && res.data.token && res.data.session) {
    setApiSessionToken(res.data.token);
    return { ok: true, session: res.data.session };
  }

  return {
    ok: false,
    error: res.error || 'Yönetici bilgileri hatalı. Lütfen kontrol edip tekrar deneyin.',
  };
}

export async function signInMemberWithGoogle(): Promise<GoogleAuthAttemptResult> {
  const envCheck = await checkGoogleAuthEnvironment();
  if (!envCheck.supported) {
    return {
      ok: false,
      error: envCheck.reason || 'Google ile giriş bu ortamda desteklenmiyor.',
      needsStandaloneTab: true,
      standaloneUrl: envCheck.standaloneUrl,
    };
  }

  try {
    const cred = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    return { ok: true, user: cred.user };
  } catch (err) {
    return formatGooglePopupError(err, envCheck.isIframe);
  }
}

export function clearBackendSessionToken(): void {
  setApiSessionToken(null);
}

function safeAvatarForBackend(avatar?: string): string | undefined {
  if (!avatar || !avatar.trim()) return undefined;
  const trimmed = avatar.trim();
  if (trimmed.length > 240000) return undefined;
  return trimmed;
}

export async function registerMemberInFirestore(payload: {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  password: string;
  villageAddress: string;
  adanaAddress: string;
  joinedDate: string;
  avatar?: string;
}): Promise<{
  ok: boolean;
  error?: string;
  member?: MemberRecord;
  session?: UserSession;
}> {
  const memberId = sanitizeFirestoreId(payload.id);
  const safeAvatar = safeAvatarForBackend(payload.avatar);

  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    member?: MemberRecord;
    session?: UserSession;
    error?: string;
  }>('/api/auth/member-register', {
    method: 'POST',
    body: {
      ...payload,
      id: memberId,
      avatar: safeAvatar,
    },
  });

  if (res.ok && res.data?.ok && res.data.member && res.data.session) {
    if (res.data.token) {
      setApiSessionToken(res.data.token);
    }
    return {
      ok: true,
      member: res.data.member,
      session: {
        ...res.data.session,
        avatar: resolveLocalAssetUrl(res.data.session.avatar, MEMBER_AVATAR_IMAGE),
      },
    };
  }

  return {
    ok: false,
    error: res.error || 'Üyelik kaydı oluşturulamadı. Lütfen tekrar deneyin.',
  };
}

export async function loginMemberFromFirestore(
  phone: string,
  password: string
): Promise<{
  ok: boolean;
  foundPhoneButWrongPassword?: boolean;
  session?: UserSession;
  readAnnouncementIds?: string[];
  error?: string;
}> {
  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    foundPhoneButWrongPassword?: boolean;
    session?: UserSession;
    readAnnouncementIds?: string[];
    error?: string;
  }>('/api/auth/member-login', {
    method: 'POST',
    body: { phone, password },
  });

  if (res.ok && res.data?.ok && res.data.session) {
    if (res.data.token) {
      setApiSessionToken(res.data.token);
    }
    return {
      ok: true,
      session: {
        ...res.data.session,
        avatar: resolveLocalAssetUrl(res.data.session.avatar, MEMBER_AVATAR_IMAGE),
      },
      readAnnouncementIds: res.data.readAnnouncementIds || [],
    };
  }

  return {
    ok: false,
    foundPhoneButWrongPassword: Boolean(res.data?.foundPhoneButWrongPassword),
    error: res.error || 'Giriş yapılamadı. Lütfen bilgilerinizi kontrol edin.',
  };
}

export async function syncMemberReadAnnouncements(
  _authKey: string,
  readIds: string[]
): Promise<void> {
  await apiRequest('/api/member/read-announcements', {
    method: 'PUT',
    body: { readIds: readIds.slice(0, 500) },
    requireToken: true,
  });
}

export async function fetchMemberStatus(
  memberId: string
): Promise<'Aktif' | 'Onaylandı' | 'Onay Bekliyor' | null> {
  if (!memberId) return null;
  const safeId = sanitizeFirestoreId(memberId);
  const res = await apiRequest<{ status?: string }>(`/api/member/status/${encodeURIComponent(safeId)}`);
  const st = res.data?.status;
  if (st === 'Aktif' || st === 'Onaylandı' || st === 'Onay Bekliyor') {
    return st;
  }
  return null;
}

export async function syncMemberProfileSelf(
  _authKey: string,
  updates: Partial<{
    fullName: string;
    firstName: string;
    lastName: string;
    phone: string;
    neighborhood: string;
    villageAddress: string;
    adanaAddress: string;
    avatar: string;
  }>
): Promise<void> {
  await apiRequest('/api/member/profile', {
    method: 'PUT',
    body: {
      ...updates,
      avatar: updates.avatar ? safeAvatarForBackend(updates.avatar) : undefined,
    },
    requireToken: true,
  });
}

export async function updateMemberPasswordRemote(
  currentPass: string,
  newPass: string
): Promise<{ ok: boolean; message: string; authKey?: string }> {
  const res = await apiRequest<{
    ok: boolean;
    token?: string;
    authKey?: string;
    message?: string;
  }>('/api/member/password', {
    method: 'PUT',
    body: { currentPass, newPass },
    requireToken: true,
  });

  if (res.ok && res.data?.ok) {
    if (res.data.token) {
      setApiSessionToken(res.data.token);
    }
    return {
      ok: true,
      message: res.data.message || 'Şifreniz başarıyla güncellendi.',
      authKey: res.data.authKey,
    };
  }
  return {
    ok: false,
    message: res.error || res.data?.message || 'Şifre güncellenemedi.',
  };
}

export async function deleteMemberAccountRemote(): Promise<void> {
  await apiRequest('/api/member/account', {
    method: 'DELETE',
    requireToken: true,
  });
  setApiSessionToken(null);
}

export async function savePublicCatalogDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);
  if (colName === 'products') {
    await apiRequest(`/api/admin/products/${encodeURIComponent(safeId)}`, {
      method: 'PUT',
      body: { ...data, id: safeId, isPublic: true },
      requireToken: true,
    });
    return;
  }
  await apiRequest(
    `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`,
    {
      method: 'PUT',
      body: { ...data, id: safeId, isPublic: true },
      requireToken: true,
    }
  );
}

export async function saveCollectionDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);

  if (colName === 'announcements') {
    if (data.approvalStatus === 'pending' && !data.published) {
      const subRes = await apiRequest('/api/submissions/announcement', {
        method: 'POST',
        body: { ...data, id: safeId },
        requireToken: true,
      });
      if (subRes.ok) return;
    }
    await apiRequest(`/api/admin/announcements/${encodeURIComponent(safeId)}`, {
      method: 'PUT',
      body: { ...data, id: safeId },
      requireToken: true,
    });
    return;
  }

  if (colName === 'posts') {
    if (data.approvalStatus === 'pending') {
      const subRes = await apiRequest('/api/posts', {
        method: 'POST',
        body: { ...data, id: safeId },
        requireToken: true,
      });
      if (subRes.ok) return;
    }
    await apiRequest(`/api/admin/posts/${encodeURIComponent(safeId)}`, {
      method: 'PUT',
      body: { ...data, id: safeId },
      requireToken: true,
    });
    return;
  }

  if (colName === 'lugatEntries') {
    if (data.approvalStatus === 'pending') {
      const subRes = await apiRequest('/api/submissions/lugat', {
        method: 'POST',
        body: { ...data, id: safeId },
        requireToken: true,
      });
      if (subRes.ok) return;
    }
    await apiRequest(`/api/admin/lugat/${encodeURIComponent(safeId)}`, {
      method: 'PUT',
      body: { ...data, id: safeId },
      requireToken: true,
    });
    return;
  }

  if (colName === 'galleryPhotos') {
    if (data.approvalStatus === 'pending') {
      const subRes = await apiRequest('/api/submissions/gallery', {
        method: 'POST',
        body: { ...data, id: safeId },
        requireToken: true,
      });
      if (subRes.ok) return;
    }
    await apiRequest(
      `/api/admin/collection/galleryPhotos/${encodeURIComponent(safeId)}`,
      {
        method: 'PUT',
        body: { ...data, id: safeId },
        requireToken: true,
      }
    );
    return;
  }

  if (colName === 'notifications') {
    await apiRequest('/api/admin/notifications', {
      method: 'POST',
      body: { ...data, id: safeId },
      requireToken: true,
    });
    return;
  }

  if (
    colName === 'eventApplications' ||
    colName === 'jobApplications' ||
    colName === 'contactMessages' ||
    colName === 'aidRequests' ||
    colName === 'volunteers' ||
    colName === 'reports'
  ) {
    const adminRes = await apiRequest(
      `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`,
      {
        method: 'PUT',
        body: { ...data, id: safeId },
        requireToken: true,
      }
    );
    if (!adminRes.ok) {
      await apiRequest(`/api/submissions/${encodeURIComponent(colName)}`, {
        method: 'POST',
        body: { ...data, id: safeId },
        requireToken: true,
      });
    }
    return;
  }

  await apiRequest(
    `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`,
    {
      method: 'PUT',
      body: { ...data, id: safeId },
      requireToken: true,
    }
  );
}

export async function deleteCollectionDoc(colName: string, docId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);
  if (colName === 'announcements') {
    await apiRequest(`/api/admin/announcements/${encodeURIComponent(safeId)}`, {
      method: 'DELETE',
      requireToken: true,
    });
    return;
  }
  if (colName === 'posts') {
    await apiRequest(`/api/admin/posts/${encodeURIComponent(safeId)}`, {
      method: 'DELETE',
      requireToken: true,
    });
    return;
  }
  if (colName === 'products') {
    await apiRequest(`/api/admin/products/${encodeURIComponent(safeId)}`, {
      method: 'DELETE',
      requireToken: true,
    });
    return;
  }
  if (colName === 'lugatEntries') {
    await apiRequest(`/api/admin/lugat/${encodeURIComponent(safeId)}`, {
      method: 'DELETE',
      requireToken: true,
    });
    return;
  }
  await apiRequest(
    `/api/admin/collection/${encodeURIComponent(colName)}/${encodeURIComponent(safeId)}`,
    {
      method: 'DELETE',
      requireToken: true,
    }
  );
}

export async function updatePostLikesInFirestore(postId: string, likes: number): Promise<void> {
  const safeId = sanitizeFirestoreId(postId);
  await apiRequest(`/api/posts/${encodeURIComponent(safeId)}/likes`, {
    method: 'PUT',
    body: { likes },
    requireToken: true,
  });
}

export async function updatePostCommentsInFirestore(
  postId: string,
  comments: CommunityPost['comments']
): Promise<void> {
  const safeId = sanitizeFirestoreId(postId);
  await apiRequest(`/api/posts/${encodeURIComponent(safeId)}/comments`, {
    method: 'PUT',
    body: { comments },
    requireToken: true,
  });
}

export async function updateAnnouncementRepliesInFirestore(
  annId: string,
  replies: AnnouncementItem['replies']
): Promise<void> {
  const safeId = sanitizeFirestoreId(annId);
  await apiRequest(`/api/announcements/${encodeURIComponent(safeId)}/replies`, {
    method: 'PUT',
    body: { replies: replies || [] },
    requireToken: true,
  });
}

export async function saveAppSettingDoc(
  settingId: string,
  data: Record<string, unknown>
): Promise<void> {
  const safeId = sanitizeFirestoreId(settingId);
  await apiRequest(`/api/admin/settings/${encodeURIComponent(safeId)}`, {
    method: 'PUT',
    body: data,
    requireToken: true,
  });
}

export async function updateMemberStatusByAdmin(
  member: MemberRecord,
  newStatus: MemberRecord['status']
): Promise<void> {
  const safeId = sanitizeFirestoreId(member.id);
  await apiRequest(`/api/admin/members/${encodeURIComponent(safeId)}/status`, {
    method: 'PUT',
    body: { status: newStatus },
    requireToken: true,
  });
}

export async function saveOrderWithMirror(
  order: OrderRecord,
  _ownerAuthKey?: string
): Promise<void> {
  await apiRequest('/api/orders', {
    method: 'POST',
    body: order,
    requireToken: true,
  });
}

export async function updateOrderWithMirror(
  order: OrderRecord & { ownerAuthKey?: string }
): Promise<void> {
  const safeId = sanitizeFirestoreId(order.id);
  await apiRequest(`/api/admin/orders/${encodeURIComponent(safeId)}`, {
    method: 'PUT',
    body: {
      paymentVerified: order.paymentVerified,
      status: order.status,
    },
    requireToken: true,
  });
}

export async function seedInitialFirestoreData(): Promise<void> {
  await apiRequest('/api/public/bootstrap');
}

export interface FirestoreSyncCallbacks {
  onAnnouncements: (items: AnnouncementItem[]) => void;
  onPosts: (items: CommunityPost[]) => void;
  onProducts: (items: StoreProduct[]) => void;
  onPromoSlides: (items: PromoSlide[]) => void;
  onAdBanners: (items: AdBannerItem[]) => void;
  onBusSchedules: (items: BusScheduleRow[]) => void;
  onDolmusStops: (items: DolmusStopRecord[]) => void;
  onBoardMembers: (items: BoardMember[]) => void;
  onImportantPhones: (items: ImportantPhone[]) => void;
  onCultureStories: (items: CultureStory[]) => void;
  onGalleryPhotos: (items: GalleryPhoto[]) => void;
  onLugatEntries: (items: LugatEntry[]) => void;
  onNotifications: (items: AppNotification[]) => void;
  onAboutConfig: (cfg: AboutConfig) => void;
  onYoutubeConfig: (cfg: YouTubeConfig) => void;
  onSocialMedia: (cfg: SocialMediaConfig) => void;
  onBankTransferInfo: (cfg: BankTransferConfig) => void;
  onVolunteerAreas: (areas: string[]) => void;
  onMembers?: (items: MemberRecord[]) => void;
  onOrders?: (items: OrderRecord[]) => void;
  onEventApplications?: (items: EventApplication[]) => void;
  onJobApplications?: (items: JobApplicationRecord[]) => void;
  onContactMessages?: (items: ContactMessageRecord[]) => void;
  onAidRequests?: (items: AidRequestRecord[]) => void;
  onVolunteers?: (items: VolunteerApplication[]) => void;
  onReports?: (items: ReportRecord[]) => void;
  onScheduledNotifications?: (items: ScheduledNotificationRecord[]) => void;
  onMemberSelf?: (member: MemberRecord) => void;
  onDailyNotificationConfig?: (cfg: DailyNotificationConfig) => void;
}

interface BootstrapPayload {
  announcements?: AnnouncementItem[];
  posts?: CommunityPost[];
  products?: StoreProduct[];
  lugatEntries?: LugatEntry[];
  notifications?: AppNotification[];
  promoSlides?: PromoSlide[];
  adBanners?: AdBannerItem[];
  busSchedules?: BusScheduleRow[];
  dolmusStops?: DolmusStopRecord[];
  boardMembers?: BoardMember[];
  importantPhones?: ImportantPhone[];
  cultureStories?: CultureStory[];
  galleryPhotos?: GalleryPhoto[];
  members?: MemberRecord[];
  orders?: OrderRecord[];
  eventApplications?: EventApplication[];
  jobApplications?: JobApplicationRecord[];
  contactMessages?: ContactMessageRecord[];
  aidRequests?: AidRequestRecord[];
  volunteers?: VolunteerApplication[];
  reports?: ReportRecord[];
  scheduledNotifications?: ScheduledNotificationRecord[];
  settings?: {
    aboutConfig?: AboutConfig;
    youtubeConfig?: YouTubeConfig;
    socialMedia?: SocialMediaConfig;
    bankTransferInfo?: BankTransferConfig;
    volunteerAreas?: { areas?: string[] };
    dailyNotificationConfig?: DailyNotificationConfig;
  };
}

interface MemberBootstrapPayload {
  member?: MemberRecord | null;
  orders?: OrderRecord[];
  notifications?: AppNotification[];
  ownCollections?: {
    eventApplications?: EventApplication[];
    jobApplications?: JobApplicationRecord[];
    contactMessages?: ContactMessageRecord[];
    aidRequests?: AidRequestRecord[];
    volunteers?: VolunteerApplication[];
  };
}

export function subscribePublicCollections(
  isAdmin: boolean,
  callbacks: FirestoreSyncCallbacks
): () => void {
  let cancelled = false;

  const applyPayload = (data: BootstrapPayload) => {
    if (cancelled) return;
    if (Array.isArray(data.announcements) && data.announcements.length > 0) {
      callbacks.onAnnouncements(
        data.announcements.map((a) => ({
          ...a,
          image: a.image ? resolveLocalAssetUrl(a.image) : undefined,
        }))
      );
    }
    if (Array.isArray(data.posts) && data.posts.length > 0) {
      callbacks.onPosts(
        data.posts.map((p) => ({
          ...p,
          authorAvatar: resolveLocalAssetUrl(p.authorAvatar, MEMBER_AVATAR_IMAGE),
          image: p.image ? resolveLocalAssetUrl(p.image) : undefined,
        }))
      );
    }
    if (Array.isArray(data.products) && data.products.length > 0) {
      callbacks.onProducts(
        data.products.map((prod) => ({
          ...prod,
          image: prod.image ? resolveLocalAssetUrl(prod.image) : undefined,
        }))
      );
    }
    if (Array.isArray(data.promoSlides) && data.promoSlides.length > 0) {
      callbacks.onPromoSlides(data.promoSlides);
    }
    if (Array.isArray(data.adBanners) && data.adBanners.length > 0) {
      callbacks.onAdBanners(data.adBanners);
    }
    if (Array.isArray(data.busSchedules) && data.busSchedules.length > 0) {
      callbacks.onBusSchedules(data.busSchedules);
    }
    if (Array.isArray(data.dolmusStops) && data.dolmusStops.length > 0) {
      callbacks.onDolmusStops(data.dolmusStops);
    }
    if (Array.isArray(data.boardMembers) && data.boardMembers.length > 0) {
      callbacks.onBoardMembers(data.boardMembers);
    }
    if (Array.isArray(data.importantPhones) && data.importantPhones.length > 0) {
      callbacks.onImportantPhones(data.importantPhones);
    }
    if (Array.isArray(data.cultureStories) && data.cultureStories.length > 0) {
      callbacks.onCultureStories(data.cultureStories);
    }
    if (Array.isArray(data.galleryPhotos) && data.galleryPhotos.length > 0) {
      callbacks.onGalleryPhotos(
        data.galleryPhotos.map((g) => ({
          ...g,
          image: resolveLocalAssetUrl(g.image) || g.image,
        }))
      );
    }
    if (Array.isArray(data.lugatEntries) && data.lugatEntries.length > 0) {
      callbacks.onLugatEntries(data.lugatEntries);
    }
    if (Array.isArray(data.notifications) && data.notifications.length > 0) {
      callbacks.onNotifications(data.notifications);
    }

    if (data.settings?.aboutConfig) callbacks.onAboutConfig(data.settings.aboutConfig);
    if (data.settings?.youtubeConfig) callbacks.onYoutubeConfig(data.settings.youtubeConfig);
    if (data.settings?.socialMedia) callbacks.onSocialMedia(data.settings.socialMedia);
    if (data.settings?.bankTransferInfo) {
      callbacks.onBankTransferInfo(data.settings.bankTransferInfo);
    }
    if (Array.isArray(data.settings?.volunteerAreas?.areas)) {
      callbacks.onVolunteerAreas(data.settings.volunteerAreas.areas.map(String));
    }
    if (data.settings?.dailyNotificationConfig && callbacks.onDailyNotificationConfig) {
      callbacks.onDailyNotificationConfig(data.settings.dailyNotificationConfig);
    }

    if (isAdmin) {
      if (Array.isArray(data.members) && callbacks.onMembers) {
        callbacks.onMembers(
          data.members.map((m) => ({
            ...m,
            avatar: m.avatar ? resolveLocalAssetUrl(m.avatar, MEMBER_AVATAR_IMAGE) : undefined,
          }))
        );
      }
      if (Array.isArray(data.orders) && callbacks.onOrders) {
        callbacks.onOrders(data.orders);
      }
      if (Array.isArray(data.eventApplications) && callbacks.onEventApplications) {
        callbacks.onEventApplications(data.eventApplications);
      }
      if (Array.isArray(data.jobApplications) && callbacks.onJobApplications) {
        callbacks.onJobApplications(data.jobApplications);
      }
      if (Array.isArray(data.contactMessages) && callbacks.onContactMessages) {
        callbacks.onContactMessages(data.contactMessages);
      }
      if (Array.isArray(data.aidRequests) && callbacks.onAidRequests) {
        callbacks.onAidRequests(data.aidRequests);
      }
      if (Array.isArray(data.volunteers) && callbacks.onVolunteers) {
        callbacks.onVolunteers(data.volunteers);
      }
      if (Array.isArray(data.reports) && callbacks.onReports) {
        callbacks.onReports(data.reports);
      }
      if (Array.isArray(data.scheduledNotifications) && callbacks.onScheduledNotifications) {
        callbacks.onScheduledNotifications(data.scheduledNotifications);
      }
    }
  };

  const syncOnce = async () => {
    if (cancelled) return;
    if (isAdmin) {
      const adminRes = await apiRequest<BootstrapPayload>('/api/admin/bootstrap', {
        requireToken: true,
      });
      if (adminRes.ok && adminRes.data) {
        applyPayload(adminRes.data);
        return;
      }
    }

    const pubRes = await apiRequest<BootstrapPayload>('/api/public/bootstrap');
    if (pubRes.ok && pubRes.data) {
      applyPayload(pubRes.data);
    }

    if (!isAdmin) {
      const token = await getActiveAuthToken();
      if (token) {
        const memRes = await apiRequest<MemberBootstrapPayload>('/api/member/bootstrap', {
          requireToken: true,
        });
        if (memRes.ok && memRes.data) {
          if (memRes.data.member && callbacks.onMemberSelf) {
            callbacks.onMemberSelf({
              ...memRes.data.member,
              avatar: memRes.data.member.avatar
                ? resolveLocalAssetUrl(memRes.data.member.avatar, MEMBER_AVATAR_IMAGE)
                : undefined,
            });
          }
          if (Array.isArray(memRes.data.orders) && callbacks.onOrders) {
            callbacks.onOrders(memRes.data.orders);
          }
          if (Array.isArray(memRes.data.notifications) && memRes.data.notifications.length > 0) {
            callbacks.onNotifications(memRes.data.notifications);
          }
          const ownCols = memRes.data.ownCollections;
          if (ownCols) {
            if (Array.isArray(ownCols.eventApplications) && ownCols.eventApplications.length > 0 && callbacks.onEventApplications) {
              callbacks.onEventApplications(ownCols.eventApplications);
            }
            if (Array.isArray(ownCols.jobApplications) && ownCols.jobApplications.length > 0 && callbacks.onJobApplications) {
              callbacks.onJobApplications(ownCols.jobApplications);
            }
            if (Array.isArray(ownCols.contactMessages) && ownCols.contactMessages.length > 0 && callbacks.onContactMessages) {
              callbacks.onContactMessages(ownCols.contactMessages);
            }
            if (Array.isArray(ownCols.aidRequests) && ownCols.aidRequests.length > 0 && callbacks.onAidRequests) {
              callbacks.onAidRequests(ownCols.aidRequests);
            }
            if (Array.isArray(ownCols.volunteers) && ownCols.volunteers.length > 0 && callbacks.onVolunteers) {
              callbacks.onVolunteers(ownCols.volunteers);
            }
          }
        }
      }
    }
  };

  void syncOnce();
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void syncOnce();
    }
  }, 8000);

  const onFocusOrVisible = () => {
    if (document.visibilityState === 'visible') {
      void syncOnce();
    }
  };
  window.addEventListener('focus', onFocusOrVisible);
  document.addEventListener('visibilitychange', onFocusOrVisible);

  return () => {
    cancelled = true;
    window.clearInterval(timer);
    window.removeEventListener('focus', onFocusOrVisible);
    document.removeEventListener('visibilitychange', onFocusOrVisible);
  };
}

export { computeAuthKey, computePasswordHash, computePhoneKey };
