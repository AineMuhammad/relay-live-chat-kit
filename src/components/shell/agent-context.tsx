"use client";

import { createContext, useContext } from "react";
import type { PublicAgent } from "@/lib/client/types";

export const AgentContext = createContext<PublicAgent | null>(null);

export function useMe(): PublicAgent {
  const agent = useContext(AgentContext);
  if (!agent) throw new Error("useMe must be used inside the dashboard shell");
  return agent;
}
