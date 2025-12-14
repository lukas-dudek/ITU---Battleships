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
│   │   │   ├── account/    # Authentication & Profiles
│   │   │   ├── gameplay/   # Game logic, Board, Fleets
│   │   │   └── lobby/      # Main Menu & Matchmaking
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

## 👥 Contributors

-   **Robin** - 
-   **Jan** - 
-   **Lukáš** - 
