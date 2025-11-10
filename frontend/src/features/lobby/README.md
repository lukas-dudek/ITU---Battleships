# Lobby Feature (Jan)

This vertical covers the main entry experience: quick matchmaking, custom game creation, headline stats/previews, leaderboard, history list, and how-to-play content.

## Directory Map
```
lobby/
├─ components/
│  ├─ GameCreationPanel.tsx   # Custom lobby template selector
│  ├─ QuickPlayPanel.tsx      # Ranked/guest toggles + CTA
│  ├─ HistoryPreview.tsx      # Mini list of recent matches
│  ├─ LeaderboardTable.tsx    # Reusable ranking table
│  └─ HowToPlayChecklist.tsx  # UX checklist cards
├─ pages/
│  ├─ MainMenuPage.tsx        # Dashboard that combines the panels
│  ├─ LeaderboardPage.tsx
│  ├─ HistoryPage.tsx
│  └─ HowToPlayPage.tsx
└─ README.md
```

## Routing
- `/` (index) → `MainMenuPage` (protected).
- `/leaderboard`, `/history` → dedicated protected screens.
- `/how-to-play` → public route so curious visitors can read rules without signing in.

## Data Dependencies
- Uses `api.lobby.*` helpers (`quickPlay`, `createGame`, `fetchTemplates`, `leaderboard`) defined in `src/lib/api.ts`.
- Until the backend exists, the panels render placeholders or optimistic stubs. Replace the functions with real fetch/WebSocket calls to enable production data.

## Implementation Notes
1. Keep reusable pieces (filters, tables, cards) inside `components/` so they can be imported by other pages without duplication.
2. For matchmaking:
   - Trigger `api.lobby.quickPlay` from `QuickPlayPanel`, then redirect to `/game/:matchId` when a ticket resolves.
   - Display estimated wait or errors via component state (already scaffolded).
3. For custom games:
   - Fetch templates on mount, allow toggling invite-only/password fields, and call `api.lobby.createGame`.
4. The history filters in `HistoryPage` currently show placeholders—replace them with actual inputs and list rendering once `stats.fetchHistory` is live.
