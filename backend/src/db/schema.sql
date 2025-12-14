-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  nickname TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  avatar_url TEXT,
  elo INTEGER DEFAULT 1000,
  created_at TEXT NOT NULL,
  preferences TEXT DEFAULT '{}',
  is_guest INTEGER DEFAULT 0
);

-- Game templates
CREATE TABLE IF NOT EXISTS game_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  board_size INTEGER NOT NULL,
  time_per_turn_seconds INTEGER NOT NULL,
  description TEXT NOT NULL,
  ship_sizes TEXT NOT NULL -- JSON array of ship sizes
);

-- Games history
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  player1_id TEXT NOT NULL,
  player2_id TEXT NOT NULL,
  winner_id TEXT,
  player1_shots INTEGER DEFAULT 0,
  player2_shots INTEGER DEFAULT 0,
  player1_hits INTEGER DEFAULT 0,
  player2_hits INTEGER DEFAULT 0,
  player1_ships_sunk INTEGER DEFAULT 0,
  player2_ships_sunk INTEGER DEFAULT 0,
  turns INTEGER DEFAULT 0,
  duration_seconds INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  finished_at TEXT,
  FOREIGN KEY (player1_id) REFERENCES users(id),
  FOREIGN KEY (player2_id) REFERENCES users(id),
  FOREIGN KEY (winner_id) REFERENCES users(id),
  FOREIGN KEY (template_id) REFERENCES game_templates(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_games_player1 ON games(player1_id);
CREATE INDEX IF NOT EXISTS idx_games_player2 ON games(player2_id);
CREATE INDEX IF NOT EXISTS idx_games_finished_at ON games(finished_at);
CREATE INDEX IF NOT EXISTS idx_users_elo ON users(elo DESC);

-- Insert default game templates
INSERT OR IGNORE INTO game_templates (id, name, board_size, time_per_turn_seconds, description, ship_sizes) VALUES
  ('standard', 'Standard', 10, 30, 'Classic 10x10 board with 6 ships', '[3,3,2,2,1,1]'),
  ('short', 'Short', 8, 20, 'Faster 8x8 board with 4 ships', '[4,3,3,2]'),
  ('supershort', 'Super Short', 6, 15, 'Quick 6x6 board with 3 ships', '[3,2,2]');
