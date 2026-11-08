const svg = (cls: string, path: string) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

export const chatIcon = svg("i-chat", '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>');
export const closeIcon = svg("i-close", '<path d="M18 6 6 18M6 6l12 12"/>');
export const minimizeIcon = svg("", '<path d="M6 9l6 6 6-6"/>');
export const sendIcon = svg("", '<path d="M5 12h13M13 6l6 6-6 6"/>');
