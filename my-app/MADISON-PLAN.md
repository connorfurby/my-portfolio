# Connor Furby • Madison after dark

Portfolio redesign brief | December 20, 2026 | Local branch `redesign/madison` | Base `cd91788`

**The first screen should do two jobs.** A recruiter can see Connor's strongest work and open his résumé in one click. A curious engineer can explore an animated Madison skyline and see how it works. Both routes reach the same projects. Neither requires waiting for a scene to load.

## 01 / The opening scene

Look across Lake Monona toward the Capitol. Place Connor's name and a short introduction on the quiet left bank of the composition. Keep the dome, skyline and reflected light on the right. Use a deep ink background, cool blue lake light, warm apartment windows and one restrained Wisconsin red focus color. Keep the existing CF mark. Start with Syne for display type and Space Grotesk for text. Reserve monospace for real data. Drop the fourth family if the type proof confirms it adds little.

> **Connor Furby**<br>
> Software engineer studying computer science at UW–Madison.<br>
> I build tools that help people act faster, from student support alerts to legal research.<br>
> **Explore work** · **Résumé** · **Contact**

Show a single linked proof line under the buttons, such as “Built a real-time alert system serving 500+ students at DistrictZero.” Confirm the figure and wording before launch. Omit GPA and availability from the first screen until reverified.

**The signature interaction** is a single “How it's built” control. It freezes the lake, reveals the skyline wireframe and lets the visitor change the random seed. A short caption connects the buildings, overlap rules and window lights to Connor's original Java Swing cityscape. One click returns to the same camera and reading position. Expose this as a real button with focus and a textual explanation. This interaction earns its place by teaching a visitor something about Connor's code.

| Moment | Desktop | Mobile and fallback |
|---|---|---|
| Arrival | Poster and semantic text render immediately. Fade in a matching scene only after the poster paints. | Hold the poster on constrained devices. Offer an explicit play button. |
| Explore | Focus or hover one of three work labels to light a building and draw its reflection. | Use three visible text links below the skyline. Never require dragging. |
| Open | A short camera push and shared image lead into a linkable case study. | Use a simple crossfade. Back restores focus and scroll. |
| Return | Preserve selected work and time of day. | Preserve the same URL and state without WebGL. |

No forced loader, scroll hijacking, auto-playing sound, custom cursor replacement or mandatory intro. Aim for 120–180 ms feedback, 220–320 ms panels and at most 600 ms for the optional camera move. All effects must be interruptible. Reduced motion skips camera travel, parallax and automatic transitions.

## 02 / Turn evidence into the interface

Replace the six-tab first impression with three directly linked stories. Give each one a full-width visual, a concise result, Connor's role, the hardest decision, a tradeoff, and a link to the demo or public source where available. Each story must work as a standalone URL. Use synthetic examples for employer work and confirm public disclosure rights before publishing.

| Story | Proposed interactive proof | Verify before publishing |
|---|---|---|
| DistrictZero | Step a fictional check-in through detection, routing and acknowledgement. Reveal the architecture layer by layer. | 500+ students, what the reported ~95% reduction measured, period and personal contribution. No student records. |
| Concierge Law | Show a synthetic query, supporting sources and a human review checkpoint. Explain why review matters. | Six tools, 100+ weekly queries and basis for the ~75% research time estimate. No client material. |
| SlideCentral | Switch between student, teacher and admin. Enter a sample event and watch it become a display slide. | What Connor shipped during four sprints, access rules and permission to use screenshots. |

Keep the smaller builds in a browsable archive. Pair the original Animated Cityscape clip with the new web scene. Keep Ice Dodo and SlasherCrush easy to find. Evaluate Offline India as a fourth case study once a working build and evidence are available.

**Page order:** Home → Selected work → Experience → Playground → About and education → Contact. Use a compact timeline for roles, topic links for skills, and an expandable awards/coursework area. Keep existing GitHub, Spotify, LinkedIn and chat features available in Playground. Show clear empty states and dates for stale data. Never put a third-party API on the critical rendering path.

## 03 / Build sequence

Estimates assume one engineer, existing assets and timely content review. Each phase ends in a reviewable increment. Complete phases A–D before adding optional effects.

| Phase | Effort | Implementation and exit test |
|---|---:|---|
| A. Baseline | 1 day | Record desktop and mobile screenshots, three cold mobile traces, keyboard path and current API failures. Check supported Next.js versions and advisories before shipping. Separate a framework migration from the visual work. Fix the carousel cleanup and test repeated tab switches. |
| B. Content and layout | 2 days | Update `components/portfolio/data.ts`, `Header.tsx`, `About.tsx`, `Experience.tsx` and `app/globals.css`. Build the static poster and responsive navigation. Verify résumé, contact and all three stories without a canvas. |
| C. Scene prototype | 2–3 days | Build an isolated scene with a seeded generator, instanced buildings, one lake shader and the Capitol silhouette. Test one building link, wireframe and reduced motion. Keep a layered SVG version if real-device frame times fail. |
| D. Case studies | 3–4 days | Add `app/work/[slug]/page.tsx` and three small, keyboard-operable demo components. Replace the tab gate in `Experience.tsx`. Test direct links, browser back, media expansion and touch. |
| E. Interaction polish | 2 days | Add the shared image transition, focus states, gentle pointer attraction on fine pointers and a searchable Cmd/Ctrl+K palette. Escape closes overlays, focus returns to the trigger. Add one optional terminal command to replay the city seed. |
| F. QA and release | 2 days | Run the acceptance matrix below, compare metrics, create a preview and review on a phone. Release only after approval. Retain a scene-off switch and the prior deployment for rollback. |

**Estimated core delivery: 12–14 engineering days.** If time is tight, preserve the three stories and the poster. Defer the palette, theme variants, live integrations in the skyline and cinematic moves.

## 04 / Engineering decisions

- Keep the static shell in `app/page.tsx`. Move interactive controls into small client components. Use a single main landmark across `app/page.tsx` and `components/portfolio.tsx`. Keep the accessible links outside the canvas.
- Add `components/skyline/{SkylineGate,Scene,Lake,Buildings}.tsx` and a pure `generateCity.ts`. Seed geometry deterministically, batch repeated windows, cap pixel ratio, pause when hidden or offscreen and dispose resources on unmount. Fall back on WebGL context loss. Avoid a full-screen postprocessing chain.
- Keep the current Framer Motion runtime for UI. Use one frame loop for scene movement. Reuse `useNearViewport` and `useScrollFrameSync`. Introduce GSAP only if a measured sequencing need remains. Avoid two libraries owning a property.
- In `components/portfolio.tsx` the cleanup list stores the original interval, while the select handler replaces it. Prefer manual media control. If autoplay survives, clear the current handle inside each cleanup closure and pause while hidden, focused or under reduced motion. Verify no new timers after 20 project switches.
- The original video files occupy about 54 MB and 14 MB on disk. This is not measured page transfer. Generate compact posters and short previews. Set video preload to none and request full media only after intent. Replace the 2.3 MB ocean image with a responsive poster.
- Optional second pass: use aggregated public GitHub activity to control window density, local Madison time for lighting and a theme selector for weather. Cache a safe default and label simulated data. Do not give the browser API secrets. Avoid per-frame network requests.

## 05 / Acceptance matrix

| Test | Pass condition |
|---|---|
| First impression | At least 4 of 5 unfamiliar testers can state Connor's role and find a flagship project and résumé within 15 seconds. |
| Loading | Target initial JS at or below 180 kB in the Next.js route report. Keep 3D code out of initial chunks, mobile poster below 200 kB, zero video requests before interaction. |
| Responsiveness | Desktop target 60 fps. If frame time repeatedly exceeds 20 ms, reduce resolution and effects. Prefer a still image over sustained sub-30 fps. Profile during scrolling and camera movement. |
| Core Web Vitals | Target p75 LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 by device class. Use lab tests before release and field data after sufficient traffic. |
| Accessibility | Keyboard-only navigation, visible focus, usable at 200% zoom, 4.5:1 body contrast, reduced motion, screen-reader labels, no color-only indicators. |
| Resilience | Test 360, 390, 768, 1280 and 1536 px widths, Safari on iPhone, Chrome on Android, Firefox and desktop Safari/Chrome. Test offline APIs, disabled WebGL, slow network, hidden tabs and back navigation. |
| Release | Lint, TypeScript and production build pass. Verify metadata, social previews, canonical links, résumé PDF and API fallbacks. Compare 3 cold runs per device profile. Revert scene if loading or interaction regresses. |

## 06 / Setup and handoff

The local copy matches GitHub main at the base commit above. No remote changes. Work from `my-portfolio/my-app`. The original project and its credentials stay separate.

- **Ready locally:** Next 14.2.14, React 18.3.1, Framer Motion 11.11.4, Tailwind, Embla, Radix, TypeScript and Speed Insights 1.3.1. Speed Insights is installed only. Confirm account settings and consent requirements before wiring telemetry into the layout.
- **Design tooling:** Existing frontend-design, copywriting, shadcn and Vercel React guidance plus 19 new skill entries. Use Impeccable for hierarchy and critique, Motion animate for transitions, Three.js skills for scene work, Vercel guidelines for UX and Cloudflare web-perf for profiling. See `redesign-skills.json` for local paths, sources and checksums. The launcher needs its native engine, hosted Motion tools need separate connection, MotionScore needs Motion+, and live profiling needs a compatible browser tool. No paid services activated.
- **Network-dependent:** Run `./scripts/prepare-skyline.sh` with registry access. It chooses Fiber 8 and Drei 9 for React 18, installs Three and its types, checks the dependency tree, typechecks, lints and builds. Review the resulting lockfile and peer warnings. Do not force a peer mismatch. If migrating React first, recheck renderer compatibility. Use `./scripts/prepare-skyline.sh --check` for local checks without installation.
- **Baseline results:** Lint, typecheck and offline lockfile dry run passed. The normal build could not reach Google Fonts. A production build using the existing checkout's cached font files passed and reported 177 kB first-load JS for the home route. No live performance scores measured. Validate a clean online build before launch.

### Working references

[Portfolio source](https://github.com/connorfurby/my-portfolio) · [Live site](https://www.connorfurby.com/) · [Fiber version pairing](https://r3f.docs.pmnd.rs/getting-started/installation) · [Motion](https://motion.dev/ai-kit) · [Web Vitals](https://web.dev/articles/vitals) · [GitHub portfolio guidance](https://docs.github.com/en/account-and-profile/tutorials/using-your-github-profile-to-enhance-your-resume) · [Bruno Simon](https://bruno-simon.com/) · [Brittany Chiang](https://brittanychiang.com/)
