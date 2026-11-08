export interface SseFrame {
  event?: string;
  data?: unknown;
  id?: string | number;
  retry?: number;
}

export function formatSse(frame: SseFrame): string {
  let out = "";
  if (frame.id !== undefined) out += `id: ${frame.id}\n`;
  if (frame.event) out += `event: ${frame.event}\n`;
  if (frame.retry !== undefined) out += `retry: ${frame.retry}\n`;
  if (frame.data !== undefined) {
    const text = typeof frame.data === "string" ? frame.data : JSON.stringify(frame.data);
    for (const line of text.split("\n")) out += `data: ${line}\n`;
  }
  return `${out}\n`;
}

export interface SseChannel {
  send(frame: SseFrame): void;
  readonly signal: AbortSignal;
}

interface SseOptions {
  headers?: Record<string, string>;
  heartbeatMs?: number;
  /** Streams are closed before the platform's function timeout; EventSource reconnects with Last-Event-ID. */
  maxDurationMs?: number;
}

type Cleanup = () => void;

export function sseResponse(
  request: Request,
  setup: (channel: SseChannel) => Promise<Cleanup | void> | Cleanup | void,
  { headers = {}, heartbeatMs = 15_000, maxDurationMs = 270_000 }: SseOptions = {},
): Response {
  const encoder = new TextEncoder();
  const abort = new AbortController();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const write = (text: string) => {
        if (abort.signal.aborted) return;
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          abort.abort();
        }
      };
      const channel: SseChannel = { send: (frame) => write(formatSse(frame)), signal: abort.signal };

      write(formatSse({ retry: 2000 }));
      const heartbeat = setInterval(() => write(": ping\n\n"), heartbeatMs);
      const deadline = setTimeout(() => abort.abort(), maxDurationMs);
      const onClientGone = () => abort.abort();
      request.signal.addEventListener("abort", onClientGone);

      let cleanup: Cleanup | void = undefined;
      abort.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        clearTimeout(deadline);
        request.signal.removeEventListener("abort", onClientGone);
        cleanup?.();
        try {
          controller.close();
        } catch {
          // already closed by the runtime
        }
      });

      try {
        cleanup = await setup(channel);
        if (abort.signal.aborted) cleanup?.();
      } catch (error) {
        console.error("[sse] setup failed", error);
        abort.abort();
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      ...headers,
    },
  });
}
