import { EventEmitter } from "node:events";

/*
 * In-process pub/sub used by the Server-Sent Events streams.
 * "kitchen" receives every order change; "order:<token>" only that order's.
 * Kept on globalThis so it survives hot reloads in development.
 */

export interface OrderEvent {
  type: "created" | "status" | "menu";
  orderId?: number;
  token?: string;
  status?: string;
}

const g = globalThis as unknown as { maidaBus?: EventEmitter };
export const bus: EventEmitter = g.maidaBus ?? (g.maidaBus = new EventEmitter());
bus.setMaxListeners(200);

export function publish(event: OrderEvent): void {
  bus.emit("kitchen", event);
  if (event.type === "menu") bus.emit("menu", event);
  if (event.token) bus.emit(`order:${event.token}`, event);
}

/** Builds an SSE Response that forwards events from one channel until the client disconnects. */
export function sseResponse(channel: string, signal: AbortSignal): Response {
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      const onEvent = (e: OrderEvent) => send(e);
      bus.on(channel, onEvent);
      send({ type: "hello" });
      const ping = setInterval(() => controller.enqueue(encoder.encode(": ping\n\n")), 20000);
      cleanup = () => {
        clearInterval(ping);
        bus.off(channel, onEvent);
        try { controller.close(); } catch { /* already closed */ }
      };
      signal.addEventListener("abort", cleanup);
    },
    cancel() { cleanup(); },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
