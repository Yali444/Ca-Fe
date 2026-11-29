"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { getInvalidPassportBackup, resetPassport, restorePassport, usePassport } from "@/hooks/usePassport";
import { downloadFile } from "@/lib/passport/download";
import { mergePassports, parsePassport, type PassportData } from "@/lib/passport/storage";

const action = "min-h-11 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted disabled:opacity-50";

export default function PassportSettings() {
  const { data, status } = usePassport();
  const input = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<PassportData | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const selection = useRef(0);

  async function chooseBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const selected = ++selection.current;
    setBackup(null);
    setConfirmReset(false);
    setMessage("");

    try {
      if (file.size > 1024 * 1024) throw new Error("Backup is too large");
      const incoming = parsePassport(await file.text());
      if (selected !== selection.current) return;
      parsePassport(JSON.stringify(mergePassports(data, incoming)));
      setBackup(incoming);
    } catch {
      if (selected === selection.current) setMessage("לא הצלחנו לקרוא את הקובץ. בחרו קובץ גיבוי תקין של Ca‑Fe.");
    }
  }

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={action} onClick={() => downloadFile(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), "ca-fe-passport.json")}>
          הורדת גיבוי
        </button>
        <button type="button" className={action} disabled={busy} onClick={() => input.current?.click()}>ייבוא גיבוי</button>
        <input ref={input} type="file" accept=".json,application/json" onChange={chooseBackup} className="hidden" aria-label="בחירת קובץ גיבוי" />
        {status === "invalid" && getInvalidPassportBackup() !== null && (
          <button type="button" className={action} onClick={() => {
            const raw = getInvalidPassportBackup();
            if (raw !== null) downloadFile(new Blob([raw], { type: "text/plain" }), "ca-fe-passport-recovery.txt");
          }}>הורדת העותק המקורי</button>
        )}
        <button type="button" className={`${action} text-red-700 dark:text-red-300`} disabled={busy} onClick={() => {
          selection.current += 1;
          setBackup(null);
          setMessage("");
          setConfirmReset(true);
        }}>איפוס דרכון</button>
      </div>

      {backup && (
        <div className="space-y-2 rounded-lg border border-border p-3">
          <p className="text-sm">
            בקובץ יש {Object.keys(backup.visits).length} ביקורים. {Object.keys(backup.visits).filter((id) => !data.visits[id]).length} יתווספו לדרכון, ובכפילויות יישמר תאריך הסימון המוקדם.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={action} disabled={busy} onClick={async () => {
              setBusy(true);
              try {
                const saved = await restorePassport(backup);
                if (saved) setBackup(null);
                setMessage(saved ? "הגיבוי מוּזג לדרכון." : "המיזוג לא נשמר באחסון המקומי.");
              } finally {
                setBusy(false);
              }
            }}>ייבוא ומיזוג</button>
            <button type="button" className={action} disabled={busy} onClick={() => setBackup(null)}>ביטול</button>
          </div>
        </div>
      )}

      {confirmReset && (
        <div className="space-y-2 rounded-lg border border-red-500/30 p-3">
          <p className="text-sm">למחוק את כל הביקורים מהדרכון במכשיר הזה?</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${action} text-red-700 dark:text-red-300`} disabled={busy} onClick={async () => {
              setBusy(true);
              try {
                const saved = await resetPassport();
                if (saved) setConfirmReset(false);
                setMessage(saved ? "הדרכון אופס." : "מחיקת הגיבוי המקומי לא הצליחה.");
              } finally {
                setBusy(false);
              }
            }}>כן, למחוק את הביקורים</button>
            <button type="button" className={action} disabled={busy} onClick={() => setConfirmReset(false)}>ביטול</button>
          </div>
        </div>
      )}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">{message}</p>
    </div>
  );
}
