"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isNetworkError } from "@/domain/queue";
import { createSession, type SessionInput } from "@/features/sessions/actions";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { queueList, queueMarkFailed, queueRemove, queueSubscribe } from "@/features/sessions/offline-queue";
import { uk } from "@/i18n/uk";

/** Відправляє записи, збережені без мережі, коли зʼявляється звʼязок. Ідемпотентно через clientId. */
export function SyncQueue() {
  const router = useRouter();
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [sending, setSending] = useState(false);
  const busy = useRef(false);

  const refreshCounts = useCallback(() => {
    const list = queueList();
    setPending(list.filter((i) => !i.failed).length);
    setFailed(list.filter((i) => i.failed).length);
  }, []);

  const flush = useCallback(async () => {
    if (busy.current || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
    const items = queueList().filter((i) => !i.failed);
    if (items.length === 0) return;
    busy.current = true;
    setSending(true);
    let sent = 0;
    for (const item of items) {
      try {
        const r = await createSession({ ...(item.payload as SessionInput), clientId: item.clientId });
        if ("error" in r) queueMarkFailed(item.clientId);
        else {
          queueRemove(item.clientId);
          sent++;
        }
      } catch (e) {
        if (isNetworkError(e)) break; // мережі ще немає, спробуємо пізніше
        queueMarkFailed(item.clientId);
      }
    }
    busy.current = false;
    setSending(false);
    refreshCounts();
    if (sent > 0) router.refresh();
  }, [refreshCounts, router]);

  useEffect(() => {
    refreshCounts();
    void flush();
    const unsub = queueSubscribe(() => {
      refreshCounts();
      void flush();
    });
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    const t = setInterval(() => void flush(), 30000);
    return () => {
      unsub();
      window.removeEventListener("online", onOnline);
      clearInterval(t);
    };
  }, [flush, refreshCounts]);

  if (pending === 0 && failed === 0) return null;
  return (
    <div role="status" className="fixed inset-x-4 top-3 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-card bg-surface-2 p-3 text-sm shadow-lg">
      <span className={failed > 0 ? "text-warn" : ""}>
        {sending ? uk.offline.sending : failed > 0 ? uk.offline.failed(failed) : uk.offline.pending(pending)}
      </span>
      {failed > 0 && (
        <button
          className="btn min-h-11 text-sm"
          onClick={() => setConfirmDiscard(true)}
        >
          {uk.offline.discard}
        </button>
      )}
      {confirmDiscard && (
        <ConfirmDialog
          title={uk.confirm.discardQueue}
          text={uk.confirm.discardQueueText(failed)}
          confirmLabel={uk.confirm.discardQueueYes}
          onCancel={() => setConfirmDiscard(false)}
          onConfirm={() => {
            queueList().filter((i) => i.failed).forEach((i) => queueRemove(i.clientId));
            refreshCounts();
            setConfirmDiscard(false);
          }}
        />
      )}
    </div>
  );
}
