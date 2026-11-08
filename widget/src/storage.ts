/** localStorage can throw (Safari private mode, sandboxed iframes); the chat still works for the page view. */
export function readToken(siteKey: string): string | undefined {
  try {
    return localStorage.getItem(`livechat:${siteKey}`) ?? undefined;
  } catch {
    return undefined;
  }
}

export function writeToken(siteKey: string, token: string | null) {
  try {
    if (token) localStorage.setItem(`livechat:${siteKey}`, token);
    else localStorage.removeItem(`livechat:${siteKey}`);
  } catch {
    // ignore: storage unavailable
  }
}
