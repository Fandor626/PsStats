import { enqueue, markFailed, parseQueue, removeFromQueue, type QueuedSession } from "@/domain/queue";

const KEY = "psstats-session-queue";
const EVENT = "psstats-queue-changed";

function read(): QueuedSession[] {
  try {
    return parseQueue(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

function write(list: QueuedSession[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* сховище недоступне: нічого не поробиш */
  }
}

export const queueList = read;
export const queueAdd = (item: QueuedSession) => write(enqueue(read(), item));
export const queueRemove = (clientId: string) => write(removeFromQueue(read(), clientId));
export const queueMarkFailed = (clientId: string) => write(markFailed(read(), clientId));
export const queueSubscribe = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
};
