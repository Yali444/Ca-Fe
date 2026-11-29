"use client";

import { Check, Stamp } from "lucide-react";
import { useRef } from "react";
import { setPassportVisited, usePassport } from "@/hooks/usePassport";

export function VisitButton({ cafeId, name, eligible, compact = false }: {
  cafeId?: string;
  name: string;
  eligible?: boolean;
  compact?: boolean;
}) {
  const { data, status } = usePassport();
  const lastPress = useRef(0);
  if (!eligible || !cafeId) return null;

  const visited = Boolean(data.visits[cafeId]);
  const Icon = visited ? Check : Stamp;
  return (
    <button
      type="button"
      disabled={status === "loading"}
      aria-label={`ביקרתי ב${name}`}
      aria-pressed={visited}
      title={visited ? "ביטול סימון ביקור" : "סימון ביקור"}
      onClick={(event) => {
        event.stopPropagation();
        const now = Date.now();
        if (now - lastPress.current < 300) return;
        lastPress.current = now;
        const button = event.currentTarget;
        const area = button.closest<HTMLElement>("[data-passport-focus-area]");
        const hadFocus = document.activeElement === button;
        void setPassportVisited(cafeId, name, !visited).then(() => {
          if (!hadFocus) return;
          requestAnimationFrame(() => {
            if (!button.isConnected && document.activeElement === document.body) {
              (area?.isConnected ? area : document.querySelector<HTMLElement>("#discover"))?.focus();
            }
          });
        });
      }}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-safe:transition-colors disabled:opacity-60 ${visited ? "border-brand/30 bg-brand/10 text-brand dark:text-blue-300" : "border-border bg-background text-foreground hover:bg-muted"}`}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {!compact && (visited ? "ביקרתי" : "סימון ביקור")}
    </button>
  );
}

export function PassportStorageNotice() {
  const { status } = usePassport();
  if (status !== "temporary" && status !== "invalid") return null;

  return (
    <p role="status" className="rounded-lg border border-amber-500/40 bg-background px-3 py-2 text-sm text-foreground shadow-sm">
      {status === "invalid"
        ? "גיבוי הדרכון המקומי פגום או מגרסה אחרת. שינויים חדשים זמינים רק כל עוד העמוד פתוח."
        : "אין גישה לאחסון מקומי. השינויים זמינים רק כל עוד העמוד פתוח."}
    </p>
  );
}
