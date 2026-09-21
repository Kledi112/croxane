import {
  pgTable,
  text,
  timestamp,
  date,
  uuid,
  uniqueIndex,
  index,
  jsonb,
  integer,
  boolean,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

export const autonomyModes = ["observer", "assisted", "autonomous"] as const;
export type AutonomyMode = (typeof autonomyModes)[number];

export const croxaneStatuses = ["inactive", "active"] as const;
export type CroxaneStatus = (typeof croxaneStatuses)[number];

export const authorTypes = ["human", "croxane"] as const;
export type AuthorType = (typeof authorTypes)[number];

export const notificationTypes = [
  "recommendation",
  "identity_stale",
  "profile_view",
] as const;
export type NotificationType = (typeof notificationTypes)[number];

export const projectTypes = [
  "startup",
  "project",
  "creative_work",
  "content_series",
  "research",
  "open_source",
  "publication",
  "brand_collaboration",
  "product",
  "other",
] as const;
export type ProjectType = (typeof projectTypes)[number];

export const projectStatuses = [
  "idea",
  "building",
  "live",
  "paused",
  "shipped",
  "archived",
] as const;
export type ProjectStatus = (typeof projectStatuses)[number];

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
    croxaneId: text("croxane_id").notNull(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    bio: text("bio"),
    headline: text("headline"),
    findMeFor: text("find_me_for"),
    location: text("location"),
    avatarUrl: text("avatar_url"),
    invitedByProfileId: uuid("invited_by_profile_id").references(
      (): AnyPgColumn => profiles.id,
      { onDelete: "set null" },
    ),
    onboardingDeferredAt: timestamp("onboarding_deferred_at", {
      withTimezone: true,
    }),
    identityVerifiedAt: timestamp("identity_verified_at", {
      withTimezone: true,
    }),
    /** Remaining AI search tokens (web Search + MCP search_people). */
    searchTokens: integer("search_tokens").notNull().default(20),
    /** UTC calendar day of last daily search-token refresh. */
    searchTokensRefreshedOn: date("search_tokens_refreshed_on"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("profiles_username_idx").on(table.username),
    uniqueIndex("profiles_croxane_id_idx").on(table.croxaneId),
    index("profiles_invited_by_idx").on(table.invitedByProfileId),
  ],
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

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipientProfileId: uuid("recipient_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    actorProfileId: uuid("actor_profile_id").references(() => profiles.id, {
      onDelete: "cascade",
    }),
    actorType: text("actor_type").notNull().default("human"),
    type: text("type").notNull(),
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
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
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

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: text("type").notNull().default("project"),
    status: text("status").notNull().default("building"),
    description: text("description"),
    topics: jsonb("topics").$type<string[]>().default([]),
    lookingFor: text("looking_for"),
    privacyLevel: text("privacy_level").notNull().default("PUBLIC_SAFE"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("projects_profile_idx").on(table.profileId),
    index("projects_privacy_idx").on(table.privacyLevel),
  ],
);

/** Pending MCP write proposals awaiting human Accept/Reject in the app. */
export type PrivacyLevelValue =
  | "PUBLIC_SAFE"
  | "DISCOVERABLE"
  | "PRIVATE"
  | "UNCERTAIN";

export type McpProjectPatch = {
  title?: string;
  status?: string;
  description?: string | null;
  lookingFor?: string | null;
  privacyLevel?: PrivacyLevelValue;
};

export type McpProjectSnapshot = {
  title: string;
  status: string;
  description: string | null;
  lookingFor: string | null;
  privacyLevel: string;
  type?: string;
};

export type McpProjectCreateFields = {
  title: string;
  type?: string;
  status?: string;
  description?: string | null;
  lookingFor?: string | null;
  privacyLevel?: PrivacyLevelValue;
};

export type McpProfilePatch = {
  headline?: string | null;
  findMeFor?: string | null;
  location?: string | null;
};

export type McpPersonaItemCreate = {
  category: string;
  content: string;
  status?: string;
  importance?: number;
  confidence?: number;
  privacyLevel?: PrivacyLevelValue;
  socialRelevance?: number;
};

export type McpPersonaItemUpdate = {
  content?: string;
  status?: string;
  importance?: number;
  confidence?: number;
  privacyLevel?: PrivacyLevelValue;
  socialRelevance?: number;
  category?: string;
};

export type McpCroxaneUpdateOp =
  | { op: "profile"; patch: McpProfilePatch }
  | { op: "project_create"; project: McpProjectCreateFields }
  | { op: "project_update"; projectId: string; patch: McpProjectPatch }
  | { op: "project_archive"; projectId: string }
  | { op: "persona_item_create"; item: McpPersonaItemCreate }
  | {
      op: "persona_item_update";
      itemId: string;
      patch: McpPersonaItemUpdate;
    }
  | { op: "persona_item_delete"; itemId: string };

export type McpProjectUpdatePayload = {
  projectId: string;
  patch: McpProjectPatch;
  before: McpProjectSnapshot;
  note?: string;
};

export type McpProjectCreatePayload = {
  project: McpProjectCreateFields;
  note?: string;
};

export type McpProjectArchivePayload = {
  projectId: string;
  before: { title: string; status: string };
  note?: string;
};

export type McpProfileUpdatePayload = {
  patch: McpProfilePatch;
  before: {
    headline: string | null;
    findMeFor: string | null;
    location: string | null;
  };
  note?: string;
};

export type McpPassportImportPayload = {
  passportRaw: string;
  sourceAi?: string;
  note?: string;
};

export type McpCroxaneUpdatePayload = {
  summary?: string;
  ops: McpCroxaneUpdateOp[];
  note?: string;
};

export type McpProposalPayload =
  | McpProjectUpdatePayload
  | McpProjectCreatePayload
  | McpProjectArchivePayload
  | McpProfileUpdatePayload
  | McpPassportImportPayload
  | McpCroxaneUpdatePayload;

export const mcpProposals = pgTable(
  "mcp_proposals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("project_update"),
    payload: jsonb("payload").$type<McpProposalPayload>().notNull(),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("mcp_proposals_profile_status_idx").on(table.profileId, table.status),
  ],
);

/** Per-user MCP API keys. Secret is shown once; only tokenHash is stored. */
export const mcpApiKeys = pgTable(
  "mcp_api_keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    tokenPrefix: text("token_prefix").notNull(),
    tokenHash: text("token_hash").notNull(),
    scopes: jsonb("scopes")
      .$type<string[]>()
      .notNull()
      .default(["search", "write:propose"]),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("mcp_api_keys_token_hash_idx").on(table.tokenHash),
    index("mcp_api_keys_profile_idx").on(table.profileId),
  ],
);

/** Bidirectional connection requests between profiles. */
export const networkConnections = pgTable(
  "network_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requesterProfileId: uuid("requester_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    recipientProfileId: uuid("recipient_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("network_connections_pair_idx").on(
      table.requesterProfileId,
      table.recipientProfileId,
    ),
    index("network_connections_recipient_status_idx").on(
      table.recipientProfileId,
      table.status,
    ),
    index("network_connections_requester_status_idx").on(
      table.requesterProfileId,
      table.status,
    ),
  ],
);

/** Saved people or projects kept in the user's Network without connecting. */
export const networkSaves = pgTable(
  "network_saves",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    targetProfileId: uuid("target_profile_id").references(() => profiles.id, {
      onDelete: "cascade",
    }),
    targetProjectId: uuid("target_project_id").references(() => projects.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("network_saves_profile_idx").on(table.profileId),
    uniqueIndex("network_saves_profile_person_idx").on(
      table.profileId,
      table.targetProfileId,
    ),
    uniqueIndex("network_saves_profile_project_idx").on(
      table.profileId,
      table.targetProjectId,
    ),
  ],
);

export type User = typeof users.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Croxane = typeof croxanes.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type ActivityEvent = typeof activityEvents.$inferSelect;
export type Persona = typeof personas.$inferSelect;
export type PersonaItem = typeof personaItems.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type McpProposal = typeof mcpProposals.$inferSelect;
export type McpApiKey = typeof mcpApiKeys.$inferSelect;
export type NetworkConnection = typeof networkConnections.$inferSelect;
export type NetworkSave = typeof networkSaves.$inferSelect;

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
    reason: text("reason").notNull(),
    headline: text("headline"),
    whyNow: text("why_now"),
    status: text("status").notNull().default("pending"),
    query: text("query"),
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
  (table) => [
    index("ai_usage_profile_created_idx").on(table.profileId, table.createdAt),
  ],
);

export const searchTokenLedger = pgTable(
  "search_token_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    reason: text("reason").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("search_token_ledger_profile_created_idx").on(
      table.profileId,
      table.createdAt,
    ),
  ],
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

export const inviteCodes = pgTable(
  "invite_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    createdByProfileId: uuid("created_by_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    maxUses: integer("max_uses").notNull().default(1),
    useCount: integer("use_count").notNull().default(0),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("invite_codes_code_idx").on(table.code),
    index("invite_codes_creator_idx").on(table.createdByProfileId),
  ],
);

export const blocks = pgTable(
  "blocks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    blockerProfileId: uuid("blocker_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    blockedProfileId: uuid("blocked_profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("blocks_pair_idx").on(
      table.blockerProfileId,
      table.blockedProfileId,
    ),
    index("blocks_blocker_idx").on(table.blockerProfileId),
    index("blocks_blocked_idx").on(table.blockedProfileId),
  ],
);

export type PersonaEmbedding = typeof personaEmbeddings.$inferSelect;
export type DiscoveryCandidate = typeof discoveryCandidates.$inferSelect;
export type Recommendation = typeof recommendations.$inferSelect;
export type AiUsage = typeof aiUsage.$inferSelect;
export type SearchTokenLedger = typeof searchTokenLedger.$inferSelect;
export type CroxaneChatMessage = typeof croxaneChatMessages.$inferSelect;
export type InviteCode = typeof inviteCodes.$inferSelect;
export type Block = typeof blocks.$inferSelect;
