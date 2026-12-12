import type { StreamHandlers } from './backend';
import { streamMessageSchema } from './schemas';

const MIN_DELAY_MS = 500;
const MAX_DELAY_MS = 15_000;

/** Exponential backoff with jitter, so that many screens do not reconnect at the same instant. */
export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(MAX_DELAY_MS, MIN_DELAY_MS * 2 ** attempt);
  return Math.round(base / 2 + random() * (base / 2));
}

/**
 * A WebSocket that reconnects by itself. Messages that do not match the contract are dropped with a
 * console warning instead of breaking the screen.
 */
export function openLiveSocket(url: string, { onMessage, onStatus }: StreamHandlers): () => void {
  let socket: WebSocket | undefined;
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const connect = () => {
    onStatus(attempt === 0 ? 'connecting' : 'reconnecting');
    socket = new WebSocket(url);
    socket.onopen = () => {
      attempt = 0;
      onStatus('online');
    };
    socket.onmessage = (event) => {
      const parsed = streamMessageSchema.safeParse(JSON.parse(String(event.data)));
      if (parsed.success) onMessage(parsed.data);
      else console.warn('Unexpected stream message', parsed.error.issues);
    };
    socket.onclose = () => {
      if (closed) return;
      onStatus('reconnecting');
      timer = setTimeout(connect, reconnectDelay(attempt++));
    };
  };

  connect();
  return () => {
    closed = true;
    clearTimeout(timer);
    socket?.close();
  };
}
