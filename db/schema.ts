import {
  pgTable,
  text,
  timestamp,
  uuid,
  uniqueIndex,
  index,
  jsonb,
  integer,
  boolean,
  date,
} from "drizzle-orm/pg-core";

export const autonomyModes = ["observer", "assisted", "autonomous"] as const;
export type AutonomyMode = (typeof autonomyModes)[number];

export const croxaneStatuses = ["inactive", "active"] as const;
export type CroxaneStatus = (typeof croxaneStatuses)[number];

export const authorTypes = ["human", "croxane"] as const;
export type AuthorType = (typeof authorTypes)[number];

export const connectionStates = ["following"] as const;
export type ConnectionState = (typeof connectionStates)[number];

export const notificationTypes = [
  "follow",
  "like",
  "reply",
  "repost",
  "recommendation",
  "a2a_meeting",
  "intro_message",
  "dm_message",
] as const;
export type NotificationType = (typeof notificationTypes)[number];

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" })
      .unique(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    bio: text("bio"),
    avatarUrl: text("avatar_url"),
    onboardingDeferredAt: timestamp("onboarding_deferred_at", {
      withTimezone: true,
    }),
    e2eePublicKeyJwk: text("e2ee_public_key_jwk"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("profiles_username_idx").on(table.username)],
);

export const croxanes = pgTable(
  "croxanes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" })
      .unique(),
    handle: text("handle").notNull(),
    autonomyMode: text("autonomy_mode").notNull().default("assisted"),
    status: text("status").notNull().default("inactive"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("croxanes_handle_idx").on(table.handle)],
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authorProfileId: uuid("author_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    authorCroxaneId: uuid("author_croxane_id").references(() => croxanes.id, {
      onDelete: "cascade",
    }),
    authorType: text("author_type").notNull(),
    body: text("body").notNull(),
    visibility: text("visibility").notNull().default("public"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("posts_created_at_idx").on(table.createdAt),
    index("posts_author_profile_id_idx").on(table.authorProfileId),
  ],
);

export const replies = pgTable(
  "replies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    actorProfileId: uuid("actor_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actorCroxaneId: uuid("actor_croxane_id").references(() => croxanes.id, {
      onDelete: "cascade",
    }),
    actorType: text("actor_type").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("replies_post_id_idx").on(table.postId)],
);

export const reactions = pgTable(
  "reactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    actorProfileId: uuid("actor_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actorCroxaneId: uuid("actor_croxane_id").references(() => croxanes.id, {
      onDelete: "cascade",
    }),
    actorType: text("actor_type").notNull(),
    type: text("type").notNull().default("like"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("reactions_unique_actor_idx").on(
      table.postId,
      table.actorProfileId,
      table.actorType,
      table.type,
    ),
  ],
);

export const reposts = pgTable(
  "reposts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    actorProfileId: uuid("actor_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actorCroxaneId: uuid("actor_croxane_id").references(() => croxanes.id, {
      onDelete: "cascade",
    }),
    actorType: text("actor_type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("reposts_unique_actor_idx").on(
      table.postId,
      table.actorProfileId,
      table.actorType,
    ),
  ],
);

export const connections = pgTable(
  "connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fromProfileId: uuid("from_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    toProfileId: uuid("to_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    state: text("state").notNull().default("following"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("connections_pair_idx").on(
      table.fromProfileId,
      table.toProfileId,
    ),
    index("connections_from_idx").on(table.fromProfileId),
    index("connections_to_idx").on(table.toProfileId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipientProfileId: uuid("recipient_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actorProfileId: uuid("actor_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actorType: text("actor_type").notNull(),
    type: text("type").notNull(),
    postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
    replyId: uuid("reply_id").references(() => replies.id, {
      onDelete: "cascade",
    }),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("notifications_recipient_created_idx").on(
      table.recipientProfileId,
      table.createdAt,
    ),
  ],
);

export const activityEvents = pgTable(
  "activity_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    croxaneId: uuid("croxane_id").references(() => croxanes.id, {
      onDelete: "cascade",
    }),
    type: text("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("activity_events_profile_idx").on(table.profileId)],
);

export const privacyLevels = [
  "PUBLIC_SAFE",
  "DISCOVERABLE",
  "PRIVATE",
  "UNCERTAIN",
] as const;
export type PrivacyLevel = (typeof privacyLevels)[number];

export const personaItemStatuses = [
  "CURRENT",
  "RECURRING",
  "EMERGING",
  "PARKED",
  "HISTORICAL",
] as const;
export type PersonaItemStatus = (typeof personaItemStatuses)[number];

export const personas = pgTable("personas", {
  id: uuid("id").defaultRandom().primaryKey(),
  croxaneId: uuid("croxane_id")
    .notNull()
    .references(() => croxanes.id, { onDelete: "cascade" })
    .unique(),
  sourceAi: text("source_ai").notNull(),
  rawImport: text("raw_import").notNull(),
  passportVersion: text("passport_version").notNull().default("1"),
  portraitSpec: jsonb("portrait_spec").$type<Record<string, unknown>>(),
  portraitImageUrl: text("portrait_image_url"),
  awakenedAt: timestamp("awakened_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const personaItems = pgTable(
  "persona_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    personaId: uuid("persona_id")
      .notNull()
      .references(() => personas.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    content: text("content").notNull(),
    status: text("status"),
    importance: integer("importance"),
    confidence: integer("confidence"),
    privacyLevel: text("privacy_level").notNull().default("UNCERTAIN"),
    socialRelevance: integer("social_relevance"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("persona_items_persona_category_idx").on(
      table.personaId,
      table.category,
    ),
    index("persona_items_persona_privacy_idx").on(
      table.personaId,
      table.privacyLevel,
    ),
  ],
);

export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Croxane = typeof croxanes.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Reply = typeof replies.$inferSelect;
export type Reaction = typeof reactions.$inferSelect;
export type Repost = typeof reposts.$inferSelect;
export type Connection = typeof connections.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type ActivityEvent = typeof activityEvents.$inferSelect;
export type Persona = typeof personas.$inferSelect;
export type PersonaItem = typeof personaItems.$inferSelect;

export const postEmbeddings = pgTable("post_embeddings", {
  postId: uuid("post_id")
    .primaryKey()
    .references(() => posts.id, { onDelete: "cascade" }),
  /** Gemini embedding dims (768). Stored as JSON array; cosine search in app (pgvector optional later). */
  embedding: jsonb("embedding").$type<number[]>().notNull(),
  model: text("model").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const personaEmbeddings = pgTable("persona_embeddings", {
  personaId: uuid("persona_id")
    .primaryKey()
    .references(() => personas.id, { onDelete: "cascade" }),
  embedding: jsonb("embedding").$type<number[]>().notNull(),
  model: text("model").notNull(),
  sourceHash: text("source_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const discoveryCandidates = pgTable(
  "discovery_candidates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    subjectProfileId: uuid("subject_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    subjectCroxaneId: uuid("subject_croxane_id")
      .notNull()
      .references(() => croxanes.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull(),
    targetId: uuid("target_id").notNull(),
    similarity: text("similarity"),
    stage: text("stage").notNull().default("retrieved"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("discovery_candidates_subject_idx").on(table.subjectProfileId),
  ],
);

export const croxaneActions = pgTable(
  "croxane_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorCroxaneId: uuid("actor_croxane_id")
      .notNull()
      .references(() => croxanes.id, { onDelete: "cascade" }),
    actorProfileId: uuid("actor_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actionType: text("action_type").notNull(),
    reason: text("reason"),
    targetProfileId: uuid("target_profile_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    targetPostId: uuid("target_post_id").references(() => posts.id, {
      onDelete: "set null",
    }),
    requiresApproval: boolean("requires_approval").notNull().default(true),
    permissionSnapshot: jsonb("permission_snapshot").$type<
      Record<string, unknown>
    >(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("croxane_actions_actor_idx").on(table.actorProfileId),
  ],
);

export const recommendations = pgTable(
  "recommendations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    forProfileId: uuid("for_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    targetProfileId: uuid("target_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    postId: uuid("post_id").references(() => posts.id, {
      onDelete: "set null",
    }),
    reason: text("reason").notNull(),
    headline: text("headline"),
    whyNow: text("why_now"),
    status: text("status").notNull().default("pending"),
    croxaneActionId: uuid("croxane_action_id").references(
      () => croxaneActions.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("recommendations_for_profile_idx").on(table.forProfileId),
    uniqueIndex("recommendations_for_target_idx").on(
      table.forProfileId,
      table.targetProfileId,
    ),
  ],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    croxaneId: uuid("croxane_id").references(() => croxanes.id, {
      onDelete: "set null",
    }),
    taskType: text("task_type").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("ai_usage_profile_created_idx").on(table.profileId, table.createdAt)],
);

export const croxaneMeetings = pgTable(
  "croxane_meetings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recommendationId: uuid("recommendation_id")
      .notNull()
      .references(() => recommendations.id, { onDelete: "cascade" })
      .unique(),
    initiatorProfileId: uuid("initiator_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    targetProfileId: uuid("target_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    initiatorCroxaneId: uuid("initiator_croxane_id")
      .notNull()
      .references(() => croxanes.id, { onDelete: "cascade" }),
    targetCroxaneId: uuid("target_croxane_id")
      .notNull()
      .references(() => croxanes.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("running"),
    mutualInterest: boolean("mutual_interest"),
    score: text("score"),
    humanSummary: text("human_summary"),
    collaborationAngles: jsonb("collaboration_angles").$type<string[]>(),
    transcript: jsonb("transcript").$type<
      Array<{ role: string; content: Record<string, unknown> }>
    >(),
    model: text("model"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("croxane_meetings_initiator_idx").on(table.initiatorProfileId),
    index("croxane_meetings_target_idx").on(table.targetProfileId),
  ],
);

export type PostEmbedding = typeof postEmbeddings.$inferSelect;
export type PersonaEmbedding = typeof personaEmbeddings.$inferSelect;
export type DiscoveryCandidate = typeof discoveryCandidates.$inferSelect;
export type CroxaneAction = typeof croxaneActions.$inferSelect;
export type Recommendation = typeof recommendations.$inferSelect;
export type AiUsage = typeof aiUsage.$inferSelect;
export type CroxaneMeeting = typeof croxaneMeetings.$inferSelect;

export const creditWallets = pgTable("credit_wallets", {
  profileId: uuid("profile_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  balance: integer("balance").notNull().default(0),
  lastDailyGrantOn: date("last_daily_grant_on"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const creditLedger = pgTable(
  "credit_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    reason: text("reason").notNull(),
    refType: text("ref_type"),
    refId: text("ref_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("credit_ledger_profile_created_idx").on(
      table.profileId,
      table.createdAt,
    ),
  ],
);

export type CreditWallet = typeof creditWallets.$inferSelect;
export type CreditLedgerEntry = typeof creditLedger.$inferSelect;

export const introThreads = pgTable(
  "intro_threads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    meetingId: uuid("meeting_id")
      .notNull()
      .references(() => croxaneMeetings.id, { onDelete: "cascade" })
      .unique(),
    profileAId: uuid("profile_a_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    profileBId: uuid("profile_b_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("intro_threads_profile_a_idx").on(table.profileAId),
    index("intro_threads_profile_b_idx").on(table.profileBId),
    uniqueIndex("intro_threads_pair_idx").on(table.profileAId, table.profileBId),
  ],
);

export const introMessages = pgTable(
  "intro_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => introThreads.id, { onDelete: "cascade" }),
    senderProfileId: uuid("sender_profile_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    body: text("body").notNull(),
    kind: text("kind").notNull().default("human"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("intro_messages_thread_idx").on(table.threadId)],
);

export const croxaneChatMessages = pgTable(
  "croxane_chat_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    croxaneId: uuid("croxane_id")
      .notNull()
      .references(() => croxanes.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("croxane_chat_messages_profile_idx").on(
      table.profileId,
      table.createdAt,
    ),
  ],
);

export const dmThreads = pgTable(
  "dm_threads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileAId: uuid("profile_a_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    profileBId: uuid("profile_b_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("dm_threads_profile_a_idx").on(table.profileAId),
    index("dm_threads_profile_b_idx").on(table.profileBId),
    uniqueIndex("dm_threads_pair_idx").on(table.profileAId, table.profileBId),
  ],
);

export const dmMessages = pgTable(
  "dm_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => dmThreads.id, { onDelete: "cascade" }),
    senderProfileId: uuid("sender_profile_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    body: text("body").notNull(),
    kind: text("kind").notNull().default("human"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("dm_messages_thread_idx").on(table.threadId)],
);

export type IntroThread = typeof introThreads.$inferSelect;
export type IntroMessage = typeof introMessages.$inferSelect;
export type CroxaneChatMessage = typeof croxaneChatMessages.$inferSelect;
export type DmThread = typeof dmThreads.$inferSelect;
export type DmMessage = typeof dmMessages.$inferSelect;
