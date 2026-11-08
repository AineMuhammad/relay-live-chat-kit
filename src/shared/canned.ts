interface CannedVariables {
  visitorName: string;
  agentName: string;
  siteName: string;
}

const VARIABLES: Record<string, keyof CannedVariables> = {
  visitor_name: "visitorName",
  agent_name: "agentName",
  site_name: "siteName",
};

/** Replaces {{visitor_name}}, {{agent_name}} and {{site_name}}; unknown placeholders are kept verbatim. */
export function expandCannedReply(body: string, vars: CannedVariables): string {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) => {
    const key = VARIABLES[name.toLowerCase()];
    return key ? vars[key] : match;
  });
}

/** Matches a composer value like "/ref" against shortcuts; returns null when the picker should stay closed. */
export function cannedQuery(composerValue: string): string | null {
  const match = /^\/([a-z0-9-]*)$/i.exec(composerValue);
  return match ? match[1].toLowerCase() : null;
}
