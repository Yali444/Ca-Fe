import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { FilterChip } from "@/components/ui/FilterChip";

import { PlacePicker } from "@/components/PlacePicker";
import ShopCard from "@/components/ShopCard";
import { ResultsEmptyState } from "@/components/ResultsEmptyState";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { hasShopCoordinates, type CoffeeShop } from "@/lib/coffee-shop";
import { calculateDistance } from "@/lib/geo";
import { formatPlacesCount } from "@/lib/hebrew-count";
import type { MainArea } from "@/lib/israel-areas";
import type { CafeRating } from "@/lib/ratings";

type LatLng = { lat: number; lng: number };

interface ShopsViewProps {
  /** Set when the catalogue failed to load — shows an error state instead of
   *  the (misleading) "no results" empty state. */
  error: string | null;
  /** All shops matching the active filters (used for counts/"show more"). */
  filteredShops: CoffeeShop[];
  /** Filtered shops capped to the current pagination window, flat order. */
  paginatedFilteredShops: CoffeeShop[];
  /** Filtered shops grouped by area, capped to pagination — null when a
   *  flat (distance-sorted) list should be shown instead. */
  paginatedGroupedShops: { area: string; shops: CoffeeShop[] }[] | null;
  /** Total shop count per area, before pagination, for the area headers. */
  groupedAreaTotalCounts: Map<string, number>;
  allRegionsCount: number;
  availableRegions: { area: MainArea; count: number }[];
  addressLocation: LatLng | null;
  userLocation: LatLng | null;
  lastSearchedAddress: string;
  addressQuery: string;
  selectedRegionFilter: MainArea | null;
  /** True when the favourites-only filter is active (for a tailored empty state). */
  favoritesActive: boolean;
  /** True when any shop filter (brew/beans/favourites/open-now/matcha/online/region) is on. */
  hasActiveFilters: boolean;
  favorites: string[];
  selectedBrewMethods: string[];
  sellsBeansFilter: boolean;
  onToggleBrewMethod: (method: string) => void;
  onToggleSellsBeans: () => void;
  onToggleFavorites: () => void;
  shopsToDisplay: number;
  /** Tailwind class for the responsive grid column count. */
  gridColsClass: string;
  /** Community rating lookup by shop id — returns null when a cafe has none. */
  getRating: (shopId: string) => CafeRating | null;
  onClearAddressSearch: () => void;
  onSelectRegion: (area: MainArea | null) => void;
  onSelectShop: (shop: CoffeeShop) => void;
  onToggleFavorite: (shopId: string) => void;
  onShowMore: () => void;
  onClearUserLocation: () => void;
  /** Reset every shop filter back to its default (used by the empty state). */
  onClearAllFilters: () => void;
}

/**
 * "Shops" view of the guide: the scrollable catalogue of coffee shops.
 * Renders either an area-grouped grid (default browsing) or a flat,
 * distance-sorted grid when an address/GPS location is active. All data and
 * handlers are supplied by the parent — this component holds no state.
 */
export function ShopsView({
  error,
  filteredShops,
  paginatedFilteredShops,
  paginatedGroupedShops,
  groupedAreaTotalCounts,
  allRegionsCount,
  availableRegions,
  addressLocation,
  userLocation,
  lastSearchedAddress,
  addressQuery,
  selectedRegionFilter,
  favoritesActive,
  hasActiveFilters,
  favorites,
  selectedBrewMethods,
  sellsBeansFilter,
  onToggleBrewMethod,
  onToggleSellsBeans,
  onToggleFavorites,
  shopsToDisplay,
  gridColsClass,
  getRating,
  onClearAddressSearch,
  onSelectRegion,
  onSelectShop,
  onToggleFavorite,
  onShowMore,
  onClearUserLocation,
  onClearAllFilters,
}: ShopsViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  // `scroll` fires far more often than once a frame. This handler only ever
  // needs to answer a yes/no question, so it reads scrollTop inside a single
  // rAF and lets React's bail-out swallow the (overwhelmingly common) case
  // where the answer hasn't changed — instead of dispatching an update per
  // scroll event while the catalogue is being flung.
  const backToTopFrame = useRef(0);
  const handleScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    if (backToTopFrame.current) return;
    const target = event.currentTarget;
    backToTopFrame.current = window.requestAnimationFrame(() => {
      backToTopFrame.current = 0;
      setShowBackToTop(target.scrollTop > 600);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (backToTopFrame.current) window.cancelAnimationFrame(backToTopFrame.current);
    };
  }, []);

  return (
    <div className="h-full w-full">
      <div className="relative h-full flex flex-col p-0 md:p-8 max-w-full">
      <div
        ref={scrollRef}
        data-passport-focus-area
        tabIndex={-1}
        aria-label="תוצאות המדריך"
        onScroll={handleScroll}
        className="flex-1 relative overflow-y-auto overflow-x-hidden overscroll-y-contain scroll-smooth"
      >
        <div className="w-full max-w-full px-0 md:px-4 pb-28 md:pb-12 pt-2 md:pt-6 snap-y snap-proximity md:snap-none scroll-pb-32">
          {!error && (
            <section
              aria-label="בחירה מהירה"
              dir="rtl"
              className="mb-5 px-4 pt-16 lg:pt-0 md:px-0"
              style={{ fontFamily: 'var(--font-aran), sans-serif' }}
            >
              <h1 className="text-2xl font-bold text-foreground">מה בא לכם היום?</h1>
              <p className="mt-1 text-sm text-muted-foreground">אפשר לשלב כמה אפשרויות ולמצוא את המקום שלכם.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <FilterChip
                  label="בא לי פילטר"
                  active={selectedBrewMethods.includes("פילטר")}
                  onClick={() => onToggleBrewMethod("פילטר")}
                  icon={<Icon name="Coffee" className="h-4 w-4" />}
                />
                <FilterChip
                  label="פולים הביתה"
                  active={sellsBeansFilter}
                  onClick={onToggleSellsBeans}
                  icon={<Icon name="Package" className="h-4 w-4" />}
                />
                <FilterChip
                  label="המקומות ששמרתי"
                  active={favoritesActive}
                  onClick={onToggleFavorites}
                  badge={favorites.length}
                  icon={<Icon name="Heart" className={`h-4 w-4 ${favoritesActive ? 'fill-current' : ''}`} />}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="text-muted-foreground">לחצו על הלב בכרטיס כדי לשמור מקום בדפדפן הזה, בלי הרשמה.</p>
                {hasActiveFilters && (
                  <button type="button" onClick={onClearAllFilters} className="min-h-[44px] rounded-lg px-2 font-medium text-brand underline underline-offset-4">
                    ניקוי סינון
                  </button>
                )}
              </div>
              <p role="status" aria-live="polite" className="mt-2 text-sm font-medium text-foreground">
                {formatPlacesCount(filteredShops.length)}
              </p>
              <PlacePicker shops={filteredShops} onSelectShop={onSelectShop} />
            </section>
          )}
          {/* Show content immediately - no loading skeleton needed */}
          {error ? (
            /* Data failed to load — distinct from "no results" so users
               aren't misdirected into fiddling with filters. */
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-4 px-6 py-24 text-center"
              dir="rtl"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/40">
                <Icon name="TriangleAlert" className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <div className="space-y-1">
                <h2
                  className="text-xl font-bold text-foreground"
                  style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                >
                  שגיאה בטעינת הנתונים
                </h2>
                <p
                  className="text-sm text-muted-foreground"
                  style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                >
                  בדקו את החיבור לאינטרנט ונסו שוב
                </p>
              </div>
              <LiquidButton
                type="button"
                onClick={() => window.location.reload()}
                className="flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-strong transition-colors"
                style={{ fontFamily: 'var(--font-aran), sans-serif' }}
              >
                נסה שוב
              </LiquidButton>
            </div>
          ) : filteredShops.length > 0 ? (
            <>
              {/* Address search active banner — lets user clear the search without going back to sidebar */}
              {addressLocation && !userLocation && (
                <div
                  className="sticky top-0 z-50 mb-4 px-3 py-2 backdrop-blur-xl"
                  dir="rtl"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm text-foreground">
                      📍 מציג תוצאות ליד
                    </span>
                    <span className="text-sm font-medium text-foreground truncate max-w-[200px]">
                      {lastSearchedAddress || addressQuery}
                    </span>
                    <LiquidButton
                      type="button"
                      onClick={onClearAddressSearch}
                      size="sm"
                      className="flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs text-white hover:bg-brand-strong transition-colors"
                    >
                      <Icon name="X" className="h-3 w-3" />
                      נקה חיפוש
                    </LiquidButton>
                  </div>
                </div>
              )}

              {/* Region Filter Chips - only show when not searching by address/user location */}
              {!addressLocation && !userLocation && availableRegions.length > 0 && (
                <div
                  className="sticky top-0 z-50 mb-4 overflow-x-auto px-3 py-2 md:static md:px-0 md:py-0 md:mb-6 backdrop-blur-xl bg-white/80 dark:bg-zinc-900/80 md:bg-transparent md:dark:bg-transparent border-b border-black/5 dark:border-white/10 md:border-0 [mask-image:linear-gradient(to_left,transparent_0,black_20px,black_calc(100%-20px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_left,transparent_0,black_20px,black_calc(100%-20px),transparent_100%)] md:[mask-image:none] md:[-webkit-mask-image:none]"
                  style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                  dir="rtl"
                >
                  <div className="flex w-max snap-x snap-proximity justify-start gap-2 pb-1 pr-14 md:pr-3 after:block after:w-0 after:flex-shrink-0 after:content-[''] after:md:w-16">
                    {[
                      { area: null as MainArea | null, label: "הכל", count: allRegionsCount },
                      ...availableRegions.map((r) => ({ area: r.area as MainArea | null, label: r.area, count: r.count })),
                    ].map(({ area, label, count }) => {
                      const active = selectedRegionFilter === area;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => onSelectRegion(area)}
                          aria-pressed={active}
                          className={`shrink-0 snap-start whitespace-nowrap rounded-full px-4 py-2.5 min-h-[44px] text-sm font-medium transition-colors duration-200 ${
                            active
                              ? "bg-brand text-white shadow-sm"
                              : "bg-black/5 text-foreground/80 hover:bg-black/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                          }`}
                          style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                        >
                          {label}{" "}
                          <span className="tabular-nums font-normal">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Grouped by area when no address search */}
              {paginatedGroupedShops && paginatedGroupedShops.length > 0 ? (
                <div className="space-y-8">
                  {paginatedGroupedShops.map(({ area, shops }) => (
                    <div key={area} className="snap-start">
                      {/* Area Header */}
                      <div className="mb-4 flex items-baseline gap-2.5">
                        <h2
                          className="text-2xl font-bold tracking-tight text-foreground transition-colors duration-300"
                          style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                        >
                          {area}
                        </h2>
                        <span
                          className="text-sm font-medium text-muted-foreground"
                          style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                        >
                          {formatPlacesCount(groupedAreaTotalCounts.get(area) ?? shops.length)}
                        </span>
                      </div>
                      {/* Shops Grid */}
                      <div className={`grid ${gridColsClass} gap-6 lg:grid-cols-3 w-full`}>
                        {shops.map((shop, index) => (
                          <div key={shop.id} className="snap-start">
                            <ShopCard
                              shop={shop}
                              favorites={favorites}
                              onSelectShop={onSelectShop}
                              onToggleFavorite={onToggleFavorite}
                              index={index}
                              rating={getRating(shop.id)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  {/* Show More button for grouped shops */}
                  {filteredShops.length > shopsToDisplay && (
                    <div className="flex justify-center mt-8">
                      <LiquidButton
                        type="button"
                        onClick={onShowMore}
                        className="px-6 py-3 text-base font-medium transition-colors duration-200 dark:border dark:border-white/20 bg-brand text-white shadow-md hover:bg-brand-strong"
                        style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                      >
                        הצג עוד ({filteredShops.length - shopsToDisplay} נותרו)
                      </LiquidButton>
                    </div>
                  )}
                </div>
              ) : (
                /* Flat list when searching by address or using user location (sorted by distance) */
                <div>
                  {/* Header for user location sorted results */}
                  {userLocation && !addressLocation && (
                    <div className="mb-6 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <h2
                          className="text-2xl font-bold tracking-tight transition-colors duration-300 text-foreground"
                          style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                        >
                          📍 בתי קפה קרובים אליך
                        </h2>
                        <span
                          className="text-sm font-medium text-muted-foreground"
                          style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                        >
                          {formatPlacesCount(filteredShops.length)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onClearUserLocation}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                      >
                        נקה מיקום ❌
                      </button>
                    </div>
                  )}

                  <div className={`grid ${gridColsClass} gap-6 lg:grid-cols-3 w-full`}>
                    {paginatedFilteredShops.map((shop, index) => {
                      const sortLocation = addressLocation || userLocation;
                      const distance = sortLocation && hasShopCoordinates(shop)
                        ? calculateDistance(sortLocation.lat, sortLocation.lng, shop.lat, shop.lng)
                        : null;

                      // Handed to the card so it can sit in the same badge
                      // stack as the matcha / "sells beans" badge, rather than
                      // being positioned into that corner from out here and
                      // needing a hardcoded offset to avoid colliding.
                      const distanceLabel =
                        distance === null
                          ? undefined
                          : distance < 1
                            ? `${Math.round(distance * 1000)} מ'`
                            : `${distance.toFixed(1)} ק"מ`;

                      return (
                        <div key={shop.id} className="snap-start">
                          <ShopCard
                            shop={shop}
                            favorites={favorites}
                            onSelectShop={onSelectShop}
                            onToggleFavorite={onToggleFavorite}
                            index={index}
                            distanceLabel={distanceLabel}
                            rating={getRating(shop.id)}
                          />
                        </div>
                      );
                    })}
                  </div>
                  {/* Show More button for flat list */}
                  {filteredShops.length > shopsToDisplay && (
                    <div className="flex justify-center mt-8">
                      <LiquidButton
                        type="button"
                        onClick={onShowMore}
                        className="px-6 py-3 text-base font-medium transition-colors duration-200 dark:border dark:border-white/20 bg-brand text-white shadow-md hover:bg-brand-strong"
                        style={{ fontFamily: 'var(--font-aran), sans-serif' }}
                      >
                        הצג עוד ({filteredShops.length - shopsToDisplay} נותרו)
                      </LiquidButton>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            /* Empty state — filters/search yielded no shops. Without this the
               view would render blank and look broken. Shared with the map so
               both views offer the same recovery path. */
            <ResultsEmptyState
              favoritesActive={favoritesActive}
              addressLocation={addressLocation}
              userLocation={userLocation}
              hasActiveFilters={hasActiveFilters}
              onClearAddressSearch={onClearAddressSearch}
              onClearUserLocation={onClearUserLocation}
              onClearAllFilters={onClearAllFilters}
            />
          )}
          <div className="h-[400px]" />
        </div>
        {/* Back-to-top — appears once the list is scrolled down a fair way */}
        {showBackToTop && (
          <button
            type="button"
            onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="חזרה למעלה"
            className="absolute bottom-28 left-4 z-[60] flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-colors hover:bg-brand-strong md:bottom-6"
          >
            <Icon name="ArrowUp" className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  </div>
  );
}
