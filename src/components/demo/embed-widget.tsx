"use client";

import { useEffect } from "react";

/** Loads the widget exactly as a customer site would: one script tag with a data-site-key. */
export function EmbedWidget({ defaultKey }: { defaultKey: string }) {
  useEffect(() => {
    if (document.querySelector("script[data-site-key]")) return;
    const key = new URLSearchParams(location.search).get("key") ?? defaultKey;
    const script = document.createElement("script");
    script.src = "/widget.js";
    script.async = true;
    script.dataset.siteKey = key;
    document.body.append(script);
  }, [defaultKey]);
  return null;
}
