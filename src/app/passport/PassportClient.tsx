"use client";

import { ArrowRight, ArrowUpLeft, Stamp } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { PassportStorageNotice, VisitButton } from "@/components/passport/VisitButton";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useOfflineSupport } from "@/hooks/useOfflineSupport";
import { usePassport } from "@/hooks/usePassport";
import { usePlaceData } from "@/hooks/usePlaceData";
import { normalizeCity } from "@/lib/cities";
import { getPassportStatistics } from "@/lib/passport/statistics";

const PassportSettings = dynamic(() => import("@/components/passport/PassportSettings"));
const PassportShareCard = dynamic(() => import("@/components/passport/PassportShareCard"));

const dateFormat = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", year: "numeric" });
const panel = "rounded-2xl border border-border bg-card p-5 sm:p-7";

export function PassportClient() {
  const { data, status } = usePassport();
  const { places, loading, error } = usePlaceData();
  const { registerServiceWorker } = useOfflineSupport();
  const [city, setCity] = useState("");
  const [showCities, setShowCities] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [discoveryLimit, setDiscoveryLimit] = useState(6);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void registerServiceWorker().then(async (registration) => {
      if (!registration || !active) return;
      const ready = await navigator.serviceWorker.ready;
      if (!active) return;
      const paths = performance.getEntriesByType("resource").map(({ name }) => new URL(name))
        .filter((url) => url.origin === location.origin && url.pathname.startsWith("/_next/static/"))
        .map((url) => url.pathname);
      ready.active?.postMessage({ type: "warm-passport-assets", urls: [...new Set(paths)] });
    });
    return () => { active = false; };
  }, [registerServiceWorker]);
  const stats = useMemo(() => getPassportStatistics(places, data), [places, data]);
  const pending = loading || status === "loading";
  const progress = stats.total ? Math.floor((stats.visited / stats.total) * 100) : 0;
  const discovery = city ? stats.unvisited.filter((place) => normalizeCity(place.city) === city) : stats.unvisited;

  return (
    <main id="main" dir="rtl" className="min-h-dvh bg-background text-foreground" style={{ fontFamily: "var(--font-aran), sans-serif" }}>
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-8">
        <header className="flex min-h-16 items-center justify-between border-b border-border">
          {/* Document navigation warms the same HTML used for offline entry. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-brand">
            <ArrowRight className="size-4" aria-hidden="true" /> חזרה למדריך
          </a>
          <ThemeToggle />
        </header>

        <div className="flex items-center gap-3 py-6 sm:py-9">
          <Stamp className="size-7 text-brand dark:text-blue-300" aria-hidden="true" />
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">דרכון הקפה שלי</h1>
        </div>

        <PassportStorageNotice />

        {pending ? (
          <p role="status" className={panel}>טוענים את הדרכון…</p>
        ) : error ? (
          <section className={panel} role="alert">
            <h2 className="text-lg font-semibold">לא הצלחנו לטעון את מדריך המקומות</h2>
            <p className="mt-2 text-sm text-muted-foreground">אפשר לגבות את הביקורים שכבר שמורים במכשיר.</p>
            <button type="button" onClick={() => window.location.reload()} className="mt-3 min-h-11 font-semibold text-brand dark:text-blue-300">ניסיון חוזר</button>
          </section>
        ) : (
          <div className="space-y-4">
            <section className="rounded-2xl border border-brand/20 bg-brand/5 p-5 dark:border-blue-300/25 dark:bg-blue-300/5 sm:p-8" aria-labelledby="overview-heading">
              <h2 id="overview-heading" className="text-lg font-semibold">ההתקדמות שלי</h2>
              {stats.history.length === 0 ? (
                <>
                  <p className="mt-3 max-w-lg text-muted-foreground">סמנו מקומות שכבר ביקרתם בהם. הדרכון ישמור את הביקורים ויעזור למצוא את המקום הבא.</p>
                  <a href="#discover" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 font-semibold text-white">
                    גילוי מקומות <ArrowUpLeft className="size-4" aria-hidden="true" />
                  </a>
                </>
              ) : (
                <>
                  <p className="mt-3 text-4xl font-bold tabular-nums sm:text-6xl">
                    <bdi>{stats.visited}<span className="mx-2 text-xl font-medium text-muted-foreground sm:text-3xl">/ {stats.total}</span></bdi>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">מקומות במדריך שביקרתם בהם</p>
                  {stats.total > 0 && (
                    <div className="mt-4 flex items-center gap-3">
                      <progress value={stats.visited} max={stats.total} aria-label="התקדמות בדרכון" className="h-2 max-w-lg flex-1 rounded-full accent-brand" />
                      <span className="text-sm tabular-nums">{progress}%</span>
                    </div>
                  )}
                  <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
                    <div className="flex gap-2"><dt>ערים</dt><dd className="font-bold tabular-nums">{stats.cityCount}</dd></div>
                    <div className="flex gap-2"><dt>מקומות שקולים בהם</dt><dd className="font-bold tabular-nums">{stats.roasters}</dd></div>
                    <div className="flex gap-2"><dt>מקומות שנותרו לגלות</dt><dd className="font-bold tabular-nums">{stats.total - stats.visited}</dd></div>
                  </dl>
                  {stats.visited > 0 && (
                    <div className="mt-4">
                      <button type="button" aria-expanded={shareOpen} onClick={() => setShareOpen(!shareOpen)} className="min-h-11 rounded-full bg-brand px-5 text-sm font-semibold text-white">שיתוף ההתקדמות</button>
                      {shareOpen && <PassportShareCard visited={stats.visited} total={stats.total} cities={stats.cityCount} />}
                    </div>
                  )}
                </>
              )}
            </section>

            <div className="grid items-start gap-4 lg:grid-cols-2">
              <section id="discover" tabIndex={-1} data-passport-focus-area className={`${panel} scroll-mt-4`} aria-labelledby="discover-heading">
                <h2 id="discover-heading" className="text-xl font-bold">המקום הבא</h2>
                <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  עיר
                  <select value={city} onChange={(event) => { setCity(event.target.value); setDiscoveryLimit(6); }} className="min-h-11 max-w-full rounded-lg border border-border bg-background px-3">
                    <option value="">כל הערים</option>
                    {stats.cities.map(({ city }) => <option key={city} value={city}>{city}</option>)}
                  </select>
                </label>
                {discovery.length > 0 ? (
                  <ul className="mt-2 divide-y divide-border">
                    {discovery.slice(0, discoveryLimit).map((place) => (
                      <li key={place.datasetId} className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <a href={`/cafe/${place.datasetId}`} rel="noreferrer" className="block py-1 font-semibold hover:underline">{place.name}</a>
                          <p className="text-xs text-muted-foreground">{normalizeCity(place.city)}</p>
                        </div>
                        <VisitButton cafeId={place.datasetId} name={place.name} eligible compact />
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-3 text-sm text-muted-foreground">כל המקומות ברשימה הזאת כבר סומנו בדרכון.</p>}
                {discovery.length > discoveryLimit && (
                  <button type="button" onClick={() => setDiscoveryLimit(discoveryLimit + 12)} className="mt-2 min-h-11 text-sm font-semibold text-brand dark:text-blue-300">עוד מקומות</button>
                )}
              </section>

              {stats.history.length > 0 && (
                <div className="space-y-4">
                  {stats.visited > 0 && (
                    <section className={panel} aria-labelledby="cities-heading">
                      <h2 id="cities-heading" className="text-xl font-bold">התקדמות לפי עיר</h2>
                      <ul className="mt-3 space-y-2">
                        {stats.cities.filter((group) => showCities || group.visited > 0).map((group) => (
                          <li key={group.city} className="flex items-center gap-2">
                            <a href="#discover" onClick={() => { setCity(group.city); setDiscoveryLimit(6); }} className="min-h-11 content-center text-sm font-medium hover:underline">{group.city}</a>
                            <progress value={group.visited} max={group.total} aria-label={group.city} className="ms-auto h-1.5 w-16 accent-brand sm:w-24" />
                            <bdi className="text-xs tabular-nums text-muted-foreground">{group.visited}/{group.total}</bdi>
                          </li>
                        ))}
                      </ul>
                      {stats.cityCount < stats.cities.length && (
                        <button type="button" aria-expanded={showCities} onClick={() => setShowCities(!showCities)} className="mt-2 min-h-11 text-sm font-semibold text-brand dark:text-blue-300">{showCities ? "פחות ערים" : "כל הערים"}</button>
                      )}
                    </section>
                  )}
                  <section className={panel} tabIndex={-1} data-passport-focus-area aria-labelledby="history-heading">
                    <h2 id="history-heading" className="text-xl font-bold">ביקורים שסימנתי</h2>
                    <ul className="mt-2 divide-y divide-border">
                      {stats.history.slice(0, showHistory ? undefined : 5).map(({ visit, place }) => (
                        <li key={visit.cafeId} className="flex items-center justify-between gap-2 py-2">
                          <div>
                            {place ? <a href={`/cafe/${visit.cafeId}`} rel="noreferrer" className="block py-1 font-semibold hover:underline">{place.name}</a> : (
                              <p className="font-semibold">{visit.name || "מקום מההיסטוריה"} <span className="text-xs font-normal text-muted-foreground">· כבר אינו במדריך</span></p>
                            )}
                            <time dateTime={visit.markedAt} className="text-xs text-muted-foreground">{dateFormat.format(new Date(visit.markedAt))}</time>
                          </div>
                          <VisitButton cafeId={visit.cafeId} name={place?.name || visit.name || "מקום מההיסטוריה"} eligible compact />
                        </li>
                      ))}
                    </ul>
                    {stats.history.length > 5 && <button type="button" aria-expanded={showHistory} onClick={() => setShowHistory(!showHistory)} className="mt-2 min-h-11 text-sm font-semibold text-brand dark:text-blue-300">{showHistory ? "פחות ביקורים" : "כל הביקורים"}</button>}
                  </section>
                </div>
              )}
            </div>
          </div>
        )}

        {status !== "loading" && (
          <section className={`mt-5 ${panel}`}>
            <button type="button" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(!settingsOpen)} className="min-h-11 text-lg font-bold">גיבוי והגדרות</button>
            <p className="text-sm text-muted-foreground">הביקורים נשמרים באחסון המקומי של הדפדפן הזה. ניקוי נתוני האתר עלול למחוק אותם.</p>
            {settingsOpen && <PassportSettings />}
          </section>
        )}
      </div>
    </main>
  );
}
