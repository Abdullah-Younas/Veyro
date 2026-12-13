# Veyro 1.0.0 popup dimensions fix

- Chrome action popup uses a fixed 400 x 580 CSS-pixel document size.
- Removed viewport-relative height constraints (`100vh`) that can collapse Chrome's initially measured popup viewport.
- `html`, `body`, and `#root` are explicitly sized; overflow is hidden at the document level.
- `.veyro-shell` is the only vertical scroll container.
- Nested country and employment preference chip lists no longer create separate vertical scrollbars.
- The popup entrypoint (`src/popup.html`) loads `src/app/main.jsx`, which imports this popup stylesheet.

Build with `npm ci && npm run build`; then load the generated `dist/` directory in `chrome://extensions`.
