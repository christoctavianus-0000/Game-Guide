import {
  pgTable,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  primaryKey,
} from 'drizzle-orm/pg-core';

// ============================================================================
// Better Auth Core Tables (Self-Hosted in PostgreSQL)
// ============================================================================

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
});

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ============================================================================
// Shared Hybrid Codex Catalog (Relational Identity + JSONB Stats)
// ============================================================================

export const games = pgTable('games', {
  slug: text('slug').primaryKey(),
  title: text('title').notNull(),
  tagline: text('tagline').notNull(),
  themeKey: text('theme_key').notNull(),
  meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const entities = pgTable(
  'entities',
  {
    id: text('id').primaryKey(), // e.g. "bd2:job:freelancer"
    gameSlug: text('game_slug')
      .notNull()
      .references(() => games.slug, { onDelete: 'cascade' }),
    kind: text('kind').notNull(), // job | ability | equipment | enemy | quest | shop | bnd_card
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    category: text('category').notNull().default(''),
    summary: text('summary').notNull().default(''),
    searchText: text('search_text').notNull().default(''),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('entities_game_kind_slug_uidx').on(table.gameSlug, table.kind, table.slug),
    index('entities_game_kind_idx').on(table.gameSlug, table.kind),
    index('entities_game_cat_idx').on(table.gameSlug, table.kind, table.category),
  ]
);

// ============================================================================
// User Sync (Bookmarks & Playthrough Checklists)
// ============================================================================

export const userBookmarks = pgTable(
  'user_bookmarks',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    entityId: text('entity_id')
      .notNull()
      .references(() => entities.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('user_bookmarks_user_entity_uidx').on(table.userId, table.entityId)]
);

export const userProgress = pgTable(
  'user_progress',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    gameSlug: text('game_slug')
      .notNull()
      .references(() => games.slug, { onDelete: 'cascade' }),
    progressKey: text('progress_key').notNull(), // e.g. "quests_done" | "cards_owned"
    state: jsonb('state').$type<Record<string, unknown>>().notNull().default({}),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [uniqueIndex('user_progress_user_game_key_uidx').on(table.userId, table.gameSlug, table.progressKey)]
);

// ============================================================================
// Community v1 (Shareable Builds/Decks + Upvotes + Sign-In Comments)
// ============================================================================

export const builds = pgTable(
  'builds',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    gameSlug: text('game_slug')
      .notNull()
      .references(() => games.slug, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    isPublic: boolean('is_public').notNull().default(true),
    upvotesCount: integer('upvotes_count').notNull().default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => [index('builds_game_public_idx').on(table.gameSlug, table.isPublic)]
);

export const buildVotes = pgTable(
  'build_votes',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    buildId: text('build_id')
      .notNull()
      .references(() => builds.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.buildId] })]
);

export const comments = pgTable(
  'comments',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    targetType: text('target_type').notNull(), // "entity" | "build"
    targetId: text('target_id').notNull(),
    body: text('body').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [index('comments_target_idx').on(table.targetType, table.targetId)]
);
