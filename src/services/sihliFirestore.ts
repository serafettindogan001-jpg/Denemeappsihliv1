import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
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
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeFirestoreId,
  stripUndefined,
} from '../firebase';
import {
  ASSOCIATION_BANK_INFO,
  BOARD_MEMBERS,
  CULTURE_STORIES,
  DEFAULT_SOCIAL_MEDIA_CONFIG,
  DEFAULT_YOUTUBE_CONFIG,
  IMPORTANT_PHONES,
  INITIAL_ABOUT_CONFIG,
  INITIAL_AD_BANNERS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BUS_SCHEDULES,
  INITIAL_DOLMUS_STOPS,
  INITIAL_GALLERY_PHOTOS,
  INITIAL_LUGAT,
  INITIAL_MEMBERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_PRODUCTS,
  INITIAL_PROMO_SLIDES,
  INITIAL_VOLUNTEER_AREAS,
  MEMBER_AVATAR_IMAGE,
  resolveLocalAssetUrl,
} from '../data/sihliData';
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

export const ADMIN_BOOTSTRAP_EMAIL = 'serafettindogan001@gmail.com';
export const ADMIN_BOOTSTRAP_EMAILS = [
  'serafettindogan001@gmail.com',
  'serafettindoantoplanti@gmail.com',
];
export const LEGACY_ADMIN_EMAIL = 'yonetici@sihli.org';
export const WEB_ADMIN_SHARE_URL =
  'https://ais-pre-264wpnam62n2ypcxdpz7qm-227657462803.europe-west2.run.app';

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
      standaloneUrl: WEB_ADMIN_SHARE_URL,
      reason:
        "Android APK içindeki yerel WebView'da Google giriş penceresi açılamıyor. Canlı yönetici doğrulaması için aşağıdaki düğmeyle web adresini Chrome'da açıp Google hesabınızla giriş yapın.",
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
          standaloneUrl: WEB_ADMIN_SHARE_URL,
          reason: `Bu adres (${hostname}) Firebase Auth yetkili alan adları arasında olmadığı için Google doğrulama sayfası engelleniyor. Yetkili web bağlantısını açarak Google ile giriş yapabilirsiniz.`,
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
      standaloneUrl: WEB_ADMIN_SHARE_URL,
      reason: `Yerel adres (${hostname}) Firebase yetkili alan adları listesinde bulunmadığından Google giriş penceresi hata verir. Aşağıdaki yetkili web bağlantısından giriş yapın.`,
    };
  }

  return {
    supported: true,
    isIframe,
    standaloneUrl: isIframe ? currentHref : undefined,
  };
}

function formatGooglePopupError(err: unknown, isIframe: boolean): GoogleAuthAttemptResult {
  const code = typeof (err as { code?: unknown })?.code === 'string'
    ? (err as { code: string }).code
    : '';
  const message = err instanceof Error ? err.message : String(err);
  const currentHref = typeof window !== 'undefined' ? window.location.href : WEB_ADMIN_SHARE_URL;

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || message.includes('popup-closed')) {
    return {
      ok: false,
      error: 'Google giriş penceresi kapatıldı.',
    };
  }

  if (code === 'auth/unauthorized-domain' || message.includes('unauthorized-domain')) {
    return {
      ok: false,
      error: 'Bu alan adı Firebase Auth için yetkili değil. Yetkili web bağlantısından giriş yapın.',
      needsStandaloneTab: true,
      standaloneUrl: WEB_ADMIN_SHARE_URL,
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
      ? 'Önizleme çerçevesi içinde Google girişi tamamlanamadı. Uygulamayı doğrudan Chrome sekmesinde açıp giriş yapmayı deneyin.'
      : 'Google ile giriş tamamlanamadı.',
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
  if (ADMIN_BOOTSTRAP_EMAILS.includes(lowerEmail) && user.emailVerified) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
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
    return { ok: true, user: cred.user };
  } catch (err) {
    return formatGooglePopupError(err, envCheck.isIframe);
  }
}

export async function signInAdminWithPassword(
  email: string,
  password: string
): Promise<{ ok: boolean; user?: User; error?: string }> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password.trim());
    const isAdmin = await checkIsFirebaseAdmin(cred.user);
    if (!isAdmin) {
      return {
        ok: false,
        error: 'Bu hesap yönetici yetkisine sahip değil.',
      };
    }
    return { ok: true, user: cred.user };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message };
  }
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

function safeAvatarForFirestore(avatar?: string): string | undefined {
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
  const phoneKey = await computePhoneKey(payload.phone);
  const authKey = await computeAuthKey(payload.phone, payload.password);
  const passwordHash = await computePasswordHash(payload.phone, payload.password);
  const safeAvatar = safeAvatarForFirestore(payload.avatar);

  try {
    const existingPhone = await getDoc(doc(db, 'memberPhones', phoneKey));
    if (existingPhone.exists()) {
      return {
        ok: false,
        error: 'Bu telefon numarası zaten kayıtlı. "Üye Girişi" sekmesinden giriş yapabilirsiniz.',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberPhones/${phoneKey}`, { rethrow: false });
  }

  const memberDoc = stripUndefined({
    id: memberId,
    fullName: payload.fullName,
    firstName: payload.firstName,
    lastName: payload.lastName,
    phone: payload.phone,
    passwordHash,
    authKey,
    phoneKey,
    neighborhood: payload.villageAddress,
    villageAddress: payload.villageAddress,
    adanaAddress: payload.adanaAddress,
    role: 'Üye' as const,
    status: 'Onay Bekliyor' as const,
    joinedDate: payload.joinedDate,
    avatar: safeAvatar,
    readAnnouncementIds: [] as string[],
    serverCreatedAt: serverTimestamp(),
  });

  const authVaultDoc = stripUndefined({
    memberId,
    authKey,
    phoneKey,
    fullName: payload.fullName,
    firstName: payload.firstName,
    lastName: payload.lastName,
    phone: payload.phone,
    neighborhood: payload.villageAddress,
    villageAddress: payload.villageAddress,
    adanaAddress: payload.adanaAddress,
    role: 'Üye' as const,
    status: 'Onay Bekliyor' as const,
    joinedDate: payload.joinedDate,
    avatar: safeAvatar,
    readAnnouncementIds: [] as string[],
    serverCreatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'memberPhones', phoneKey), {
      memberId,
      serverCreatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'members', memberId), memberDoc);
    await setDoc(doc(db, 'memberAuth', authKey), authVaultDoc);
    await setDoc(doc(db, 'memberStatus', memberId), {
      memberId,
      role: 'Üye',
      status: 'Onay Bekliyor',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `members/${memberId}`);
  }

  const memberRecord: MemberRecord = {
    id: memberId,
    fullName: payload.fullName,
    firstName: payload.firstName,
    lastName: payload.lastName,
    phone: payload.phone,
    passwordHash,
    authKey,
    phoneKey,
    neighborhood: payload.villageAddress,
    villageAddress: payload.villageAddress,
    adanaAddress: payload.adanaAddress,
    role: 'Üye',
    status: 'Onay Bekliyor',
    joinedDate: payload.joinedDate,
    avatar: safeAvatar,
    readAnnouncementIds: [],
  };

  const session: UserSession = {
    role: 'member',
    fullName: payload.fullName,
    firstName: payload.firstName,
    lastName: payload.lastName,
    phone: payload.phone,
    neighborhood: payload.villageAddress,
    villageAddress: payload.villageAddress,
    adanaAddress: payload.adanaAddress,
    status: 'Onay Bekliyor',
    avatar: safeAvatar,
    memberId,
    authKey,
    phoneKey,
  };

  return { ok: true, member: memberRecord, session };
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
  const phoneKey = await computePhoneKey(phone);
  const authKey = await computeAuthKey(phone, password);

  try {
    const authSnap = await getDoc(doc(db, 'memberAuth', authKey));
    if (authSnap.exists()) {
      const data = authSnap.data() as Record<string, unknown>;
      const memberId = String(data.memberId || '');
      let liveStatus = (data.status as UserSession['status']) || 'Onay Bekliyor';
      let liveRole = data.role === 'Yönetici' ? 'admin' : 'member';

      if (memberId) {
        try {
          const statusSnap = await getDoc(doc(db, 'memberStatus', memberId));
          if (statusSnap.exists()) {
            const st = statusSnap.data() as Record<string, unknown>;
            if (st.status === 'Aktif' || st.status === 'Onaylandı' || st.status === 'Onay Bekliyor') {
              liveStatus = st.status;
            }
            if (st.role === 'Yönetici') liveRole = 'admin';
          }
        } catch {
          // Keep status from authSnap
        }
      }

      const session: UserSession = {
        role: liveRole as 'member' | 'admin',
        fullName: String(data.fullName || ''),
        firstName: data.firstName ? String(data.firstName) : undefined,
        lastName: data.lastName ? String(data.lastName) : undefined,
        phone: String(data.phone || phone),
        neighborhood: String(data.neighborhood || ''),
        villageAddress: data.villageAddress ? String(data.villageAddress) : undefined,
        adanaAddress: data.adanaAddress ? String(data.adanaAddress) : undefined,
        status: liveStatus,
        avatar: resolveLocalAssetUrl(
          data.avatar ? String(data.avatar) : undefined,
          MEMBER_AVATAR_IMAGE
        ),
        memberId,
        authKey,
        phoneKey,
      };
      const readIds = Array.isArray(data.readAnnouncementIds)
        ? data.readAnnouncementIds.map(String)
        : [];
      return { ok: true, session, readAnnouncementIds: readIds };
    }

    const phoneSnap = await getDoc(doc(db, 'memberPhones', phoneKey));
    if (phoneSnap.exists()) {
      return {
        ok: false,
        foundPhoneButWrongPassword: true,
        error: 'Girdiğiniz şifre hatalı. Lütfen kontrol edip tekrar deneyin.',
      };
    }

    return {
      ok: false,
      foundPhoneButWrongPassword: false,
      error: 'Bu numara ile kayıtlı üyelik bulunamadı. Lütfen "Üye Ol" sekmesinden kayıt oluşturun.',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberAuth/${authKey}`, { rethrow: false });
    return {
      ok: false,
      error: 'Veritabanı bağlantısı sırasında bir hata oluştu. Lütfen tekrar deneyin.',
    };
  }
}

export async function syncMemberReadAnnouncements(
  authKey: string,
  readIds: string[]
): Promise<void> {
  if (!authKey) return;
  try {
    await updateDoc(doc(db, 'memberAuth', authKey), {
      readAnnouncementIds: readIds.slice(0, 500),
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `memberAuth/${authKey}`, { rethrow: false });
  }
}

export async function fetchMemberStatus(
  memberId: string
): Promise<'Aktif' | 'Onaylandı' | 'Onay Bekliyor' | null> {
  if (!memberId) return null;
  const safeId = sanitizeFirestoreId(memberId);
  try {
    const snap = await getDoc(doc(db, 'memberStatus', safeId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    if (
      data.status === 'Aktif' ||
      data.status === 'Onaylandı' ||
      data.status === 'Onay Bekliyor'
    ) {
      return data.status;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `memberStatus/${safeId}`, { rethrow: false });
    return null;
  }
}

export async function syncMemberProfileSelf(
  authKey: string,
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
  if (!authKey) return;
  const payload = stripUndefined({
    ...updates,
    avatar: updates.avatar ? safeAvatarForFirestore(updates.avatar) : undefined,
    serverUpdatedAt: serverTimestamp(),
  });
  try {
    await updateDoc(doc(db, 'memberAuth', authKey), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `memberAuth/${authKey}`, { rethrow: false });
  }
}

// Generic safe write helpers
export async function savePublicCatalogDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);
  try {
    await setDoc(
      doc(db, colName, safeId),
      stripUndefined({ ...data, id: safeId, isPublic: true })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${colName}/${safeId}`, { rethrow: false });
  }
}

export async function saveCollectionDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);
  try {
    await setDoc(doc(db, colName, safeId), stripUndefined({ ...data, id: safeId }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${colName}/${safeId}`, { rethrow: false });
  }
}

export async function deleteCollectionDoc(colName: string, docId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(docId);
  try {
    await deleteDoc(doc(db, colName, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${safeId}`, { rethrow: false });
  }
}

export async function updatePostLikesInFirestore(postId: string, likes: number): Promise<void> {
  const safeId = sanitizeFirestoreId(postId);
  try {
    await updateDoc(doc(db, 'posts', safeId), { likes });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${safeId}`, { rethrow: false });
  }
}

export async function updatePostCommentsInFirestore(
  postId: string,
  comments: CommunityPost['comments']
): Promise<void> {
  const safeId = sanitizeFirestoreId(postId);
  try {
    await updateDoc(doc(db, 'posts', safeId), { comments: stripUndefined(comments) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${safeId}`, { rethrow: false });
  }
}

export async function updateAnnouncementRepliesInFirestore(
  annId: string,
  replies: AnnouncementItem['replies']
): Promise<void> {
  const safeId = sanitizeFirestoreId(annId);
  try {
    await updateDoc(doc(db, 'announcements', safeId), { replies: stripUndefined(replies || []) });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `announcements/${safeId}`, {
      rethrow: false,
    });
  }
}

export async function saveAppSettingDoc(
  settingId: string,
  data: Record<string, unknown>
): Promise<void> {
  const safeId = sanitizeFirestoreId(settingId);
  try {
    await setDoc(doc(db, 'appSettings', safeId), stripUndefined({ ...data, isPublic: true }));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `appSettings/${safeId}`, { rethrow: false });
  }
}

export async function updateMemberStatusByAdmin(
  member: MemberRecord,
  newStatus: MemberRecord['status']
): Promise<void> {
  const safeId = sanitizeFirestoreId(member.id);
  try {
    await updateDoc(doc(db, 'members', safeId), {
      status: newStatus,
      serverUpdatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'memberStatus', safeId), {
      memberId: safeId,
      role: member.role,
      status: newStatus,
    });
    if (member.authKey) {
      await updateDoc(doc(db, 'memberAuth', member.authKey), {
        status: newStatus,
        serverUpdatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${safeId}`, { rethrow: false });
  }
}

export async function saveOrderWithMirror(
  order: OrderRecord,
  ownerAuthKey?: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(order.id);
  const payload = stripUndefined({
    ...order,
    id: safeId,
    ownerAuthKey: ownerAuthKey || undefined,
  });
  try {
    await setDoc(doc(db, 'orders', safeId), payload);
    if (ownerAuthKey) {
      await setDoc(doc(db, 'memberAuth', ownerAuthKey, 'orders', safeId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${safeId}`, { rethrow: false });
  }
}

export async function updateOrderWithMirror(order: OrderRecord & { ownerAuthKey?: string }): Promise<void> {
  const safeId = sanitizeFirestoreId(order.id);
  const payload = stripUndefined({ ...order, id: safeId });
  try {
    await setDoc(doc(db, 'orders', safeId), payload);
    if (order.ownerAuthKey) {
      await setDoc(doc(db, 'memberAuth', order.ownerAuthKey, 'orders', safeId), payload).catch(
        () => undefined
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${safeId}`, { rethrow: false });
  }
}

let seedingInProgress = false;

export async function seedInitialFirestoreData(): Promise<void> {
  if (seedingInProgress) return;
  seedingInProgress = true;
  try {
    const seedRef = doc(db, 'appSettings', 'seedState');
    const seedSnap = await getDoc(seedRef);
    if (seedSnap.exists()) {
      return;
    }

    const tasks: Promise<unknown>[] = [];

    for (const ann of INITIAL_ANNOUNCEMENTS) {
      tasks.push(setDoc(doc(db, 'announcements', ann.id), stripUndefined(ann)));
    }
    for (const prod of INITIAL_PRODUCTS) {
      tasks.push(setDoc(doc(db, 'products', prod.id), stripUndefined({ ...prod, isPublic: true })));
    }
    for (const post of INITIAL_POSTS) {
      tasks.push(setDoc(doc(db, 'posts', post.id), stripUndefined(post)));
    }
    for (const slide of INITIAL_PROMO_SLIDES) {
      tasks.push(
        setDoc(
          doc(db, 'promoSlides', slide.id),
          stripUndefined({ ...slide, published: slide.published !== false })
        )
      );
    }
    for (const ad of INITIAL_AD_BANNERS) {
      tasks.push(setDoc(doc(db, 'adBanners', ad.id), stripUndefined({ ...ad, isPublic: true })));
    }
    for (const bus of INITIAL_BUS_SCHEDULES) {
      tasks.push(setDoc(doc(db, 'busSchedules', bus.id), stripUndefined({ ...bus, isPublic: true })));
    }
    for (const stop of INITIAL_DOLMUS_STOPS) {
      tasks.push(setDoc(doc(db, 'dolmusStops', stop.id), stripUndefined({ ...stop, isPublic: true })));
    }
    BOARD_MEMBERS.forEach((bm, idx) => {
      const id = bm.id || `bm-${idx + 1}`;
      tasks.push(
        setDoc(doc(db, 'boardMembers', id), stripUndefined({ ...bm, id, isPublic: true }))
      );
    });
    IMPORTANT_PHONES.forEach((ph, idx) => {
      const id = ph.id || `ph-${idx + 1}`;
      tasks.push(
        setDoc(doc(db, 'importantPhones', id), stripUndefined({ ...ph, id, isPublic: true }))
      );
    });
    for (const story of CULTURE_STORIES) {
      tasks.push(
        setDoc(doc(db, 'cultureStories', story.id), stripUndefined({ ...story, isPublic: true }))
      );
    }
    for (const photo of INITIAL_GALLERY_PHOTOS) {
      tasks.push(
        setDoc(
          doc(db, 'galleryPhotos', photo.id),
          stripUndefined({ ...photo, approvalStatus: photo.approvalStatus || 'approved' })
        )
      );
    }
    INITIAL_LUGAT.forEach((entry, idx) => {
      const id = entry.id || `lug-${idx + 1}`;
      tasks.push(
        setDoc(
          doc(db, 'lugatEntries', id),
          stripUndefined({ ...entry, id, approvalStatus: entry.approvalStatus || 'approved' })
        )
      );
    });
    for (const notif of INITIAL_NOTIFICATIONS) {
      const isBroadcast =
        notif.targetTab !== 'dashboard' && !notif.recipientPhone && !notif.recipientMemberId;
      tasks.push(
        setDoc(
          doc(db, 'notifications', notif.id),
          stripUndefined({ ...notif, isBroadcast })
        )
      );
    }

    tasks.push(
      setDoc(doc(db, 'appSettings', 'aboutConfig'), stripUndefined({ ...INITIAL_ABOUT_CONFIG, isPublic: true })),
      setDoc(doc(db, 'appSettings', 'youtubeConfig'), stripUndefined({ ...DEFAULT_YOUTUBE_CONFIG, isPublic: true })),
      setDoc(doc(db, 'appSettings', 'socialMedia'), stripUndefined({ ...DEFAULT_SOCIAL_MEDIA_CONFIG, isPublic: true })),
      setDoc(doc(db, 'appSettings', 'bankTransferInfo'), stripUndefined({ ...ASSOCIATION_BANK_INFO, isPublic: true })),
      setDoc(doc(db, 'appSettings', 'volunteerAreas'), stripUndefined({ areas: INITIAL_VOLUNTEER_AREAS, isPublic: true }))
    );

    // Seed initial sample members (only if not yet present)
    for (const mem of INITIAL_MEMBERS) {
      const rawPw = mem.password || '123456';
      const phoneKey = await computePhoneKey(mem.phone);
      const authKey = await computeAuthKey(mem.phone, rawPw);
      const passwordHash = await computePasswordHash(mem.phone, rawPw);
      const safeMemId = sanitizeFirestoreId(mem.id);
      const existingSnap = await getDoc(doc(db, 'members', safeMemId));
      if (!existingSnap.exists()) {
        tasks.push(
          setDoc(
            doc(db, 'members', safeMemId),
            stripUndefined({
              id: safeMemId,
              fullName: mem.fullName,
              firstName: mem.firstName,
              lastName: mem.lastName,
              phone: mem.phone,
              passwordHash,
              authKey,
              phoneKey,
              neighborhood: mem.neighborhood,
              villageAddress: mem.villageAddress,
              adanaAddress: mem.adanaAddress,
              role: mem.role,
              status: mem.status,
              joinedDate: mem.joinedDate,
              avatar: safeAvatarForFirestore(mem.avatar),
              readAnnouncementIds: [],
              serverCreatedAt: serverTimestamp(),
            })
          ),
          setDoc(
            doc(db, 'memberAuth', authKey),
            stripUndefined({
              memberId: safeMemId,
              authKey,
              phoneKey,
              fullName: mem.fullName,
              firstName: mem.firstName,
              lastName: mem.lastName,
              phone: mem.phone,
              neighborhood: mem.neighborhood,
              villageAddress: mem.villageAddress,
              adanaAddress: mem.adanaAddress,
              role: mem.role,
              status: mem.status,
              joinedDate: mem.joinedDate,
              avatar: safeAvatarForFirestore(mem.avatar),
              readAnnouncementIds: [],
              serverCreatedAt: serverTimestamp(),
            })
          ),
          setDoc(doc(db, 'memberPhones', phoneKey), {
            memberId: safeMemId,
            serverCreatedAt: serverTimestamp(),
          }),
          setDoc(doc(db, 'memberStatus', safeMemId), {
            memberId: safeMemId,
            role: mem.role,
            status: mem.status,
          })
        );
      }
    }

    await Promise.all(tasks);
    await setDoc(seedRef, {
      seededAt: new Date().toISOString(),
      isPublic: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appSettings/seedState', { rethrow: false });
  } finally {
    seedingInProgress = false;
  }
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
  // Admin-only streams
  onMembers?: (items: MemberRecord[]) => void;
  onOrders?: (items: OrderRecord[]) => void;
  onEventApplications?: (items: EventApplication[]) => void;
  onJobApplications?: (items: JobApplicationRecord[]) => void;
  onContactMessages?: (items: ContactMessageRecord[]) => void;
  onAidRequests?: (items: AidRequestRecord[]) => void;
  onVolunteers?: (items: VolunteerApplication[]) => void;
  onReports?: (items: ReportRecord[]) => void;
  onScheduledNotifications?: (items: ScheduledNotificationRecord[]) => void;
}

export function subscribePublicCollections(
  isAdmin: boolean,
  callbacks: FirestoreSyncCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const annQuery = isAdmin
    ? collection(db, 'announcements')
    : query(
        collection(db, 'announcements'),
        where('published', '==', true),
        where('approvalStatus', '==', 'approved')
      );
  unsubs.push(
    onSnapshot(
      annQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onAnnouncements(snap.docs.map((d) => d.data() as AnnouncementItem));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'announcements', { rethrow: false })
    )
  );

  const postsQuery = isAdmin
    ? collection(db, 'posts')
    : query(collection(db, 'posts'), where('approvalStatus', '==', 'approved'));
  unsubs.push(
    onSnapshot(
      postsQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onPosts(snap.docs.map((d) => d.data() as CommunityPost));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'posts', { rethrow: false })
    )
  );

  const prodQuery = isAdmin
    ? collection(db, 'products')
    : query(collection(db, 'products'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      prodQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onProducts(snap.docs.map((d) => d.data() as StoreProduct));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'products', { rethrow: false })
    )
  );

  const slidesQuery = isAdmin
    ? collection(db, 'promoSlides')
    : query(collection(db, 'promoSlides'), where('published', '==', true));
  unsubs.push(
    onSnapshot(
      slidesQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onPromoSlides(snap.docs.map((d) => d.data() as PromoSlide));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'promoSlides', { rethrow: false })
    )
  );

  const adsQuery = isAdmin
    ? collection(db, 'adBanners')
    : query(collection(db, 'adBanners'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      adsQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onAdBanners(snap.docs.map((d) => d.data() as AdBannerItem));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'adBanners', { rethrow: false })
    )
  );

  const busQuery = isAdmin
    ? collection(db, 'busSchedules')
    : query(collection(db, 'busSchedules'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      busQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onBusSchedules(snap.docs.map((d) => d.data() as BusScheduleRow));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'busSchedules', { rethrow: false })
    )
  );

  const dolmusQuery = isAdmin
    ? collection(db, 'dolmusStops')
    : query(collection(db, 'dolmusStops'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      dolmusQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onDolmusStops(snap.docs.map((d) => d.data() as DolmusStopRecord));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dolmusStops', { rethrow: false })
    )
  );

  const boardQuery = isAdmin
    ? collection(db, 'boardMembers')
    : query(collection(db, 'boardMembers'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      boardQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onBoardMembers(snap.docs.map((d) => d.data() as BoardMember));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'boardMembers', { rethrow: false })
    )
  );

  const phonesQuery = isAdmin
    ? collection(db, 'importantPhones')
    : query(collection(db, 'importantPhones'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      phonesQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onImportantPhones(snap.docs.map((d) => d.data() as ImportantPhone));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'importantPhones', { rethrow: false })
    )
  );

  const cultureQuery = isAdmin
    ? collection(db, 'cultureStories')
    : query(collection(db, 'cultureStories'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      cultureQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onCultureStories(snap.docs.map((d) => d.data() as CultureStory));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'cultureStories', { rethrow: false })
    )
  );

  const galleryQuery = isAdmin
    ? collection(db, 'galleryPhotos')
    : query(collection(db, 'galleryPhotos'), where('approvalStatus', '==', 'approved'));
  unsubs.push(
    onSnapshot(
      galleryQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onGalleryPhotos(snap.docs.map((d) => d.data() as GalleryPhoto));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'galleryPhotos', { rethrow: false })
    )
  );

  const lugatQuery = isAdmin
    ? collection(db, 'lugatEntries')
    : query(collection(db, 'lugatEntries'), where('approvalStatus', '==', 'approved'));
  unsubs.push(
    onSnapshot(
      lugatQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onLugatEntries(snap.docs.map((d) => d.data() as LugatEntry));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'lugatEntries', { rethrow: false })
    )
  );

  const notifQuery = isAdmin
    ? collection(db, 'notifications')
    : query(collection(db, 'notifications'), where('isBroadcast', '==', true));
  unsubs.push(
    onSnapshot(
      notifQuery,
      (snap) => {
        if (!snap.empty) {
          callbacks.onNotifications(snap.docs.map((d) => d.data() as AppNotification));
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications', { rethrow: false })
    )
  );

  const settingsQuery = isAdmin
    ? collection(db, 'appSettings')
    : query(collection(db, 'appSettings'), where('isPublic', '==', true));
  unsubs.push(
    onSnapshot(
      settingsQuery,
      (snap) => {
        snap.docs.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          if (d.id === 'aboutConfig') callbacks.onAboutConfig(data as unknown as AboutConfig);
          if (d.id === 'youtubeConfig') callbacks.onYoutubeConfig(data as unknown as YouTubeConfig);
          if (d.id === 'socialMedia') callbacks.onSocialMedia(data as unknown as SocialMediaConfig);
          if (d.id === 'bankTransferInfo') callbacks.onBankTransferInfo(data as unknown as BankTransferConfig);
          if (d.id === 'volunteerAreas' && Array.isArray(data.areas)) {
            callbacks.onVolunteerAreas(data.areas.map(String));
          }
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'appSettings', { rethrow: false })
    )
  );

  if (isAdmin) {
    if (callbacks.onMembers) {
      const cb = callbacks.onMembers;
      unsubs.push(
        onSnapshot(
          collection(db, 'members'),
          (snap) => cb(snap.docs.map((d) => d.data() as MemberRecord)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'members', { rethrow: false })
        )
      );
    }
    if (callbacks.onOrders) {
      const cb = callbacks.onOrders;
      unsubs.push(
        onSnapshot(
          collection(db, 'orders'),
          (snap) => cb(snap.docs.map((d) => d.data() as OrderRecord)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'orders', { rethrow: false })
        )
      );
    }
    if (callbacks.onEventApplications) {
      const cb = callbacks.onEventApplications;
      unsubs.push(
        onSnapshot(
          collection(db, 'eventApplications'),
          (snap) => cb(snap.docs.map((d) => d.data() as EventApplication)),
          (err) =>
            handleFirestoreError(err, OperationType.LIST, 'eventApplications', { rethrow: false })
        )
      );
    }
    if (callbacks.onJobApplications) {
      const cb = callbacks.onJobApplications;
      unsubs.push(
        onSnapshot(
          collection(db, 'jobApplications'),
          (snap) => cb(snap.docs.map((d) => d.data() as JobApplicationRecord)),
          (err) =>
            handleFirestoreError(err, OperationType.LIST, 'jobApplications', { rethrow: false })
        )
      );
    }
    if (callbacks.onContactMessages) {
      const cb = callbacks.onContactMessages;
      unsubs.push(
        onSnapshot(
          collection(db, 'contactMessages'),
          (snap) => cb(snap.docs.map((d) => d.data() as ContactMessageRecord)),
          (err) =>
            handleFirestoreError(err, OperationType.LIST, 'contactMessages', { rethrow: false })
        )
      );
    }
    if (callbacks.onAidRequests) {
      const cb = callbacks.onAidRequests;
      unsubs.push(
        onSnapshot(
          collection(db, 'aidRequests'),
          (snap) => cb(snap.docs.map((d) => d.data() as AidRequestRecord)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'aidRequests', { rethrow: false })
        )
      );
    }
    if (callbacks.onVolunteers) {
      const cb = callbacks.onVolunteers;
      unsubs.push(
        onSnapshot(
          collection(db, 'volunteers'),
          (snap) => cb(snap.docs.map((d) => d.data() as VolunteerApplication)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'volunteers', { rethrow: false })
        )
      );
    }
    if (callbacks.onReports) {
      const cb = callbacks.onReports;
      unsubs.push(
        onSnapshot(
          collection(db, 'reports'),
          (snap) => cb(snap.docs.map((d) => d.data() as ReportRecord)),
          (err) => handleFirestoreError(err, OperationType.LIST, 'reports', { rethrow: false })
        )
      );
    }
    if (callbacks.onScheduledNotifications) {
      const cb = callbacks.onScheduledNotifications;
      unsubs.push(
        onSnapshot(
          collection(db, 'scheduledNotifications'),
          (snap) => cb(snap.docs.map((d) => d.data() as ScheduledNotificationRecord)),
          (err) =>
            handleFirestoreError(err, OperationType.LIST, 'scheduledNotifications', {
              rethrow: false,
            })
        )
      );
    }
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}
