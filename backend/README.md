# Battleship Backend Server

Node.js/Express backend server for the Battleship game with real-time gameplay via WebSocket.

## Features

- 🔐 **Authentication**: JWT-based auth with bcrypt password hashing
- 📊 **Stats Tracking**: Game history, win rates, accuracy, streaks
- 🎮 **Matchmaking**: ELO-based matchmaking system
- ⚡ **Real-time Gameplay**: WebSocket support via Socket.IO
- 🏆 **Leaderboard**: Global rankings by ELO rating
- 💾 **Database**: SQLite for simple, file-based storage

## Tech Stack

- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Real-time**: Socket.IO
- **Database**: SQLite (better-sqlite3)
- **Authentication**: JWT + bcrypt
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 20+ and npm 10+

### Installation

```bash
cd backend
npm install
```

### Configuration

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Environment variables:
- `PORT` - Server port (default: 3000)
- `JWT_SECRET` - Secret key for JWT signing
- `DATABASE_PATH` - SQLite database file path
- `NODE_ENV` - Environment (development/production)
- `FRONTEND_URL` - Frontend URL for CORS

### Running the Server

```bash
# Development mode with auto-reload
npm run dev

# Production build
npm run build
npm start
```

The server will start on `http://localhost:3000`

## API Documentation

### Authentication Endpoints

#### POST `/api/auth/register`
Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "nickname": "player123",
  "password": "securepass"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "nickname": "player123",
    "elo": 1000,
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "token": "jwt-token"
}
```

#### POST `/api/auth/login`
Login with email/nickname and password.

**Request:**
```json
{
  "identifier": "user@example.com",
  "password": "securepass"
}
```

**Response:**
```json
{
  "user": { ... },
  "token": "jwt-token"
}
```

#### GET `/api/auth/profile`
Get current user profile (requires authentication).

**Headers:**
```
Authorization: Bearer <token>
```

#### PUT `/api/auth/profile`
Update user profile (requires authentication).

**Request:**
```json
{
  "nickname": "newNickname",
  "avatarUrl": "https://example.com/avatar.jpg"
}
```

### Stats Endpoints

#### GET `/api/stats/snapshot`
Get user statistics summary (requires authentication).

**Response:**
```json
{
  "gamesPlayed": 42,
  "gamesWon": 25,
  "winRate": 60,
  "accuracy": 45,
  "avgTurnsToWin": 35,
  "shipsSunkPerGame": 3.5,
  "bestStreak": 7,
  "currentStreak": 3
}
```

#### GET `/api/stats/history`
Get game history (requires authentication).

**Query params:**
- `limit` - Number of games to return (default: 50)

### Lobby Endpoints

#### POST `/api/lobby/quick-play`
Join matchmaking queue (requires authentication).

**Request:**
```json
{
  "variant": "standard",
  "ranked": true,
  "allowGuests": false
}
```

**Response:**
```json
{
  "ticketId": "uuid",
  "estimatedWaitSeconds": 15
}
```

#### GET `/api/lobby/templates`
Get available game templates.

#### GET `/api/lobby/leaderboard`
Get global leaderboard.

**Query params:**
- `limit` - Number of entries (default: 100)

### Match Endpoints

#### GET `/api/match/:matchId/state`
Get current match state (requires authentication).

## WebSocket Events

### Client → Server

#### `join-match`
Join a match room.
```json
{ "matchId": "uuid" }
```

#### `place-fleet`
Submit fleet placement.
```json
{
  "matchId": "uuid",
  "layout": [
    {
      "id": "ship1",
      "start": { "x": 0, "y": 0 },
      "orientation": "horizontal",
      "size": 5
    }
  ]
}
```

#### `fire-shot`
Fire at coordinates.
```json
{
  "matchId": "uuid",
  "coordinates": { "x": 3, "y": 5 }
}
```

#### `send-chat`
Send chat message.
```json
{
  "matchId": "uuid",
  "message": "Good game!"
}
```

### Server → Client

#### `match-found`
Matchmaking found a match.
```json
{ "matchId": "uuid" }
```

#### `match-update`
Game state updated.
```json
{
  "id": "uuid",
  "status": "in-progress",
  "currentTurn": "self",
  "timerSeconds": 25,
  "boardSize": 10,
  "ownBoard": [...],
  "opponentBoard": [...],
  "fleet": [...],
  "opponentFleetEstimate": [...]
}
```

#### `shot-result`
Result of fired shot.
```json
{
  "hit": true,
  "sunk": true,
  "shipId": "ship1",
  "gameOver": false
}
```

#### `chat-message`
New chat message.
```json
{
  "id": "uuid",
  "sender": "opponent",
  "sentAt": "2024-01-01T00:00:00.000Z",
  "body": "Good game!"
}
```

#### `game-over`
Game finished.
```json
{ "winnerId": "uuid" }
```

## Database Schema

### Users Table
- `id` - UUID primary key
- `email` - Unique email
- `nickname` - Unique nickname
- `password_hash` - Bcrypt hash
- `avatar_url` - Optional avatar URL
- `elo` - ELO rating (default: 1000)
- `created_at` - Account creation timestamp

### Games Table
- `id` - UUID primary key
- `template_id` - Game template reference
- `player1_id`, `player2_id` - Player references
- `winner_id` - Winner reference
- Statistics: shots, hits, ships sunk, turns, duration
- `created_at`, `finished_at` - Timestamps

### Game Templates Table
- `id` - Template ID
- `name` - Template name
- `board_size` - Board dimensions
- `time_per_turn_seconds` - Turn timer
- `description` - Template description
- `ship_sizes` - JSON array of ship sizes

## Development

### Project Structure

```
backend/
├── src/
│   ├── db/
│   │   ├── schema.sql          # Database schema
│   │   └── database.ts         # Database connection & queries
│   ├── middleware/
│   │   └── auth.ts             # JWT authentication
│   ├── routes/
│   │   ├── auth.ts             # Auth endpoints
│   │   ├── stats.ts            # Stats endpoints
│   │   ├── lobby.ts            # Lobby endpoints
│   │   └── match.ts            # Match endpoints
│   ├── services/
│   │   ├── matchmaking.ts      # Matchmaking queue
│   │   └── gameEngine.ts       # Game logic
│   ├── socket/
│   │   └── gameSocket.ts       # WebSocket handlers
│   ├── types/
│   │   └── index.ts            # TypeScript types
│   ├── utils/
│   │   ├── validators.ts       # Input validation
│   │   └── eloCalculator.ts    # ELO rating
│   └── server.ts               # Main server file
├── package.json
├── tsconfig.json
└── .env
```

## License

MIT
