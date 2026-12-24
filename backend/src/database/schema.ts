import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const userRoleEnum = pgEnum('user_role', ['admin', 'member']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  phoneNumber: text('phone_number'),
  role: userRoleEnum('role').notNull().default('member'),
  // True for accounts made with a temporary password that the person still has to replace.
  mustChangePassword: boolean('must_change_password').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const mediaPurposeEnum = pgEnum('media_purpose', [
  'hero-slide-image',
  'hero-slide-video',
  'weekly-run-banner',
  'weekly-run-map',
  'gallery-photo',
  'gallery-video',
]);

export const mediaUploadStatusEnum = pgEnum('media_upload_status', [
  'pending-upload',
  'ready',
  'failed',
]);

/**
 * One row per uploaded image or video. The row only stores the path (storage key) of the file in
 * Cloudflare R2, never the file itself. The public address is built from the key when needed.
 */
export const mediaAssets = pgTable(
  'media_assets',
  {
    id: uuid('id').primaryKey(),
    purpose: mediaPurposeEnum('purpose').notNull(),
    status: mediaUploadStatusEnum('status').notNull().default('pending-upload'),
    originalFileName: text('original_file_name').notNull(),
    contentType: text('content_type').notNull(),
    declaredSizeInBytes: bigint('declared_size_in_bytes', { mode: 'number' }).notNull(),
    // Path of the original photo in the private bucket. Empty for videos.
    originalStorageKey: text('original_storage_key').unique(),
    // Path of the file that visitors load from the public bucket. Set before the upload for videos
    // and after processing for photos.
    publicStorageKey: text('public_storage_key').unique(),
    widthInPixels: integer('width_in_pixels'),
    heightInPixels: integer('height_in_pixels'),
    uploadedByUserId: uuid('uploaded_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    readyAt: timestamp('ready_at', { withTimezone: true }),
  },
  (table) => [index('media_assets_purpose_created_at_index').on(table.purpose, table.createdAt)],
);

export const runKindEnum = pgEnum('run_kind', ['weekly', 'special']);
export const runStatusEnum = pgEnum('run_status', ['draft', 'published', 'archived']);
export const registrationStatusEnum = pgEnum('registration_status', ['registered', 'cancelled']);

/** A weekly run or a special event. The public calendar is built from published runs. */
export const runs = pgTable(
  'runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    kind: runKindEnum('kind').notNull().default('weekly'),
    // Date and meeting time are in Asia/Jakarta time.
    runDate: date('run_date').notNull(),
    kumpulTime: time('kumpul_time').notNull(),
    distanceOptions: text('distance_options').array().notNull().default([]),
    paceGroups: text('pace_groups').array().notNull().default([]),
    // Empty means no limit.
    capacity: integer('capacity'),
    registrationOpen: boolean('registration_open').notNull().default(true),
    meetingPointName: text('meeting_point_name').notNull(),
    meetingPointUrl: text('meeting_point_url'),
    routeUrl: text('route_url'),
    // A media file that is still used here cannot be deleted.
    bannerMediaId: uuid('banner_media_id').references(() => mediaAssets.id, {
      onDelete: 'restrict',
    }),
    meetingMapMediaId: uuid('meeting_map_media_id').references(() => mediaAssets.id, {
      onDelete: 'restrict',
    }),
    routeMapMediaId: uuid('route_map_media_id').references(() => mediaAssets.id, {
      onDelete: 'restrict',
    }),
    description: text('description'),
    status: runStatusEnum('status').notNull().default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdByUserId: uuid('created_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('runs_status_run_date_index').on(table.status, table.runDate)],
);

export const registrations = pgTable(
  'registrations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    runId: uuid('run_id')
      .notNull()
      .references(() => runs.id, { onDelete: 'cascade' }),
    fullName: text('full_name').notNull(),
    // In lower case. Empty only for registrations made before the email question existed.
    email: text('email'),
    // International format, for example +628123456789.
    whatsappNumber: text('whatsapp_number').notNull(),
    instagramHandle: text('instagram_handle'),
    distance: text('distance'),
    paceGroup: text('pace_group'),
    isFirstTime: boolean('is_first_time').notNull().default(false),
    note: text('note'),
    status: registrationStatusEnum('status').notNull().default('registered'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // One registration per person per run.
    uniqueIndex('registrations_run_id_whatsapp_number_unique_index').on(
      table.runId,
      table.whatsappNumber,
    ),
    // One registration per email per run. Older registrations have no email, so they are skipped.
    uniqueIndex('registrations_run_id_email_unique_index')
      .on(table.runId, table.email)
      .where(sql`${table.email} is not null`),
    index('registrations_run_id_created_at_index').on(table.runId, table.createdAt),
  ],
);

export const runDistanceUnitEnum = pgEnum('run_distance_unit', ['k', 'meter']);

/** A distance the admin can offer on a run, such as 15K or 800 m. Runs keep the label as text. */
export const runDistanceOptions = pgTable('run_distance_options', {
  id: uuid('id').primaryKey().defaultRandom(),
  amount: numeric('amount', { precision: 7, scale: 2 }).notNull(),
  unit: runDistanceUnitEnum('unit').notNull(),
  // Built from the amount and the unit, for example "15K" or "800m". Unique.
  label: text('label').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/** A pace group the admin can offer on a run, such as Easy or Fast. Runs keep the name as text. */
export const runPaceOptions = pgTable('run_pace_options', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const contactMessageStatusEnum = pgEnum('contact_message_status', [
  'new',
  'read',
  'archived',
]);

/** A message sent through the contact form of the public site. Only admins can read it. */
export const contactMessages = pgTable(
  'contact_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    // An email address, a WhatsApp number or an Instagram handle: however the person wants a reply.
    contact: text('contact').notNull(),
    topic: text('topic').notNull(),
    body: text('body').notNull(),
    status: contactMessageStatusEnum('status').notNull().default('new'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('contact_messages_status_created_at_index').on(table.status, table.createdAt)],
);

/** One slide of the carousel at the top of the home page. */
export const heroSlides = pgTable(
  'hero_slides',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    headline: text('headline').notNull(),
    subtitle: text('subtitle'),
    buttonLabel: text('button_label'),
    buttonUrl: text('button_url'),
    // A media file that is still used by a slide cannot be deleted.
    desktopMediaId: uuid('desktop_media_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'restrict' }),
    mobileMediaId: uuid('mobile_media_id').references(() => mediaAssets.id, {
      onDelete: 'restrict',
    }),
    altText: text('alt_text').notNull(),
    // Which part of the picture stays visible when it is cropped, in percent from the top left.
    focusX: integer('focus_x').notNull().default(50),
    focusY: integer('focus_y').notNull().default(50),
    sortOrder: integer('sort_order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('hero_slides_active_sort_order_index').on(table.active, table.sortOrder)],
);

/** One photo or video of the gallery page. */
export const galleryItems = pgTable(
  'gallery_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    mediaId: uuid('media_id')
      .notNull()
      .references(() => mediaAssets.id, { onDelete: 'restrict' }),
    caption: text('caption'),
    altText: text('alt_text'),
    // For example Long Run or Shoot, or a tag the admins make up.
    tag: text('tag').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    published: boolean('published').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('gallery_items_published_sort_order_index').on(table.published, table.sortOrder),
  ],
);

/** Contact details and social links, one row per setting, shown in the footer and on Contact. */
export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<string>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const legalPageKindEnum = pgEnum('legal_page_kind', [
  'privacy-policy',
  'terms-and-conditions',
]);

/** The title and the short text at the top of a legal page. One row per page, made on first save. */
export const legalPages = pgTable('legal_pages', {
  kind: legalPageKindEnum('kind').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  // A page that is not published shows "content will be ready soon" on the website.
  published: boolean('published').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** One titled part of a legal page. The body is HTML that was cleaned before it was saved. */
export const legalPageSections = pgTable(
  'legal_page_sections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    pageKind: legalPageKindEnum('page_kind').notNull(),
    // Used for the link in the table of contents, so it must be unique within one page.
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    bodyHtml: text('body_html').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('legal_page_sections_page_kind_slug_index').on(table.pageKind, table.slug),
    index('legal_page_sections_page_kind_sort_order_index').on(table.pageKind, table.sortOrder),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type MediaAssetRow = typeof mediaAssets.$inferSelect;
export type RunRow = typeof runs.$inferSelect;
export type RunDistanceOptionRow = typeof runDistanceOptions.$inferSelect;
export type RunPaceOptionRow = typeof runPaceOptions.$inferSelect;
export type RegistrationRow = typeof registrations.$inferSelect;
export type ContactMessageRow = typeof contactMessages.$inferSelect;
export type HeroSlideRow = typeof heroSlides.$inferSelect;
export type GalleryItemRow = typeof galleryItems.$inferSelect;
export type SiteSettingRow = typeof siteSettings.$inferSelect;
export type LegalPageRow = typeof legalPages.$inferSelect;
export type LegalPageSectionRow = typeof legalPageSections.$inferSelect;
