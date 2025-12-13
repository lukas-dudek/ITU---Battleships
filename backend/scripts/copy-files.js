import { cpSync, mkdirSync } from 'fs';
import { dirname } from 'path';

// Ensure dist/db directory exists
mkdirSync('dist/db', { recursive: true });

// Copy schema.sql to dist
cpSync('src/db/schema.sql', 'dist/db/schema.sql');

console.log('✅ Copied schema.sql to dist/db/');
