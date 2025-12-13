
import { db } from './database.js';

try {
    console.log('🔄 Running migration: Add is_guest column...');
    db.prepare('ALTER TABLE users ADD COLUMN is_guest INTEGER DEFAULT 0').run();
    console.log('✅ Migration successful');
} catch (error: any) {
    if (error.message.includes('duplicate column name')) {
        console.log('ℹ️ Column already exists, skipping.');
    } else {
        console.error('❌ Migration failed:', error);
    }
}
