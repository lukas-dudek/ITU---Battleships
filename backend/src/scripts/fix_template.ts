
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Assume run from backend root
const dbPath = './battleship.db';

console.log(`Opening database at ${dbPath}...`);
const db = new Database(dbPath);

try {
  const result = db.prepare(`
    UPDATE game_templates 
    SET ship_sizes = '[3,3,2,2,1,1]', 
        description = 'Classic 10x10 board with 6 ships' 
    WHERE id = 'standard'
  `).run();

  console.log('Update result:', result);
  console.log('✅ Template updated successfully');
} catch (error) {
  console.error('❌ Failed to update template:', error);
}
