# OpenStreetMap / WebView Map Integration

This document explains the map functionality implemented using OpenStreetMap rendered inside a WebView, and how to use the related components in this repository:

- `src/screens/FullScreenMap/FullScreenMapContainer.tsx` (container)
- `src/screens/FullScreenMap/FullScreenMapComponent.tsx` (UI component)
- `src/components/WebViewMapComponent.tsx` (reusable embedded webview map component)

Goal: provide a developer-friendly guide to integrate, use, and debug the map features (select location, show marker with user image, get current location).

---

## Concept / Overview

The map is an HTML/Leaflet map rendered inside a `react-native-webview`. The app builds a small HTML payload (string) with Leaflet and the required marker styling. The HTML is posted into the WebView via `source={{ html }}` and communicates with the React Native side via `window.ReactNativeWebView.postMessage(JSON.stringify({ ... }))`.

Main features:
- Render a map centered on a given `initialLocation`.
- Render a custom marker (optionally with a profile image rendered as base64 or placeholder image).
- Allow selecting a new location by clicking on the map (when `isLocationSelectable` is true).
- Send messages back to RN when user selects location or when map is ready.
- Allow RN to update marker location or profile image via `webViewRef.current.postMessage(JSON.stringify({ type: 'setLocation', ... }))`.

---

## Files & Responsibilities

### `FullScreenMapContainer.tsx`
### `FullScreenMapContainer.tsx`
- Builds the HTML payload (via `getMapHTML()`) passed to the WebView.
- Manages state: `location`, `isMapReady`, `isImageReady`, `base64Image`, and `htmlContent`.
- Handles messages from the WebView (`handleWebViewMessage`) and updates RN state accordingly.
- Includes a `getCurrentLocation()` example that demonstrates how to request the device location and send `{ type: 'setLocation' }` to the WebView — note: this is an example implementation only; use your project's existing location helper/function for production (for example, the geolocation helper used elsewhere in this repo).
- Sets navigation header buttons and `onConfirm` logic for selectable mode.

Usage: navigation route params expected by this screen:
```ts
{
  initialLocation: { latitude: number, longitude: number },
  profileImage?: string, // URL of user image
  membershipId?: string, // used to color marker
  onConfirm?: (location) => void, // callback when confirm pressed (selectable mode)
  isLocationSelectable?: boolean, // show confirm & enable map click to select
}
```

Example navigation call:
```ts
navigation.navigate('FullScreenMap', {
  initialLocation: { latitude: 25.3548, longitude: 51.1839 },
  profileImage: user.profileImageUrl,
  membershipId: user.membershipId,
  isLocationSelectable: true,
  onConfirm: (loc) => console.log('Selected', loc),
});
```

### `FullScreenMapComponent.tsx`
- Presents the WebView and UI controls (current location button, loading indicators, location card overlay).
- Accepts props for `webViewRef`, `location`, `isLoadingLocation`, `isMapReady`, `isImageReady`, `htmlContent`, `isLocationSelectable`, `handleWebViewMessage`, `getCurrentLocation`, and `t` (translation function).
- Does not perform business logic; it only renders the UI and calls callbacks.

Props contract summary:
- webViewRef: RefObject<WebView | null>
- location: { latitude: number; longitude: number }
- isLoadingLocation: boolean
- isMapReady: boolean
- isImageReady: boolean
- htmlContent: string
- isLocationSelectable: boolean
- handleWebViewMessage: (event) => void
- getCurrentLocation: () => void
- t: (key: string) => string

### `WebViewMapComponent.tsx` (reusable)
- A smaller embeddable component wrapping similar WebView/HTML logic meant to be used inside other screens (card-sized map previews).
- Accepts props for `onLocationSelect`, `initialLocation`, `onExpandPress`, `profileImage`, `placeholderImage`, `membershipId`, `locationUpdateTrigger`, `showCurrentLocationButton`, `showExpandButton`, `isLocationSelectable`, `containerStyle`, etc.

Use this when you need an inline map preview (card) with optional location selection.

---

## Message Protocol (WebView ↔ RN)

Messages from WebView to RN (posted using `window.ReactNativeWebView.postMessage(JSON.stringify(...))`):
- `{ type: 'locationSelected', latitude, longitude }` — user clicked the map (only when `isLocationSelectable`).
- `{ type: 'locationUpdated', latitude, longitude }` — marker location updated in WebView.
- `{ type: 'mapReady' }` — map finished initialisation.

Messages from RN to WebView (via `webViewRef.current.postMessage(JSON.stringify(...))`):
- `{ type: 'setLocation', latitude, longitude }` — set marker position & center map.
- `{ type: 'updateMarker', profileImage: '<base64 or url>', color: '#hex' }` — update marker HTML.

---

## Integration Steps

1. Use `FullScreenMapContainer` via navigation (see example above).

### Register the container in your RootStack
Add the `FullScreenMap` route to your root stack types and navigator so TypeScript and navigation know the screen and its params.

Example `RootStackParamList` entry (in `src/navigation/rootstack.type.ts`):
```ts
type RootStackParamList = {
  // ...other routes
  FullScreenMap: {
    initialLocation: { latitude: number; longitude: number };
    profileImage?: string;
    membershipId?: string;
    onConfirm?: (location: { latitude: number; longitude: number }) => void;
    isLocationSelectable?: boolean;
  };
};
```

Then register the screen in your root navigator (example):
```tsx
<Stack.Screen
  name="FullScreenMap"
  component={FullScreenMapContainer}
/>
```

2. For inline preview, use `WebViewMapComponent` and hook `onLocationSelect` to receive updates.

3. Configure Map Server URL

The WebView map uses a map tile server URL stored in `AppConfig.MAP_SERVER_URL` (see `src/constants/config.ts`). Add the MAP server URL to your environment variables and rebuild.

`.env` entry:
```env
MAP_SERVER_URL=http://192.168.1.241:8080
```

Make sure `src/constants/config.ts` exports `MAP_SERVER_URL` from `@env` (already present in the project). The container will use `AppConfig.MAP_SERVER_URL` when building tile layer URLs.

4. Add translation key to `en.json`

Add a small translation key used by the map UI. Update `src/i18n/locales/en.json` (already present) to include the `map` entries if missing. Example snippet to merge:

```json
  "map": {
    "selectedLocation": "Selected Location",
    "selectLocation": "Select Location",
    "viewLocation": "View Location",
    "confirm": "Confirm"
  }
```

---

In the initialLocation send the current location in this I've sent the static location for example purpose.

## Examples

Basic full-screen view (selectable):
```tsx
navigation.navigate('FullScreenMap', {
  initialLocation: { latitude: 25.3548, longitude: 51.1839 },
  isLocationSelectable: true,
  onConfirm: (loc) => {
    // loc is { latitude, longitude }
  }
});
```

Inline preview component:
```tsx
<WebViewMapComponent
  initialLocation={{ latitude: 25.3548, longitude: 51.1839 }}
  profileImage={user.profile}
  isLocationSelectable={false}
  showExpandButton
  onExpandPress={() => navigation.navigate('FullScreenMap', { initialLocation: location, isLocationSelectable: true })}
/>
```
