# Live Mapper Implementation Plan

## Goal

Add Live Mapper as a second way to create and edit parcel boundaries. Existing click-to-draw and edit behavior stays available. Live Mapper captures user-confirmed device location fixes at parcel corners, builds the same WGS84 GeoJSON Polygon, and uses the existing save flow so PostGIS remains authoritative for geometry validation and area.

Device location is an estimate. Show the browser-reported horizontal accuracy in metres, explain that high-accuracy mode is a request rather than a guarantee, and never describe Live Mapper output as survey-grade or legally exact.

## Milestone 1 — Frontend GPS capture and draft controls (complete)

**Nuxt changes**

- Add a client-only location capture composable that starts and stops `navigator.geolocation.watchPosition` only after the user asks to start Live Mapper.
- Track the latest `[longitude, latitude]`, reported accuracy, timestamp, status, and ordered user-marked corners.
- Add controls for start/resume, mark corner, undo last corner, clear draft, and finish boundary.
- Reject duplicate corner coordinates and require at least three distinct corners before finishing.
- Close the ring by repeating the first coordinate and pass the resulting Polygon through the existing parcel editor.
- Stop watching when the user stops capture, finishes, resets, or leaves the page. Handle permission denial, unavailable position, timeout, unsupported browser, and insecure context.

**Implemented**

- Added `app/composables/useLiveMapper.ts` with high-accuracy watch, explicit point capture, undo, clear, ring closure, and browser error states.
- Added Live Mapper / Draw on map mode controls and a GPS capture panel to `app/pages/index.vue`.
- Finishing a GPS draft returns the ordinary GeoJSON Polygon to the existing editable map and save flow; map drawing controls are deactivated while Live Mapper is selected.

**Acceptance criteria**

- Manual drawing still works.
- GPS is requested only after a user action.
- User marks each corner explicitly; movement alone never adds polygon points.
- The UI shows current location accuracy and captured point count.
- Undo and clear work without changing saved parcels.
- Finishing with fewer than three distinct points is blocked; a valid draft becomes editable in the existing map and can use the existing save path.
- No location fix or draft is sent to the backend before the user saves the parcel.

**Verification:** `npx tsc --noEmit` and `npm run build` pass. Browser/device location capture has not yet been exercised.

## Milestone 2 — Map feedback and mobile usability

**Nuxt changes**

- Render the current location and captured corner points/segments on the hybrid basemap.
- Pan to the first location fix and show reported accuracy visually and as text.
- Make capture controls usable on narrow/mobile screens and preserve manual map tools.

**Acceptance criteria**

- Captured points appear in order and the preview closes correctly on finish.
- The current position and reported accuracy are visible without hiding MapTiler attribution or map controls.
- Stopping capture stops location updates; resuming does not duplicate existing points.

## Milestone 3 — Optional capture metadata in the Go API

**Backend changes**

- Keep the existing `name` and `geometry` contract compatible with manual parcels.
- Add optional capture metadata for method and per-vertex reported accuracy/timestamps, after verifying the installed Laravel Go JSON schema/migration APIs.
- Add a forward-only migration; do not rewrite or drop parcel data.
- Validate metadata shape, numeric ranges, timestamps, and correspondence with the distinct polygon vertices.
- Continue validating WGS84 coordinates and polygon validity in PostGIS, calculating saved area on the server, and owner-scoping all CRUD operations.
- Treat capture metadata as client-reported context, not proof that a device captured a coordinate.

**Acceptance criteria**

- Existing manual create/update requests remain valid without capture metadata.
- Live Mapper saves the same Polygon geometry used by existing CRUD.
- API responses expose capture metadata when present and `null`/omitted when absent.
- Saved area remains computed by PostGIS.

## Milestone 4 — Verification and product polish

**Checks**

- Frontend: permission granted/denied, insecure context, unsupported browser, timeout, stale/poor accuracy, duplicate fixes, undo, clear, resume, finish, refresh, and mobile layout.
- Backend: old request compatibility, valid and malformed capture metadata, geometry validation, PostGIS area, authentication, and owner isolation.
- End-to-end: capture corners, review/edit the polygon, save, reload, edit, and delete it.

**Acceptance criteria**

- Manual and live capture remain independent ways to create parcels.
- No continuous location watch remains active after the capture flow ends.
- User-facing copy consistently calls GPS boundaries and area estimates approximate.

## Decisions and assumptions

- Default capture policy: show reported accuracy and a caution, but do not hard-reject a fix solely because of its accuracy. A product-defined warning threshold can be chosen later.
- GPS data is captured only in the browser and only after permission; the server receives the final polygon and optional metadata only when the user saves.
- Browser geolocation requires a secure context and user permission. For the custom `mapper-go.test` host, use Herd HTTPS for device testing; `localhost` may have different browser secure-context treatment.
- No environment variable changes are required by this plan.
