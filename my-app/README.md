# Connor Furby • Madison after dark

Run from `my-app` with Node 24. The Next.js app uses React, WebGL for the lake, a software depth buffer for the pixel city, and SVG for the wireframe. Space Grotesk, Libre Baskerville, Geist and Geist Mono are served locally.

## Development

- Install with `npm ci` on a fresh checkout and use `npm run dev`.
- `node scripts/city.mjs` regenerates the deterministic Madison poster.
- Build and check with `npm run lint && npm run build && node scripts/preview.cjs && node scripts/check.cjs`.
- Open `Portfolio.html` beside `public/` to review without a server. This generated file stays local. Use the Next.js app to test live integrations. Keep the preview in the same folder as its media.
- The optional rendering experiment in `scripts/prepare-skyline.sh` is separate from this implementation.

## Madison in 3D

Scroll through the first part of the homepage or select **Spin Madison**. Drag horizontally or focus the city and press the left and right arrow keys. **Stop spin** pauses automatic rotation. **Skyline** returns to the original illustration. Reduced motion keeps the skyline still and leaves manual rotation available.

The model is a stylized interpretation of the isthmus. The renderer projects the Capitol, surrounding blocks and boats into a 480 × 324 pixel canvas. It loads on demand. The camera changes heading and elevation as the page scrolls. The renderer stops when the hero leaves the viewport.

Run `node scripts/orbit-preview.cjs` for a local six-second GIF of the model on a starry background. The website draws the model directly and never loads the GIF.

## Interactions

Use Tab to explore three building links. Click the water with animation enabled. The moon toggles dusk and night. The inspector shows an independently generated 3D sketch, a seed control, and an orbit slider. GitHub lighting only loads on request. Cmd/Ctrl+K opens navigation. Escape dismisses the palette or inspector. The project demos use synthetic data and stay local.

## Release checklist

1. Review public résumé contact details, dates, role labels, employer figures and screenshots.
2. Run a preview with the existing environment variables and check server-backed chat, Spotify, GitHub and LinkedIn. Do not commit credentials. Speed Insights is installed but inactive.
3. Review the current Next.js version and dependency advisories before publishing. Check browsers, touch input, GPU performance, reduced motion, focus order and real-device metrics against MADISON-PLAN.md.
4. The existing deployment still uses the original branch. This local build is separate and changes no production settings.

## Mobile redesign review

Run `node scripts/portable.cjs` after generating Portfolio.html to create the local Madison.html review copy. It embeds the résumé, photos, logos, app styles, fonts and motion libraries. The two large video clips stream on demand from the current portfolio domain. The API-backed tools still require the Next.js app. Keep the review copy private until the résumé has been checked.

The homepage loads Framer Motion for touch gestures, timeline transitions and shared controls. WebGL and the wireframe load separately. Pausing the skyline persists across visits. The gallery and roles support swipe and previous/next buttons. Test on a physical phone before release, particularly Safari viewport resizing, scrolling inside the tools area, fullscreen video, GPU context recovery and motion settings.
