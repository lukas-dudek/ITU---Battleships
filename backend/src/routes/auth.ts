import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { queries } from '../db/database.js';
import { authenticateToken, generateToken, AuthRequest } from '../middleware/auth.js';
import { isValidEmail, isValidPassword, isValidNickname } from '../utils/validators.js';
import type { User, LoginPayload, RegisterPayload, UpdateProfilePayload } from '../types/index.js';

const router = Router();

// Register new user
router.post('/register', async (req, res: Response) => {
    try {
        const { email, nickname, password } = req.body as RegisterPayload;

        // Validation
        if (!isValidEmail(email)) {
            res.status(400).json({ error: 'Invalid email format' });
            return;
        }

        if (!isValidNickname(nickname)) {
            res.status(400).json({ error: 'Nickname must be 3-20 characters long' });
            return;
        }

        if (!isValidPassword(password)) {
            res.status(400).json({ error: 'Password must be at least 6 characters long' });
            return;
        }

        // Check if email already exists
        const existingEmail = queries.getUserByEmail.get(email);
        if (existingEmail) {
            res.status(409).json({ error: 'Email already registered. Try logging in instead.' });
            return;
        }

        // Check if nickname already exists
        const existingNickname = queries.getUserByNickname.get(nickname);
        if (existingNickname) {
            res.status(409).json({ error: 'Nickname already taken. Choose a different one.' });
            return;
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user
        const userId = randomUUID();
        const createdAt = new Date().toISOString();

        queries.createUser.run(userId, email, nickname, passwordHash, 1000, createdAt);

        // Generate token
        const token = generateToken(userId);

        // Return user without password
        const user: User = {
            id: userId,
            email,
            nickname,
            elo: 1000,
            createdAt
        };

        res.status(201).json({ user, token });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Login
router.post('/login', async (req, res: Response) => {
    try {
        const { identifier, password } = req.body as LoginPayload;

        // Find user by email or nickname
        let dbUser: any = queries.getUserByEmail.get(identifier);
        if (!dbUser) {
            dbUser = queries.getUserByNickname.get(identifier);
        }

        if (!dbUser) {
            res.status(401).json({ error: 'Invalid credentials. Check your email/nickname and password.' });
            return;
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, dbUser.password_hash);
        if (!validPassword) {
            res.status(401).json({ error: 'Invalid credentials. Check your email/nickname and password.' });
            return;
        }

        // Generate token
        const token = generateToken(dbUser.id);

        // Return user without password
        const user: User = {
            id: dbUser.id,
            email: dbUser.email,
            nickname: dbUser.nickname,
            avatarUrl: dbUser.avatar_url,
            elo: dbUser.elo,
            createdAt: dbUser.created_at
        };

        res.json({ user, token });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Guest login
router.post('/guest', async (_req, res: Response) => {
    try {
        const userId = randomUUID();
        const nickname = `Guest ${Math.floor(Math.random() * 10000)}`;
        const email = `guest_${userId}@temp.local`; // Placeholder
        const passwordHash = await bcrypt.hash('guest', 10); // Placeholder
        const createdAt = new Date().toISOString();

        // Create user with is_guest = 1
        queries.createGuestUser.run(userId, email, nickname, passwordHash, createdAt);

        // Generate token
        const token = generateToken(userId);

        // Return user object
        const user: User = {
            id: userId,
            email,
            nickname,
            elo: 1000,
            createdAt
        };

        res.json({ user, token });
    } catch (error) {
        console.error('Guest login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get current user profile (protected)
router.get('/profile', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const dbUser: any = queries.getUserById.get(req.userId!);

        if (!dbUser) {
            res.status(404).json({ error: 'User not found' });
            return;
        }

        const user: User = {
            id: dbUser.id,
            email: dbUser.email,
            nickname: dbUser.nickname,
            avatarUrl: dbUser.avatar_url,
            elo: dbUser.elo,
            createdAt: dbUser.created_at
        };

        res.json(user);
    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update user profile (protected)
router.put('/profile', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
        const { nickname, avatarUrl, preferences } = req.body as UpdateProfilePayload;

        // Validate nickname if provided
        if (nickname && !isValidNickname(nickname)) {
            res.status(400).json({ error: 'Nickname must be 3-20 characters long' });
            return;
        }

        // Check if nickname is taken by another user
        if (nickname) {
            const existing: any = queries.getUserByNickname.get(nickname);
            if (existing && existing.id !== req.userId) {
                res.status(409).json({ error: 'Nickname already taken' });
                return;
            }
        }

        // Update user
        const preferencesJson = preferences ? JSON.stringify(preferences) : null;
        queries.updateUserProfile.run(
            nickname || null,
            avatarUrl || null,
            preferencesJson,
            req.userId!
        );

        // Fetch updated user
        const dbUser: any = queries.getUserById.get(req.userId!);
        const user: User = {
            id: dbUser.id,
            email: dbUser.email,
            nickname: dbUser.nickname,
            avatarUrl: dbUser.avatar_url,
            elo: dbUser.elo,
            createdAt: dbUser.created_at
        };

        res.json(user);
    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
