# Veyro 1.0.0 popup and palette correction

## Changes
- The extension popup document no longer scrolls. The Veyro shell is the only vertical scroll container.
- Popup width is fixed to 400px and height is capped at 600px / the available viewport height. The shell remains fluid inside that viewport.
- Main UI surfaces now use Ivory Buff (`#EBD3A2`) and Dusky Green (`#004F46`). Restricted states use muted red (`#BD5147`) as the sole status exception. Uncertain states use a green outline rather than amber.
- Greenhouse overlays and their WHY panels use the same light palette.
- Existing system font fallback stack is retained. No font downloads or remote font requests were added.

## Build
This archive contains the updated source. It does not contain a generated `dist/` directory because the build dependencies could not be installed in the build environment (npm registry unavailable and the required package was not cached).

On a machine with npm registry access, run:

```sh
npm ci
npm run build
```

Then load the generated `dist/` directory at `chrome://extensions` with Developer mode enabled.
