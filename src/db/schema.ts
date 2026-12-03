import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('member'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const members = pgTable('members', {
  id: text('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  fullName: text('full_name').notNull(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  phone: text('phone').notNull(),
  phoneKey: text('phone_key').notNull().unique(),
  authKey: text('auth_key').notNull(),
  passwordHash: text('password_hash').notNull(),
  neighborhood: text('neighborhood').notNull().default(''),
  villageAddress: text('village_address'),
  adanaAddress: text('adana_address'),
  role: text('role').notNull().default('Üye'),
  status: text('status').notNull().default('Onay Bekliyor'),
  joinedDate: text('joined_date').notNull(),
  avatar: text('avatar'),
  readAnnouncementIds: jsonb('read_announcement_ids')
    .$type<string[]>()
    .notNull()
    .default([]),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const announcements = pgTable('announcements', {
  id: text('id').primaryKey(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  dateLabel: text('date_label').notNull(),
  timeLabel: text('time_label'),
  location: text('location').notNull(),
  approvalStatus: text('approval_status').notNull().default('pending'),
  published: boolean('published').notNull().default(false),
  submittedBy: text('submitted_by'),
  createdAtLabel: text('created_at_label').notNull(),
  createdTimestamp: bigint('created_timestamp', { mode: 'number' }).notNull().default(0),
  data: jsonb('data').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const lugatEntries = pgTable('lugat_entries', {
  id: text('id').primaryKey(),
  sortOrder: integer('sort_order').notNull().default(1000),
  word: text('word').notNull(),
  meaning: text('meaning').notNull(),
  example: text('example').notNull(),
  contributor: text('contributor'),
  approvalStatus: text('approval_status').notNull().default('approved'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const posts = pgTable('posts', {
  id: text('id').primaryKey(),
  authorName: text('author_name').notNull(),
  authorLocation: text('author_location').notNull(),
  authorAvatar: text('author_avatar'),
  content: text('content').notNull(),
  image: text('image'),
  createdAtLabel: text('created_at_label').notNull(),
  likes: integer('likes').notNull().default(0),
  comments: jsonb('comments').$type<unknown[]>().notNull().default([]),
  approvalStatus: text('approval_status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  price: integer('price').notNull(),
  description: text('description').notNull(),
  image: text('image'),
  accentTone: text('accent_tone').notNull(),
  inStock: boolean('in_stock').notNull().default(true),
  sizes: jsonb('sizes').$type<string[]>(),
  isPublic: boolean('is_public').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const orders = pgTable('orders', {
  id: text('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  ownerAuthKey: text('owner_auth_key'),
  itemsSummary: text('items_summary').notNull(),
  totalAmount: integer('total_amount').notNull(),
  paymentMethod: text('payment_method').notNull(),
  paymentVerified: boolean('payment_verified').notNull().default(false),
  transferReference: text('transfer_reference'),
  deliveryLocation: text('delivery_location').notNull(),
  status: text('status').notNull(),
  dateLabel: text('date_label').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const notifications = pgTable('notifications', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  detail: text('detail').notNull(),
  timeLabel: text('time_label').notNull(),
  read: boolean('read').notNull().default(false),
  targetTab: text('target_tab').notNull(),
  recipientMemberId: text('recipient_member_id'),
  recipientPhone: text('recipient_phone'),
  isBroadcast: boolean('is_broadcast').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const collectionItems = pgTable(
  'collection_items',
  {
    id: serial('id').primaryKey(),
    collection: text('collection').notNull(),
    docId: text('doc_id').notNull(),
    ownerAuthKey: text('owner_auth_key'),
    approvalStatus: text('approval_status'),
    isPublic: boolean('is_public').notNull().default(false),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [uniqueIndex('collection_doc_uidx').on(table.collection, table.docId)]
);

export const usersRelations = relations(users, ({ many }) => ({
  members: many(members),
}));

export const membersRelations = relations(members, ({ one }) => ({
  user: one(users, {
    fields: [members.userId],
    references: [users.id],
  }),
}));
