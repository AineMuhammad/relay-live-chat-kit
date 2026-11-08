import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { parseBody } from "@/lib/http";
import { widgetSessionInput } from "@/lib/validation";
import { listMessages } from "@/server/messages";
import { toWidgetConfig } from "@/server/sites";
import { findConversationForVisitor, findVisitor, touchVisitor } from "@/server/visitors";
import { widgetPreflight, widgetRoute } from "@/server/widget-auth";

export const OPTIONS = widgetPreflight;

/** Widget boot: returns the site's appearance and, for a returning visitor, their history. */
export const POST = widgetRoute(async (request, { site, headers }) => {
  const input = await parseBody(request, widgetSessionInput);
  const db = getDb();
  const visitor = input.token ? await findVisitor(db, site.id, input.token) : null;

  let messages: Awaited<ReturnType<typeof listMessages>> = [];
  if (visitor) {
    await touchVisitor(db, visitor.id, { pageUrl: input.pageUrl });
    const conversation = await findConversationForVisitor(db, visitor.id);
    if (conversation) messages = await listMessages(db, conversation.id);
  }

  return NextResponse.json(
    { config: toWidgetConfig(site), visitor: visitor && { name: visitor.displayName }, messages },
    { headers },
  );
});
