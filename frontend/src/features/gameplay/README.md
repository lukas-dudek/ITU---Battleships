# Gameplay Feature
**Authors:** 
- **Robin Jarůšek (xjarusr00)**: Game Logic, Multiplayer Sync, Board State
- **Lukáš Dudek (xdudekl00)**: Ship Deployment Phase (Drag & Drop, Auto-arrange)

This module handles the core real-time battleship experience, from fleet deployment to the final game over screen.

## Directory Map
```
gameplay/
├─ components/
│  ├─ GameBoard.tsx        # Interactive grid for Deployment and Battle [Robin]
│  ├─ FleetPanel.tsx       # Fleet management & Auto-arrange logic [Lukáš]
│  ├─ ShipDock.tsx         # Drag & Drop container for unplaced ships [Lukáš]
│  ├─ ShipSprite.tsx       # SVG rendering of ships [Lukáš]
│  ├─ TurnInfoPanel.tsx    # Turn timer and status indicator [Robin]
│  ├─ MatchStatsPanel.tsx  # Live hit/miss statistics [Robin]
│  ├─ ChatPanel.tsx        # In-game real-time chat [Robin]
│  └─ GameOverModal.tsx    # End game summary screen [Robin]
├─ pages/
│  └─ GameRoomPage.tsx     # Main controller for the game session [Robin & Lukáš]
└─ README.md
```

## Features
- **Deployment Phase (Lukáš)**: 
    - Full drag-and-drop ship placement.
    - Ship rotation and validation logic.
    - "Auto Arrange" for quick random placement.
- **Battle Phase (Robin)**:
    - Real-time turn management with server-side authorized shots.
    - Dual board view (Own Fleet vs. Enemy Radar).
    - Hit/Miss animations and state updates.
    - Application of game rules (sinking ships, winning conditions).
