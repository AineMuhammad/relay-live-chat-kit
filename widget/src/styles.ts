/**
 * Every rule lives inside the shadow root. `:host { all: initial !important }` stops inherited
 * properties (font, color, line-height…) flowing in from the page, and !important declarations in
 * the shadow context beat even !important rules on the host page. Units are px, never rem, so a
 * hostile `html { font-size }` cannot rescale the widget.
 */
export const styles = `
:host {
  all: initial !important;
  display: block !important;
  position: fixed !important;
  inset: auto !important;
  width: 0 !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  opacity: 1 !important;
  visibility: visible !important;
  transform: none !important;
  filter: none !important;
  z-index: 2147483000 !important;
  pointer-events: none !important;
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
[hidden] { display: none !important; }
.root {
  --lc-ink: #14201B;
  --lc-muted: #5B6660;
  --lc-surface: #FFFFFF;
  --lc-soft: #F4F2EC;
  --lc-line: #E4DFD4;
  --lc-danger: #B3261E;
  position: fixed; bottom: 20px; right: 20px; left: auto;
  display: flex; flex-direction: column; align-items: flex-end; gap: 14px;
  font: 400 14px/1.45 ui-sans-serif, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  color: var(--lc-ink); letter-spacing: normal; text-align: left; text-transform: none;
  -webkit-font-smoothing: antialiased; pointer-events: none;
}
.root[data-position="bottom-left"] { right: auto; left: 20px; align-items: flex-start; }
.root > * { pointer-events: auto; }
button, textarea { font: inherit; color: inherit; background: none; border: 0; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--lc-brand); outline-offset: 2px; }

.launcher {
  position: relative; width: 58px; height: 58px; border-radius: 50%;
  display: grid; place-items: center;
  background: var(--lc-brand); color: var(--lc-on-brand);
  box-shadow: 0 10px 30px -8px rgba(20, 32, 27, .45), 0 2px 6px rgba(20, 32, 27, .18);
  transition: transform .18s ease, box-shadow .18s ease;
}
.launcher:hover { transform: translateY(-2px) scale(1.03); }
.launcher svg { width: 26px; height: 26px; transition: transform .2s ease, opacity .2s ease; }
.launcher .i-close { position: absolute; opacity: 0; transform: rotate(-45deg); }
.root[data-open="true"] .launcher .i-chat { opacity: 0; transform: rotate(45deg); }
.root[data-open="true"] .launcher .i-close { opacity: 1; transform: none; }
.badge {
  position: absolute; top: -2px; right: -2px; min-width: 20px; height: 20px; padding: 0 6px;
  border-radius: 10px; background: #E9A23B; color: #14201B; border: 2px solid #fff;
  font-size: 11px; font-weight: 700; line-height: 16px; text-align: center;
}

.panel {
  width: 376px; height: min(600px, calc(100vh - 110px));
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--lc-surface); border: 1px solid var(--lc-line); border-radius: 18px;
  box-shadow: 0 24px 60px -18px rgba(20, 32, 27, .38), 0 4px 14px rgba(20, 32, 27, .08);
  transform-origin: bottom right; animation: lc-in .2s ease-out;
}
.root[data-position="bottom-left"] .panel { transform-origin: bottom left; }
@keyframes lc-in { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }

.header {
  display: flex; align-items: center; gap: 12px; padding: 16px 14px 16px 18px;
  background: var(--lc-brand); color: var(--lc-on-brand);
}
.avatar {
  width: 38px; height: 38px; border-radius: 12px; flex: none; display: grid; place-items: center;
  background: rgba(255,255,255,.18); font-weight: 700; font-size: 16px;
}
.heading { flex: 1; min-width: 0; }
.title { font-size: 15px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.subtitle { display: flex; align-items: center; gap: 6px; font-size: 12px; opacity: .85; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: #7DDBA3; box-shadow: 0 0 0 2px rgba(125,219,163,.3); }
.icon-btn { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; color: inherit; }
.icon-btn:hover { background: rgba(255,255,255,.14); }
.icon-btn svg { width: 18px; height: 18px; }

.messages {
  flex: 1; overflow-y: auto; padding: 18px 16px 8px; display: flex; flex-direction: column; gap: 6px;
  background: var(--lc-soft); scroll-behavior: smooth; overscroll-behavior: contain;
}
.row { display: flex; flex-direction: column; max-width: 82%; }
.row.agent { align-self: flex-start; }
.row.visitor { align-self: flex-end; align-items: flex-end; }
.row + .row.agent:not(.cont), .row + .row.visitor:not(.cont) { margin-top: 8px; }
.name { font-size: 11px; font-weight: 600; color: var(--lc-muted); margin: 0 4px 3px; }
.bubble {
  padding: 9px 13px; border-radius: 16px; font-size: 14px; line-height: 1.45;
  white-space: pre-wrap; overflow-wrap: anywhere; word-break: normal;
}
.agent .bubble { background: var(--lc-surface); color: var(--lc-ink); border: 1px solid var(--lc-line); border-bottom-left-radius: 6px; }
.visitor .bubble { background: var(--lc-brand); color: var(--lc-on-brand); border-bottom-right-radius: 6px; }
.meta { font-size: 11px; color: var(--lc-muted); margin: 3px 6px 0; }
.meta.failed { color: var(--lc-danger); }
.meta button { color: var(--lc-danger); text-decoration: underline; font-size: 11px; font-weight: 600; }
.pending .bubble { opacity: .7; }
.system { align-self: center; font-size: 12px; color: var(--lc-muted); padding: 6px 10px; text-align: center; }

.typing { display: flex; align-items: center; gap: 8px; padding: 2px 18px 8px; background: var(--lc-soft); font-size: 12px; color: var(--lc-muted); }
.dots { display: inline-flex; gap: 3px; padding: 8px 10px; background: var(--lc-surface); border: 1px solid var(--lc-line); border-radius: 12px; }
.dots i { width: 5px; height: 5px; border-radius: 50%; background: var(--lc-muted); animation: lc-blink 1.2s infinite ease-in-out; }
.dots i:nth-child(2) { animation-delay: .15s; } .dots i:nth-child(3) { animation-delay: .3s; }
@keyframes lc-blink { 0%, 60%, 100% { opacity: .3; transform: none; } 30% { opacity: 1; transform: translateY(-2px); } }

.notice { margin: auto; padding: 24px; text-align: center; color: var(--lc-muted); font-size: 13px; display: grid; gap: 10px; justify-items: center; }
.notice button { color: var(--lc-brand); font-weight: 600; text-decoration: underline; }

.composer { display: flex; align-items: flex-end; gap: 8px; padding: 12px; border-top: 1px solid var(--lc-line); background: var(--lc-surface); }
.input {
  flex: 1; min-height: 42px; max-height: 120px; resize: none; padding: 10px 14px;
  border: 1px solid var(--lc-line); border-radius: 12px; background: var(--lc-surface);
  font-size: 14px; line-height: 20px; color: var(--lc-ink); outline: none;
}
.input::placeholder { color: #7D8781; }
.input:focus { border-color: var(--lc-brand); box-shadow: 0 0 0 3px color-mix(in srgb, var(--lc-brand) 18%, transparent); }
.send {
  width: 42px; height: 42px; flex: none; border-radius: 12px; display: grid; place-items: center;
  background: var(--lc-brand); color: var(--lc-on-brand); transition: opacity .15s ease;
}
.send:disabled { opacity: .45; cursor: default; }
.send svg { width: 18px; height: 18px; }
.foot { padding: 0 12px 10px; background: var(--lc-surface); font-size: 11px; color: #6F7973; text-align: center; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (max-width: 480px) {
  .root, .root[data-position="bottom-left"] { bottom: 16px; right: 16px; left: auto; }
  .root[data-position="bottom-left"] { left: 16px; right: auto; }
  .root[data-open="true"] { inset: 0; gap: 0; }
  .root[data-open="true"] .launcher { display: none; }
  .panel { position: fixed; inset: 0; width: 100%; height: 100%; border-radius: 0; border: 0; }
}
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
`;
