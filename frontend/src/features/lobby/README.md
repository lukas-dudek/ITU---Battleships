# Lobby Feature
**Author:** Jan Raška (xraskaj00)

This module manages the pre-game experience, including matchmaking, lobby creation, and the global leaderboard.

## Directory Map
```
lobby/
├─ components/
│  ├─ GameCreationPanel.tsx   # Custom lobby creation (private/public, modes)
│  ├─ QuickPlayPanel.tsx      # One-click matchmaking entry
│  ├─ LobbyBrowser.tsx        # Real-time list of active lobbies
│  ├─ LobbyWaitingRoom.tsx    # Interactive room for players before start
│  ├─ LeaderboardTable.tsx    # Global player rankings
│  ├─ EditableLobbyName.tsx   # Inline edit component for lobby name
│  ├─ HistoryPreview.tsx      # Dashboard widget for recent games
│  └─ HowToPlayChecklist.tsx  # Tutorial components
├─ pages/
│  ├─ MainMenuPage.tsx        # / - The main dashboard
│  ├─ LeaderboardPage.tsx     # /leaderboard
│  ├─ HistoryPage.tsx         # /history
│  └─ HowToPlayPage.tsx       # /how-to-play
└─ README.md
```

## Features
- **Main Dashboard**: Integrated view of Quick Play, Create Game, and Lobby Browser.
- **Real-time Updates**: 
  - Lobbies update instantly via WebSocket when players join/leave.
  - Game start is synchronized for both players.
- **Matchmaking**: Support for "Quick Play" auto-matching.
- **Custom Lobbies**: Password protection and custom game modes (Standard, Short, Supershort).
