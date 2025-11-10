# Battleship Frontend Workspace

This repository hosts the React + TypeScript client for our Battleship remake. The team splits the UI into three feature verticals (Account, Lobby, Gameplay) that share one API surface and design system.

## Tech Stack
- React 18 + TypeScript (Vite build)
- React Router for nested layouts and protected routes
- Tailwind CSS v4 for styling
- Context providers for auth (`AuthProvider`) and live match data (`GameProvider`)

## Repository Layout
```
.
├─ frontend/                 # Vite project root
│  ├─ src/
│  │  ├─ app/                # Router + layouts
│  │  ├─ components/         # Shared UI primitives
│  │  │  └─ feedback/        # EmptyState + future loading/error indicators
│  │  ├─ features/
│  │  │  ├─ account/         # Lukáš – auth, profile, stats
│  │  │  ├─ lobby/           # Jan – main menu, leaderboards, history
│  │  │  └─ gameplay/        # Robin – boards, timers, chat
│  │  ├─ lib/                # api.ts, shared helpers, types
│  │  └─ providers/          # App-level contexts
│  ├─ docs/architecture-plan.md
│  └─ ...
├─ itu_navrh.pdf / .txt      # Original proposal
└─ README.md                 # You are here
```

Each feature folder now contains its own README that documents the screens, components, and integration points owned by that teammate. Reusable user-feedback widgets live under `src/components/feedback` (e.g., `EmptyState` for “no data yet” placeholders); expand this folder with loading spinners, error banners, or toast components as the UI grows.

## Getting Started
### Prerequisites
- Node.js 20+ (download from https://nodejs.org or via `nvm install 20`)
- npm 10+ (bundled with Node; update using `npm install -g npm`)

```bash
cd frontend
npm install
npm run dev        # local dev server with HMR
npm run build      # type-check + production bundle to dist/
```

The default route guard only enforces authentication outside of development so everyone can develop independent slices before the backend is connected.

## Shared Conventions
- Import shared modules via the `@/` alias.
- Use the unified API surface (`src/lib/api.ts`) so backend wiring only happens in one place.
- Keep feature-specific logic inside its folder to minimize merge conflicts.
- When integrating backend data, replace the placeholder implementations but maintain the same method signatures to avoid cross-team refactors.
