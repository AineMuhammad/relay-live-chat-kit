import { after, NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { sendEmail } from "@/lib/email";
import { parseBody } from "@/lib/http";
import { realtime } from "@/lib/realtime/bus";
import { widgetMessageInput } from "@/lib/validation";
import { appendMessage } from "@/server/messages";
import { notifyOfflineAgents } from "@/server/notifications";
import { createVisitor, findVisitor, getOrCreateConversation, touchVisitor } from "@/server/visitors";
import { widgetPreflight, widgetRoute } from "@/server/widget-auth";

export const OPTIONS = widgetPreflight;

/** A visitor's first message creates their anonymous identity; the token is returned for later requests. */
export const POST = widgetRoute(async (request, { site, headers }) => {
  const input = await parseBody(request, widgetMessageInput);
  const db = getDb();
  const meta = { pageUrl: input.pageUrl, userAgent: request.headers.get("user-agent") };

  let token = input.token;
  let visitor = token ? await findVisitor(db, site.id, token) : null;
  if (visitor) {
    await touchVisitor(db, visitor.id, meta);
  } else {
    ({ visitor, token } = await createVisitor(db, site.id, meta));
  }

  const { conversation } = await getOrCreateConversation(db, visitor);
  const result = await appendMessage(db, {
    conversationId: conversation.id,
    author: "visitor",
    body: input.body,
    clientId: input.clientId,
  });

  if (result.created) {
    await realtime().publish({
      type: "message",
      conversationId: conversation.id,
      visitorId: visitor.id,
      seq: result.message.seq,
    });
    after(() => notifyOfflineAgents(db, conversation.id, sendEmail).catch((e) => console.error("[notify]", e)));
  }

  return NextResponse.json({ token, message: result.message }, { status: result.created ? 201 : 200, headers });
});
