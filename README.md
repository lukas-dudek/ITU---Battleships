# Battleship Remake

A modern, real-time multiplayer remake of the classic Battleship board game, built for the ITU course project.


## Overview

This project is a full-stack web application that allows two players to compete in real-time naval warfare. It features a seamless lobby system, interactive fleet deployment, and synchronized turn-based gameplay.

## Features

-   **Real-time Multiplayer**: Powered by **Socket.IO** for instant moves and updates.
-   **Lobby System**:
    -   Create usage-based private/public lobbies.
    -   **Quick Play** matchmaking.
    -   Custom game modes: **Standard** (Classical), **Short** (Faster), **Supershort** (Blitz).
-   **Interactive Gameplay**:
    -   **Drag & Drop Fleet Deployment**: Visual placement with SVG ship assets.
    -   **Smart Controls**: Auto-arrange, ship rotation, and return-to-dock.
    -   **Turn Management**: Server-side timers with auto-switching to prevent stalling.
-   **Social**: In-game chat system.
-   **Persistency**: **SQLite** database for user accounts and match history.

## 🛠️ Tech Stack

### Frontend (`/frontend`)
-   **Framework**: [React 18](https://react.dev/)
-   **Build Tool**: [Vite](https://vitejs.dev/)
-   **Language**: TypeScript
-   **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
-   **State Management**: React Context (`GameProvider`)
-   **Routing**: React Router v7

### Backend (`/backend`)
-   **Runtime**: [Node.js](https://nodejs.org/) (Express)
-   **Real-time**: [Socket.IO](https://socket.io/)
-   **Database**: [SQLite](https://www.sqlite.org/) (via `better-sqlite3`)
-   **Auth**: JWT & Bcrypt

## 🚀 Getting Started

### Prerequisites
-   **Node.js**: v20+
-   **npm**: v10+

### Installation & Run

1.  **Clone the repository**
    ```bash
    git clone <repository_url>
    cd itu_projekt
    ```

2.  **Frontend Setup**
    ```bash
    cd frontend
    npm install
    npm run dev
    # Runs on http://localhost:5173
    ```

3.  **Backend Setup**
    ```bash
    # Open a new terminal
    cd backend
    npm install
    npm run db:init  # Initialize SQLite database
    npm run dev      # Start server with watch mode
    # Runs on http://localhost:3000
    ```

## 📂 Project Structure

```text
itu_projekt/
├── frontend/               # Client-side React application
│   ├── src/
│   │   ├── features/       # Feature-based folder structure
│   │   │   ├── account/    # Authentication & Profiles [Lukáš Dudek]
│   │   │   ├── gameplay/   # Game logic [Robin Jarůšek] & Deployment [Lukáš Dudek]
│   │   │   └── lobby/      # Main Menu & Matchmaking [Jan Raška]
│   │   └── lib/            # Shared utilities (API, Socket)
│   └── ...
├── backend/                # Server-side Application
│   ├── src/
│   │   ├── db/             # Database initialization & templates
│   │   ├── services/       # Game Engine & Logic
│   │   └── socket/         # WebSocket Event Handlers
│   └── ...
└── itu_navrh.pdf           # Original Project Proposal
```

## 👥 Team & Responsibilities

### Jan Raška (xraskaj00)
**Role:** Main Page & Lobby System
- **Main Menu**: Implementation of Quick Play selection and navigation.
- **Lobby System**:
  - UI for creating and browsing public/private lobbies.
  - Interactive waiting room with ready-check mechanism.
  - Real-time updates via WebSocket (players joining, status changes).
- **Leaderboard**: Global ranking display.

### Robin Jarůšek (xjarusr00)
**Role:** Game Logic & Multiplayer Architecture
- **Game Engine**: 
  - Turn-based state management (timer, hit/miss validation).
  - Multiplayer synchronization via Socket.IO.
- **Gameplay UI**:
  - Main game board visualization.
  - Real-time statistics and turn indicators.
  - In-game chat implementation.
  - Game over evaluation and modal.

### Lukáš Dudek (xdudekl00)
**Role:** Ship Deployment & User Features
- **Fleet Management**:
  - **Drag & Drop** placement logic.
  - **Auto-arrange** algorithm for random fleet generation.
  - Ship rotation and validation (bounds checking, collision detection).
- **User Account**:
  - Authentication (Login/Register).
  - Profile statistics (Legacy feature).
