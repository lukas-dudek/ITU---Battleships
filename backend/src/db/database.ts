import Database from 'better-sqlite3';
import { readFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

dotenv.config();


const currentFilename = fileURLToPath(import.meta.url);
const scriptDir = dirname(currentFilename);

const dbPath = process.env.DATABASE_PATH || './battleship.db';

// Ensure database directory exists
const dbDir = dirname(dbPath);
mkdirSync(dbDir, { recursive: true });

// Initialize database
export const db: Database.Database = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Query objects (will be initialized after schema)
export let queries: any = {};

// Initialize schema
export function initializeDatabase() {
  const schema = readFileSync(join(scriptDir, 'schema.sql'), 'utf-8');
  db.exec(schema);
  console.log('✅ Database initialized');

  // Now prepare statements after schema is created
  queries = {
    // User queries
    getUserById: db.prepare('SELECT * FROM users WHERE id = ?'),
    getUserByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    getUserByNickname: db.prepare('SELECT * FROM users WHERE nickname = ?'),
    createUser: db.prepare(`
      INSERT INTO users (id, email, nickname, password_hash, elo, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `),
    createGuestUser: db.prepare(`
      INSERT INTO users (id, email, nickname, password_hash, elo, created_at, is_guest)
      VALUES (?, ?, ?, ?, 1000, ?, 1)
    `),
    updateUserProfile: db.prepare(`
      UPDATE users 
      SET nickname = COALESCE(?, nickname),
          avatar_url = ?,
          preferences = ?
      WHERE id = ?
    `),
    updateUserElo: db.prepare('UPDATE users SET elo = ? WHERE id = ?'),

    // Game template queries
    getAllTemplates: db.prepare('SELECT * FROM game_templates'),
    getTemplateById: db.prepare('SELECT * FROM game_templates WHERE id = ?'),

    // Game queries
    createGame: db.prepare(`
      INSERT INTO games (
        id, template_id, player1_id, player2_id, 
        created_at
      ) VALUES (?, ?, ?, ?, ?)
    `),
    updateGameStats: db.prepare(`
      UPDATE games SET
        player1_shots = ?,
        player2_shots = ?,
        player1_hits = ?,
        player2_hits = ?,
        player1_ships_sunk = ?,
        player2_ships_sunk = ?,
        turns = ?,
        duration_seconds = ?,
        winner_id = ?,
        finished_at = ?
      WHERE id = ?
    `),
    getGamesByUser: db.prepare(`
      SELECT * FROM games 
      WHERE (player1_id = ? OR player2_id = ?)
      AND finished_at IS NOT NULL
      ORDER BY finished_at DESC
      LIMIT ?
    `),
    getUserStats: db.prepare(`
      SELECT 
        COUNT(*) as total_games,
        SUM(CASE WHEN winner_id = ? THEN 1 ELSE 0 END) as wins,
        AVG(CASE 
          WHEN player1_id = ? THEN 
            CASE WHEN player1_shots > 0 THEN (player1_hits * 100.0 / player1_shots) ELSE 0 END
          ELSE 
            CASE WHEN player2_shots > 0 THEN (player2_hits * 100.0 / player2_shots) ELSE 0 END
        END) as avg_accuracy,
        AVG(CASE WHEN winner_id = ? THEN turns ELSE NULL END) as avg_turns_to_win,
        AVG(CASE 
          WHEN player1_id = ? THEN player1_ships_sunk
          ELSE player2_ships_sunk
        END) as avg_ships_sunk
      FROM games
      WHERE (player1_id = ? OR player2_id = ?)
      AND finished_at IS NOT NULL
    `),

    // Leaderboard
    getLeaderboard: db.prepare(`
      SELECT 
        nickname,
        elo,
        (SELECT COUNT(*) FROM games WHERE (player1_id = users.id OR player2_id = users.id) AND finished_at IS NOT NULL) as games_played,
        (SELECT COUNT(*) FROM games WHERE winner_id = users.id) as wins
      FROM users
      WHERE (SELECT COUNT(*) FROM games WHERE (player1_id = users.id OR player2_id = users.id) AND finished_at IS NOT NULL) > 0
      ORDER BY elo DESC
      LIMIT ?
    `)
  };
}


export default db;
