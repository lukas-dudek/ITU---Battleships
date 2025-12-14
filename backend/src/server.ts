import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './db/database.js';
import { setupGameSocket } from './socket/gameSocket.js';

// Import routes
import authRoutes from './routes/auth.js';
import statsRoutes from './routes/stats.js';
import lobbyRoutes from './routes/lobby.js';
import matchRoutes from './routes/match.js';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Parse allowed origins (comma-separated)
const allowedOrigins = FRONTEND_URL.split(',').map(url => url.trim());

console.log('🔧 CORS Configuration:');
console.log('   FRONTEND_URL env var:', FRONTEND_URL);
console.log('   Allowed origins:', allowedOrigins);

// Initialize Express app
const app = express();
const httpServer = createServer(app);

// Initialize Socket.IO
const io = new SocketIOServer(httpServer, {
    cors: {
        origin: (origin, callback) => {
            // Allow requests with no origin (like mobile apps or curl)
            if (!origin) return callback(null, true);
            
            // Allow any localhost origin for development
            if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
                return callback(null, true);
            }
            
            // Check if origin is in allowed list
            if (allowedOrigins.includes(origin)) {
                callback(null, true);
            }
            // Allow any vercel.app domain as a workaround
            else if (origin.endsWith('.vercel.app')) {
                console.log('✅ Allowing Vercel WS domain:', origin);
                callback(null, true);
            }
            else {
                console.log('❌ Blocked WS origin:', origin);
                callback(null, false);
            }
        },
        methods: ['GET', 'POST'],
        credentials: true
    }
});

// Middleware
app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl)
        if (!origin) return callback(null, true);
        
        // Allow any localhost origin for development
        if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
            return callback(null, true);
        }
        
        // Check if origin is in allowed list
        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        // Allow any vercel.app domain as a workaround
        else if (origin.endsWith('.vercel.app')) {
            console.log('✅ Allowing Vercel domain:', origin);
            callback(null, true);
        }
        else {
            console.log('❌ Blocked origin:', origin);
            console.log('   Allowed origins:', allowedOrigins);
            callback(null, false);
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 200
}));
app.use(express.json());

// Request logging
app.use((_req, _res, next) => {
    console.log(`${_req.method} ${_req.path}`);
    next();
});

// Health check
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/lobby', lobbyRoutes);
app.use('/api/match', matchRoutes);

// 404 handler
app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Initialize database
try {
    initializeDatabase();
} catch (error) {
    console.error('Failed to initialize database:', error);
    process.exit(1);
}

// Setup WebSocket handlers
setupGameSocket(io);

// Start server
httpServer.listen(PORT, () => {
    console.log('');
    console.log('🚀 Battleship Backend Server');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📡 HTTP Server: http://localhost:${PORT}`);
    console.log(`🔌 WebSocket: ws://localhost:${PORT}`);
    console.log(`🌐 Frontend: ${FRONTEND_URL}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    console.log('Available endpoints:');
    console.log('  POST   /api/auth/register');
    console.log('  POST   /api/auth/login');
    console.log('  GET    /api/auth/profile');
    console.log('  PUT    /api/auth/profile');
    console.log('  GET    /api/stats/snapshot');
    console.log('  GET    /api/stats/history');
    console.log('  POST   /api/lobby/quick-play');
    console.log('  GET    /api/lobby/templates');
    console.log('  GET    /api/lobby/leaderboard');
    console.log('  GET    /api/match/:matchId/state');
    console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('\nSIGINT received, shutting down gracefully...');
    httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});
