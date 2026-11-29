import L from "leaflet";

// Colour tokens (blueColors/greenColors) live in ./colors, which is kept
// Leaflet-free so UI components can use them without bundling this module's
// Leaflet dependency. This file is the Leaflet-only marker factory.

// Create custom marker icon with white circular background.
// `dimmed` renders a desaturated, semi-transparent variant used for places
// that are currently closed, so the map answers "what's open near me" at a glance.
export const createCustomIcon = (iconUrl: string, opts?: { dimmed?: boolean; visited?: boolean }) => {
  const dimmed = opts?.dimmed ?? false;
  return L.divIcon({
    className: dimmed ? 'custom-marker custom-marker-closed' : 'custom-marker',
    html: `
      <div style="
        background-color: white;
        border-radius: 50%;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 3px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        ${dimmed ? 'filter: grayscale(0.85); opacity: 0.5;' : ''}
      ">
        <img
          src="${iconUrl}"
          alt="marker"
          style="
            width: 24px;
            height: 24px;
            display: block;
          "
        />
      </div>
      ${opts?.visited ? '<span class="passport-marker-stamp" aria-hidden="true">✓</span>' : ""}
    `,
    iconSize: [30, 30],
    // The marker is a round 30×30 circle, so its anchor (the point pinned to
    // the geographic coordinate) is the CENTRE of the circle, not the bottom.
    // With a bottom anchor the circle floated above its true location.
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
};

// Create custom marker icon for cafes (Coffee Glass) - Blue
export const createCafeMarker = () => {
  return createCustomIcon('/images/Coffee Glass Blue.svg');
};

// Create custom marker icon for matcha (Leaf/Tea) - Green
export const createMatchaMarker = () => {
  return createCustomIcon('/images/Matcha Leaf Green.svg');
};

// Dimmed variants for places that are closed right now.
export const createCafeMarkerClosed = () => createCustomIcon('/images/Coffee Glass Blue.svg', { dimmed: true });
export const createMatchaMarkerClosed = () => createCustomIcon('/images/Matcha Leaf Green.svg', { dimmed: true });

export const createAddressMarker = () => createCustomIcon('/images/Map Pin Blue.svg');
export const createUserLocationMarker = () => createCustomIcon('/images/Map Pin Light Blue.svg');

// Define Israel bounds to restrict map view - expanded bounds for better zoom in peripheral areas
export const israelBounds = L.latLngBounds(
  [29.0, 34.0], // Southwest corner (south, west) - expanded bounds
  [33.5, 36.0]  // Northeast corner (north, east) - expanded bounds
);
