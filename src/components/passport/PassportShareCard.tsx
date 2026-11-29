"use client";

import { useEffect, useState } from "react";
import { downloadFile } from "@/lib/passport/download";
import { renderPassportShareCard, type ShareFormat } from "@/lib/passport/share-card";

type Card = { file: File; url: string; key: string };
const action = "min-h-11 rounded-full border border-border bg-background px-4 text-sm font-semibold hover:bg-muted";

export default function PassportShareCard({ visited, total, cities }: { visited: number; total: number; cities: number }) {
  const [format, setFormat] = useState<ShareFormat>("story");
  const [card, setCard] = useState<Card | null>(null);
  const [failure, setFailure] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const key = `${format}:${visited}:${total}:${cities}`;

  useEffect(() => {
    let cancelled = false;
    let url: string | undefined;
    void renderPassportShareCard(format, { visited, total, cities }).then((file) => {
      if (!cancelled) {
        url = URL.createObjectURL(file);
        setCard({ file, url, key });
      }
    }).catch(() => { if (!cancelled) setFailure(key); });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [format, visited, total, cities, key]);

  const ready = card?.key === key ? card : null;
  const fileShare = ready && typeof navigator !== "undefined" && typeof navigator.share === "function"
    && typeof navigator.canShare === "function" && navigator.canShare({ files: [ready.file] });

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        פורמט
        <select value={format} onChange={(event) => { setFormat(event.target.value as ShareFormat); setShareMessage(""); }} className="min-h-11 rounded-lg border border-border bg-background px-3">
          <option value="story">סטורי</option>
          <option value="square">ריבוע</option>
        </select>
      </label>
      {ready ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- locally generated Blob preview */}
          <img src={ready.url} width={1080} height={format === "story" ? 1920 : 1080} className="h-auto w-40 rounded-lg border border-border" alt={`כרטיס התקדמות של ${visited} מתוך ${total} מקומות, ב־${cities} ערים`} />
          <div className="flex flex-wrap gap-2">
            {fileShare && (
              <button type="button" className={action} onClick={() => {
                void navigator.share({ files: [ready.file] }).catch((error: unknown) => {
                  if (!(error instanceof Error && error.name === "AbortError")) setShareMessage("השיתוף לא הצליח. אפשר להוריד את התמונה.");
                });
              }}>שיתוף תמונה</button>
            )}
            <button type="button" className={action} onClick={() => downloadFile(ready.file, ready.file.name)}>הורדת PNG</button>
          </div>
        </>
      ) : <p role="status" className="text-sm">{failure === key ? "לא הצלחנו להכין את התמונה." : "מכינים את התמונה…"}</p>}
      <p role="status" className="text-sm empty:hidden">{shareMessage}</p>
    </div>
  );
}
