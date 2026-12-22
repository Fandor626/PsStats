"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { createGame } from "@/features/games/actions";
import { importFromUrl, loadGame, searchGames, type GameHit } from "@/features/games/metadata-actions";
import { Cover } from "@/features/games/Cover";
import { resizeImage } from "@/features/games/image";
import { emptyPrefill, type Prefill } from "@/features/games/types";
import { uk } from "@/i18n/uk";

type Step = "search" | "results" | "review";

export function NewGameForm() {
  const [step, setStep] = useState<Step>("search");
  const [prefill, setPrefill] = useState<Prefill>(emptyPrefill);
  const [hits, setHits] = useState<GameHit[]>([]);
  const [query, setQuery] = useState("");
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();

  function toReview(p: Prefill) {
    setPrefill(p);
    setMessage(null);
    setStep("review");
  }

  if (step === "review") {
    return <ReviewStep key={prefill.sourceUrl ?? prefill.title ?? "manual"} prefill={prefill} onBack={() => setStep("search")} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setMessage(null);
          startBusy(async () => {
            const res = await searchGames(query);
            if ("error" in res) return setMessage(res.error);
            setHits(res.hits);
            if (res.hits.length === 0) setMessage(uk.newGame.notFound);
            setStep("results");
          });
        }}
      >
        <label className="label" htmlFor="q">{uk.newGame.name}</label>
        <div className="flex gap-2">
          <input id="q" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={100} className="field" autoFocus />
          <button className="btn btn-primary" disabled={busy || !query.trim()}>
            {busy ? uk.newGame.finding : uk.newGame.findName}
          </button>
        </div>
      </form>

      {step === "results" && (
        <section className="flex flex-col gap-2" aria-live="polite">
          {hits.length > 0 && <h2 className="text-xl font-semibold">{uk.newGame.results}</h2>}
          <ul className="flex flex-col gap-2">
            {hits.map((h) => (
              <li key={h.ref}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    startBusy(async () => {
                      const res = await loadGame(h.ref);
                      if ("error" in res) return setMessage(res.error);
                      toReview(res.prefill);
                    })
                  }
                  className="flex w-full items-center gap-3 rounded-card bg-surface p-2 text-left"
                >
                  <Cover title={h.name} url={h.cover} className="size-16 shrink-0 rounded-field" />
                  <span className="min-w-0">
                    <span className="block font-semibold">{h.name}</span>
                    <span className="block text-sm text-muted">
                      {[h.year, h.platforms.join(", "), h.source === "steam" ? "Steam" : null].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(" · ")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {busy && <p className="text-muted">{uk.newGame.loading}</p>}
        </section>
      )}

      {message && <p role="alert" className="text-warn">{message}</p>}

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setMessage(null);
          startBusy(async () => {
            const res = await importFromUrl(url);
            if ("error" in res) return setMessage(res.error);
            toReview(res.prefill);
          });
        }}
      >
        <label className="label" htmlFor="url">{uk.newGame.urlLabel}</label>
        <input id="url" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={uk.newGame.urlPlaceholder} className="field" />
        <button className="btn self-start" disabled={busy || !url.trim()}>{uk.newGame.urlImport}</button>
      </form>

      <button type="button" className="btn self-start" onClick={() => toReview({ ...emptyPrefill, title: query.trim() })}>
        {step === "results" ? uk.newGame.noneOfThese : uk.newGame.manual}
      </button>
    </div>
  );
}

function SourceBadge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "warn" }) {
  return (
    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${tone === "warn" ? "bg-warn/20 text-warn" : "bg-surface-2 text-muted"}`}>
      {children}
    </span>
  );
}

function ReviewStep({ prefill, onBack }: { prefill: Prefill; onBack: () => void }) {
  const [state, formAction, pending] = useActionState(createGame, undefined);
  const [title, setTitle] = useState(prefill.title);
  const [developer, setDeveloper] = useState(prefill.developer);
  const [publisher, setPublisher] = useState(prefill.publisher);
  const [description, setDescription] = useState(prefill.description);
  const [hours, setHours] = useState(prefill.storyHours);
  const [preview, setPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const blob = useRef<Blob | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    try {
      const resized = await resizeImage(file);
      blob.current = resized;
      setPreview(URL.createObjectURL(resized));
    } catch {
      setPhotoError(uk.newGame.photoInvalid);
    }
  }

  const sourceName = prefill.source === "rawg" ? uk.newGame.sourceRawg : prefill.source === "url" ? uk.newGame.sourceUrl : uk.newGame.sourceManual;
  const hoursEdited = hours !== prefill.storyHours;
  const hoursBadge =
    hours === "" ? null : hoursEdited || !prefill.storyHoursSource ? (
      <SourceBadge>{prefill.source === "manual" || hoursEdited ? uk.newGame.sourceManual : sourceName}</SourceBadge>
    ) : (
      <SourceBadge tone="warn">{uk.newGame.aiEstimate}</SourceBadge>
    );
  const aiHint =
    prefill.source === "rawg" && hours === "" && prefill.aiStatus && prefill.aiStatus !== "ok" && prefill.aiStatus !== "cached"
      ? uk.newGame.aiHint[prefill.aiStatus]
      : null;

  return (
    <form
      action={(fd) => {
        if (blob.current) fd.set("cover", blob.current, "cover.jpg");
        fd.set("prefill", JSON.stringify(prefill));
        formAction(fd);
      }}
      className="flex flex-col gap-4 md:grid md:grid-cols-[11rem_minmax(0,1fr)] md:gap-x-8 md:gap-y-4"
    >
      <button type="button" className="min-h-11 self-start text-accent md:col-span-2" onClick={onBack}>← {uk.newGame.back}</button>

      <div className="flex items-center gap-4 md:sticky md:top-6 md:flex-col md:items-stretch md:self-start">
        <Cover title={title || "?"} url={preview ?? prefill.coverUrl} className="aspect-[3/4] w-28 shrink-0 rounded-card" />
        <label className="btn cursor-pointer">
          {preview ? uk.newGame.replacePhoto : uk.newGame.uploadPhoto}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => onPick(e.target.files?.[0])} />
        </label>
      </div>
      <div className="flex flex-col gap-4">
      {photoError && <p role="alert" className="text-danger">{photoError}</p>}

      <div>
        <label className="label" htmlFor="title">{uk.newGame.name}</label>
        <input id="title" name="title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className="field" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="developer">{uk.newGame.developer}</label>
        <input id="developer" name="developer" maxLength={200} value={developer} onChange={(e) => setDeveloper(e.target.value)} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="publisher">{uk.newGame.publisher}</label>
        <input id="publisher" name="publisher" maxLength={200} value={publisher} onChange={(e) => setPublisher(e.target.value)} className="field" />
      </div>
      </div>
      <div>
        <label className="label" htmlFor="storyHours">{uk.newGame.storyHours}{hoursBadge}</label>
        <input id="storyHours" name="storyHours" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} className="field num" />
        {aiHint && <p className="mt-1 text-sm text-warn">{aiHint}</p>}
        {prefill.rawgPlaytime != null && <p className="mt-1 text-sm text-muted">{uk.newGame.rawgPlaytime(prefill.rawgPlaytime)}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="price">{uk.price.label}</label>
          <input id="price" name="price" inputMode="decimal" placeholder={uk.price.placeholder} className="field num" />
        </div>
        <div>
          <label className="label" htmlFor="platform">{uk.platform.label}</label>
          <select id="platform" name="platform" className="field" defaultValue="ps4">
            {(["ps4", "ps5", "pc", "switch", "xbox", "other"] as const).map((p) => <option key={p} value={p}>{uk.platform[p]}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="shelf">{uk.shelf.label}</label>
          <select id="shelf" name="shelf" className="field" defaultValue="library">
            <option value="library">{uk.shelf.library}</option>
            <option value="backlog">{uk.shelf.backlog}</option>
            <option value="wishlist">{uk.shelf.wishlist}</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">{uk.newGame.description}</label>
        <textarea id="description" name="description" rows={5} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} className="field" />
      </div>

      <p className="text-sm text-muted">
        {uk.newGame.sourceLabel}: {sourceName}
        {prefill.source === "rawg" && prefill.sourceUrl && (
          <>
            {" · "}
            <a href={prefill.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-accent underline">
              {uk.newGame.rawgAttribution}
            </a>
          </>
        )}
      </p>
      {state?.error && <p role="alert" className="text-danger">{state.error}</p>}
      <button className="btn btn-primary sticky bottom-16 z-10 shadow-lg lg:static lg:self-start lg:shadow-none" disabled={pending} aria-busy={pending}>
        {pending ? uk.newGame.saving : uk.newGame.save}
      </button>
      </div>
    </form>
  );
}
