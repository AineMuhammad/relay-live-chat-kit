import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const agentRole = pgEnum("agent_role", ["admin", "agent"]);
export const widgetPosition = pgEnum("widget_position", ["bottom-right", "bottom-left"]);
export const conversationStatus = pgEnum("conversation_status", ["open", "closed"]);
export const messageAuthor = pgEnum("message_author", ["visitor", "agent", "system"]);

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const agents = pgTable("agents", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: agentRole("role").notNull().default("agent"),
  emailNotifications: boolean("email_notifications").notNull().default(true),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const sites = pgTable("sites", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  publicKey: text("public_key").notNull().unique(),
  allowedOrigins: text("allowed_origins").array().notNull().default(sql`'{}'::text[]`),
  color: text("color").notNull().default("#1F5E4B"),
  position: widgetPosition("position").notNull().default("bottom-right"),
  greeting: text("greeting").notNull().default("Hi there! How can we help?"),
  createdAt: createdAt(),
});

export const visitors = pgTable("visitors", {
  id: uuid("id").primaryKey().defaultRandom(),
  siteId: uuid("site_id")
    .notNull()
    .references(() => sites.id, { onDelete: "cascade" }),
  // Only a SHA-256 of the visitor token is stored; the raw token lives in the visitor's browser.
  tokenHash: text("token_hash").notNull().unique(),
  displayName: text("display_name").notNull(),
  lastPageUrl: text("last_page_url"),
  userAgent: text("user_agent"),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: createdAt(),
});

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    visitorId: uuid("visitor_id")
      .notNull()
      .unique()
      .references(() => visitors.id, { onDelete: "cascade" }),
    status: conversationStatus("status").notNull().default("open"),
    assigneeId: uuid("assignee_id").references(() => agents.id, { onDelete: "set null" }),
    // Monotonic per-conversation counter; the row lock taken while bumping it serialises writers.
    lastSeq: integer("last_seq").notNull().default(0),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
    lastMessagePreview: text("last_message_preview").notNull().default(""),
    unreadCount: integer("unread_count").notNull().default(0),
    lastNotifiedAt: timestamp("last_notified_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("conversations_status_last_message_idx").on(t.status, t.lastMessageAt),
    index("conversations_assignee_idx").on(t.assigneeId),
    index("conversations_site_idx").on(t.siteId),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    author: messageAuthor("author").notNull(),
    agentId: uuid("agent_id").references(() => agents.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    // Client-generated id so retried sends are idempotent.
    clientId: text("client_id"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("messages_conversation_seq_idx").on(t.conversationId, t.seq),
    uniqueIndex("messages_conversation_client_idx").on(t.conversationId, t.clientId),
  ],
);

export const cannedReplies = pgTable("canned_replies", {
  id: uuid("id").primaryKey().defaultRandom(),
  shortcut: text("shortcut").notNull().unique(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Agent = typeof agents.$inferSelect;
export type Site = typeof sites.$inferSelect;
export type Visitor = typeof visitors.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type CannedReply = typeof cannedReplies.$inferSelect;
