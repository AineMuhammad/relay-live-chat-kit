import { z } from "zod";
import { isHexColor } from "@/shared/color";
import { normalizeOriginPattern } from "@/shared/origins";

export const MAX_MESSAGE_LENGTH = 2000;

const messageBody = z
  .string()
  .trim()
  .min(1, "Message cannot be empty")
  .max(MAX_MESSAGE_LENGTH, `Messages are limited to ${MAX_MESSAGE_LENGTH} characters`);

const clientId = z.string().min(8).max(64).regex(/^[\w-]+$/, "Invalid client id");
const visitorToken = z.string().min(20).max(128);
// Shown to agents as a link, so only http(s) — never javascript: or data: URLs.
const pageUrl = z
  .string()
  .max(2000)
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "Must be an http(s) URL")
  .optional();

export const siteKeyQuery = z.object({ key: z.string().min(4).max(64) });

export const widgetSessionInput = z.object({ token: visitorToken.optional(), pageUrl });
export const widgetMessageInput = z.object({ token: visitorToken.optional(), body: messageBody, clientId, pageUrl });
export const widgetTypingInput = z.object({ token: visitorToken });
export const widgetStreamQuery = siteKeyQuery.extend({
  token: visitorToken,
  after: z.coerce.number().int().min(0).default(0),
});

export const loginInput = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const agentMessageInput = z.object({ body: messageBody, clientId });

export const conversationUpdateInput = z
  .object({
    status: z.enum(["open", "closed"]).optional(),
    assigneeId: z.string().uuid().nullable().optional(),
  })
  .refine((v) => v.status !== undefined || v.assigneeId !== undefined, "Nothing to update");

export const conversationListQuery = z.object({
  status: z.enum(["open", "closed"]).default("open"),
  assignee: z.enum(["all", "me", "unassigned"]).default("all"),
  siteId: z.string().uuid().optional(),
  q: z.string().trim().max(100).optional(),
});

const originList = z
  .array(z.string())
  .max(50)
  .transform((values, ctx) => {
    const normalized: string[] = [];
    for (const value of values.map((v) => v.trim()).filter(Boolean)) {
      const pattern = normalizeOriginPattern(value);
      if (!pattern) {
        ctx.addIssue({ code: "custom", message: `"${value}" is not a valid origin (e.g. https://example.com)` });
        return z.NEVER;
      }
      if (!normalized.includes(pattern)) normalized.push(pattern);
    }
    return normalized;
  });

export const siteInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  allowedOrigins: originList,
  color: z.string().refine(isHexColor, "Use a 6-digit hex color like #1F5E4B").default("#1F5E4B"),
  position: z.enum(["bottom-right", "bottom-left"]).default("bottom-right"),
  greeting: z.string().trim().min(1, "Greeting is required").max(280).default("Hi there! How can we help?"),
});
export const siteUpdateInput = siteInput.partial();

export const cannedReplyInput = z.object({
  shortcut: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "At least 2 characters")
    .max(32)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes"),
  title: z.string().trim().min(1, "Title is required").max(80),
  body: z.string().trim().min(1, "Reply text is required").max(MAX_MESSAGE_LENGTH),
});
export const cannedReplyUpdateInput = cannedReplyInput.partial();

export const agentCreateInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters").max(200),
  role: z.enum(["admin", "agent"]).default("agent"),
});

export const profileUpdateInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(80).optional(),
  emailNotifications: z.boolean().optional(),
});
