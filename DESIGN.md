# LifeFlow visual system

## Web operations desk & workflow atlas

The deployed Next.js app pairs bone (`#E6E0D3`), warm paper (`#F3EFE6`), ink (`#0E0D0B`), night (`#0B0A09`), stone (`#6F695D` / `#8C867A`) and one vermilion accent (`#F0421C`) with self-hosted Instrument Serif, Geist and Geist Mono typography. Hairline rules, pill badges and procedural 2D-canvas workflow plates connect the interactive landing atlas, authentication screens and administrative operations console with zero external runtime assets.

The landing page wraps forty-eight procedural plates (three per everyday Philippine workflow: Capture, Orchestrate and Observe) onto an interactive 3D paper globe rendered in three draw calls. Visitors can drag the endless plane in any direction with inertia and velocity-driven lens curvature, fly directly into any plate to open its in-page workflow dialog, or scroll from the day horizon over a pinned panning wall into a night index, practice ledger, operational trace and rising finale. Under `prefers-reduced-motion: reduce` or without WebGL2, the site degrades cleanly to a still frame or tilted contact-sheet dome and a flat sixteen-card workflow grid without pinning.

Account forms use a split night-and-bone editorial layout on desktop and a single column on mobile. The operations console prioritizes high-contrast metrics, clear navigation, hairline tables, explicit errors and empty states while preserving Supabase authentication, account verification and backend API operations.

Run locally with `npm run admin` and open `http://localhost:3000`. Validate with `npm run build:admin`, `npm run typecheck` and `npm run lint`.

## Native mobile app

A person checks tomorrow's responsibilities on a phone at the kitchen table in daylight, then checks a reminder in a dim commute. Follow the device theme with a manual override.

The native Expo app retains its existing indigo accents, ink text, pale slate surfaces and green completion states. Mobile tokens use the brief's #6366F1 primary, #8B5CF6 secondary, #22C55E success, #0B1020 dark and #F8FAFC light. System typography with 32/24/18/16/13 sizes and strong label contrast. Rounded action buttons have at least 44px targets. Rows and section spacing establish hierarchy; cards group distinct actions. No decorative motion or sensitive push previews. Forms remain inline, with explicit pending and failure states.
