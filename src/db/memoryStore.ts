import { PDF_LUGAT_ENTRIES } from '../data/lugatSeedData.ts';
import { computeAuthKey, computePasswordHash, computePhoneKey } from './crypto.ts';
import { getInitialSeedData } from './seed.ts';

export interface MemMemberRow {
  id: string;
  userId: number | null;
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  phone: string;
  phoneKey: string;
  authKey: string;
  passwordHash: string;
  neighborhood: string;
  villageAddress: string | null;
  adanaAddress: string | null;
  role: string;
  status: string;
  joinedDate: string;
  avatar: string | null;
  readAnnouncementIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MemAnnouncementRow {
  id: string;
  category: string;
  title: string;
  summary: string;
  description: string;
  dateLabel: string;
  timeLabel: string | null;
  location: string;
  approvalStatus: string;
  published: boolean;
  submittedBy: string | null;
  createdAtLabel: string;
  createdTimestamp: number;
  data: Record<string, unknown>;
  updatedAt: Date;
}

export interface MemLugatRow {
  id: string;
  sortOrder: number;
  word: string;
  meaning: string;
  example: string;
  contributor: string | null;
  approvalStatus: string;
  createdAt: Date;
}

export interface MemPostRow {
  id: string;
  authorName: string;
  authorLocation: string;
  authorAvatar: string | null;
  content: string;
  image: string | null;
  createdAtLabel: string;
  likes: number;
  comments: unknown[];
  approvalStatus: string;
  createdAt: Date;
}

export interface MemProductRow {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image: string | null;
  accentTone: string;
  inStock: boolean;
  sizes: string[] | null;
  isPublic: boolean;
  createdAt: Date;
}

export interface MemOrderRow {
  id: string;
  customerName: string;
  customerPhone: string | null;
  ownerAuthKey: string | null;
  itemsSummary: string;
  totalAmount: number;
  paymentMethod: string;
  paymentVerified: boolean;
  transferReference: string | null;
  deliveryLocation: string;
  status: string;
  dateLabel: string;
  createdAt: Date;
}

export interface MemNotificationRow {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  read: boolean;
  targetTab: string;
  recipientMemberId: string | null;
  recipientPhone: string | null;
  isBroadcast: boolean;
  createdAt: Date;
}

export interface MemCollectionItemRow {
  collection: string;
  docId: string;
  ownerAuthKey: string | null;
  approvalStatus: string | null;
  isPublic: boolean;
  data: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

class InMemoryDatabase {
  members = new Map<string, MemMemberRow>();
  announcements = new Map<string, MemAnnouncementRow>();
  lugatEntries = new Map<string, MemLugatRow>();
  posts = new Map<string, MemPostRow>();
  products = new Map<string, MemProductRow>();
  orders = new Map<string, MemOrderRow>();
  notifications = new Map<string, MemNotificationRow>();
  collectionItems = new Map<string, MemCollectionItemRow>();
  private initialized = false;

  collectionKey(collection: string, docId: string): string {
    return `${collection}::${docId}`;
  }

  ensureSeeded(): void {
    if (this.initialized) return;
    this.initialized = true;
    const now = new Date();
    const {
      seedAnnouncements,
      seedPosts,
      seedProducts,
      seedOrders,
      seedNotifications,
      seedMembers,
      collectionSeeds,
    } = getInitialSeedData();

    for (let i = 0; i < PDF_LUGAT_ENTRIES.length; i++) {
      const entry = PDF_LUGAT_ENTRIES[i];
      const id = entry.id || `lug-pdf-${i + 1}`;
      this.lugatEntries.set(id, {
        id,
        sortOrder: i + 1,
        word: entry.word,
        meaning: entry.meaning,
        example: entry.example,
        contributor: entry.contributor || 'Yönetici',
        approvalStatus: entry.approvalStatus || 'approved',
        createdAt: now,
      });
    }

    for (const ann of seedAnnouncements) {
      this.announcements.set(ann.id, {
        id: ann.id,
        category: ann.category,
        title: ann.title,
        summary: ann.summary,
        description: ann.description,
        dateLabel: ann.dateLabel,
        timeLabel: ann.timeLabel || null,
        location: ann.location,
        approvalStatus: ann.approvalStatus,
        published: ann.published,
        submittedBy: ann.submittedBy || null,
        createdAtLabel: ann.createdAt,
        createdTimestamp: ann.createdTimestamp,
        data: { ...ann },
        updatedAt: now,
      });
    }

    for (const p of seedPosts) {
      this.posts.set(p.id, {
        id: p.id,
        authorName: p.authorName,
        authorLocation: p.authorLocation,
        authorAvatar: p.authorAvatar,
        content: p.content,
        image: p.image,
        createdAtLabel: p.createdAtLabel,
        likes: p.likes,
        comments: [...p.comments],
        approvalStatus: p.approvalStatus,
        createdAt: now,
      });
    }

    for (const prod of seedProducts) {
      this.products.set(prod.id, {
        id: prod.id,
        name: prod.name,
        category: prod.category,
        price: prod.price,
        description: prod.description,
        image: prod.image,
        accentTone: prod.accentTone,
        inStock: prod.inStock,
        sizes: prod.sizes ? [...prod.sizes] : null,
        isPublic: prod.isPublic,
        createdAt: now,
      });
    }

    for (const ord of seedOrders) {
      this.orders.set(ord.id, {
        id: ord.id,
        customerName: ord.customerName,
        customerPhone: ord.customerPhone,
        ownerAuthKey: ord.ownerAuthKey,
        itemsSummary: ord.itemsSummary,
        totalAmount: ord.totalAmount,
        paymentMethod: ord.paymentMethod,
        paymentVerified: ord.paymentVerified,
        transferReference: ord.transferReference,
        deliveryLocation: ord.deliveryLocation,
        status: ord.status,
        dateLabel: ord.dateLabel,
        createdAt: now,
      });
    }

    for (const notif of seedNotifications) {
      this.notifications.set(notif.id, {
        id: notif.id,
        title: notif.title,
        detail: notif.detail,
        timeLabel: notif.timeLabel,
        read: notif.read,
        targetTab: notif.targetTab,
        recipientMemberId: notif.recipientMemberId,
        recipientPhone: notif.recipientPhone,
        isBroadcast: notif.isBroadcast,
        createdAt: now,
      });
    }

    for (const mem of seedMembers) {
      this.members.set(mem.id, {
        id: mem.id,
        userId: null,
        fullName: mem.fullName,
        firstName: mem.firstName,
        lastName: mem.lastName,
        phone: mem.phone,
        phoneKey: computePhoneKey(mem.phone),
        authKey: computeAuthKey(mem.phone, '123456'),
        passwordHash: computePasswordHash(mem.phone, '123456'),
        neighborhood: mem.neighborhood,
        villageAddress: mem.villageAddress,
        adanaAddress: mem.adanaAddress,
        role: mem.role,
        status: mem.status,
        joinedDate: mem.joinedDate,
        avatar: mem.avatar,
        readAnnouncementIds: [],
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const item of collectionSeeds) {
      this.collectionItems.set(this.collectionKey(item.collection, item.docId), {
        collection: item.collection,
        docId: item.docId,
        ownerAuthKey: null,
        approvalStatus: item.approvalStatus || null,
        isPublic: item.isPublic,
        data: { ...item.data },
        createdAt: now,
        updatedAt: now,
      });
    }
  }
}

export const memoryStore = new InMemoryDatabase();
