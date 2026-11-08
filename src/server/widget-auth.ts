import { getDb } from "@/db/client";
import type { Site } from "@/db/schema";
import { corsHeaders, requestOrigin } from "@/lib/cors";
import { errorResponse, forbidden, notFound, parseWith } from "@/lib/http";
import { siteKeyQuery } from "@/lib/validation";
import { isOriginAllowed } from "@/shared/origins";
import { findSiteByKey } from "./sites";

interface WidgetContext {
  site: Site;
  origin: string;
  headers: Record<string, string>;
}

/** Every widget endpoint goes through here: the site key must exist and the caller's origin must be allowed. */
async function authorizeWidgetRequest(request: Request): Promise<WidgetContext> {
  const { key } = parseWith(siteKeyQuery, Object.fromEntries(new URL(request.url).searchParams));
  const site = await findSiteByKey(getDb(), key);
  if (!site) throw notFound("Unknown site key");
  const origin = requestOrigin(request);
  if (!origin || !isOriginAllowed(origin, site.allowedOrigins)) {
    throw forbidden(`Origin ${origin ?? "(none)"} is not allowed for this site`);
  }
  return { site, origin, headers: corsHeaders(origin) };
}

/**
 * Widget route wrapper. Errors are returned *without* CORS headers on purpose:
 * a page on a disallowed origin cannot read anything back.
 */
export function widgetRoute(handler: (request: Request, ctx: WidgetContext) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    let ctx: WidgetContext | undefined;
    try {
      ctx = await authorizeWidgetRequest(request);
      return await handler(request, ctx);
    } catch (error) {
      return errorResponse(error, ctx?.headers);
    }
  };
}

export const widgetPreflight = widgetRoute(async (_request, ctx) => new Response(null, { status: 204, headers: ctx.headers }));
