# Gameplay Feature (Robin)

Owns the in-match experience: fleet placement, dual boards, timers, hit feedback, chat, and any WebSocket-driven updates.

## Directory Map
```
gameplay/
├─ components/
│  ├─ GameBoard.tsx        # Generic 2D grid renderer for self/opponent boards
│  ├─ FleetPanel.tsx       # Displays ship placements / auto-place CTA
│  ├─ TurnInfoPanel.tsx    # Shows phase, current turn, timer, board size
│  └─ ChatPanel.tsx        # Basic chat UI hooked into GameProvider
├─ pages/
│  └─ GameRoomPage.tsx     # Puts everything together for /game/:matchId
└─ README.md
```

## Data & State
- Reads/writes match data through `useGame()` (provided by `src/providers/GameProvider.tsx`).
- `GameProvider` already exposes `connectToMatch`, `fireAt`, `placeFleet`, `sendChat`, and maintains a subscribed `MatchState`.
- Actual backend communication is centralized in `src/lib/api.ts` (`match.*`). Once WebSocket endpoints exist, implement:
  - `fetchState(matchId)` for initial data.
  - `subscribe(matchId, callback)` for live updates.
  - `fire`, `placeFleet`, `sendChat` for actions.

## Workflow
1. Visiting `/game/:matchId` triggers `connectToMatch(matchId)` inside `GameRoomPage`.
2. `GameBoard` duplicates for own/opponent grids; clicking opponent cells calls `fireAt({ x, y })`.
3. `FleetPanel` reserves UI for manual placement controls; call `placeFleet` once the UX is finalized.
4. `ChatPanel` currently stores local messages but still calls `sendChat` so integration later is trivial.

## Extending the Feature
- Add drag-and-drop placement or keyboard navigation by enhancing `GameBoard` and `FleetPanel`.
- Show shot history, last-hit highlight, and streaks using extra components alongside `TurnInfoPanel`.
- Integrate sound/animation hooks once the board state updates via `useEffect`.
