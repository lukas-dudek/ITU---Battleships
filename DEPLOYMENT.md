# Deployment Guide

## Architecture Overview

This project consists of:
- **Frontend**: Vite + React SPA (`/frontend`)
- **Backend**: Node.js + Express + Socket.IO server (`/backend`)

## Recommended Deployment Strategy

### Frontend → Vercel
### Backend → Railway/Render/Fly.io

**Why?** Your backend uses WebSockets (Socket.IO) and SQLite, which require:
- Long-running connections (WebSockets don't work with Vercel's serverless)
- Persistent storage (SQLite needs a filesystem)

---

## Option 1: Deploy Frontend to Vercel (Recommended)

### Prerequisites
1. Install Vercel CLI: `npm install -g vercel`
2. Have a Vercel account

### Steps

1. **From the project root**, run:
   ```bash
   vercel
   ```

2. Follow the prompts:
   - Link to existing project or create new one
   - The `vercel.json` is already configured to build the frontend

3. **Set environment variables** in Vercel dashboard:
   - `VITE_API_URL` - Your backend URL (e.g., `https://your-backend.railway.app`)
   - `VITE_WS_URL` - Your WebSocket URL (same as backend)

4. Deploy:
   ```bash
   vercel --prod
   ```

### Update Frontend to Use Environment Variables

Make sure your frontend uses these environment variables for API calls:
```typescript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3000';
```

---

## Option 2: Deploy Backend to Railway

Railway is perfect for your backend because it supports:
- ✅ WebSockets
- ✅ Persistent storage (for SQLite)
- ✅ Long-running processes

### Steps

1. **Install Railway CLI**:
   ```bash
   npm install -g @railway/cli
   ```

2. **Login**:
   ```bash
   railway login
   ```

3. **From the `/backend` directory**:
   ```bash
   cd backend
   railway init
   ```

4. **Set environment variables** in Railway dashboard:
   - `PORT` (Railway sets this automatically)
   - `JWT_SECRET` - Your secret key
   - `DATABASE_PATH` - `./data/battleship.db`
   - `NODE_ENV` - `production`
   - `FRONTEND_URL` - Your Vercel frontend URL

5. **Deploy**:
   ```bash
   railway up
   ```

6. **Enable persistent storage** in Railway dashboard:
   - Add a volume mounted at `/app/data` to persist SQLite database

---

## Option 3: Deploy Backend to Render

1. Create a new **Web Service** on Render
2. Connect your GitHub repo
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
4. Add environment variables (same as Railway)
5. Add a **Disk** for persistent storage at `/app/data`

---

## Option 4: Deploy Backend to Fly.io

1. **Install Fly CLI**:
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. **From `/backend` directory**:
   ```bash
   cd backend
   fly launch
   ```

3. **Create a volume for SQLite**:
   ```bash
   fly volumes create battleship_data --size 1
   ```

4. **Update fly.toml** to mount the volume:
   ```toml
   [mounts]
     source = "battleship_data"
     destination = "/data"
   ```

5. **Set secrets**:
   ```bash
   fly secrets set JWT_SECRET=your-secret-here
   fly secrets set FRONTEND_URL=https://your-frontend.vercel.app
   ```

6. **Deploy**:
   ```bash
   fly deploy
   ```

---

## Full Deployment Checklist

### Frontend (Vercel)
- [ ] `vercel.json` is configured ✅ (already done)
- [ ] Environment variables set in Vercel dashboard
- [ ] Frontend code uses `import.meta.env.VITE_API_URL`
- [ ] Deploy with `vercel --prod`

### Backend (Railway/Render/Fly.io)
- [ ] Choose hosting platform
- [ ] Set all environment variables
- [ ] Configure persistent storage for SQLite
- [ ] Update CORS to allow frontend URL
- [ ] Deploy backend
- [ ] Test WebSocket connection

### Final Steps
- [ ] Update frontend env vars with backend URL
- [ ] Redeploy frontend
- [ ] Test the full application
- [ ] Monitor logs for any errors

---

## Alternative: Deploy Everything to Railway

If you want to keep it simple, you can deploy BOTH frontend and backend to Railway:

1. Create two Railway services:
   - One for backend (as described above)
   - One for frontend:
     - **Root Directory**: `frontend`
     - **Build Command**: `npm install && npm run build`
     - **Start Command**: `npx serve -s dist -p $PORT`

2. Railway will give you URLs for both services

---

## Troubleshooting

### CORS Errors
Make sure your backend's CORS configuration includes your frontend URL:
```typescript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}));
```

### WebSocket Connection Failed
- Ensure backend supports WebSocket upgrades
- Check that Socket.IO client uses correct URL
- Verify hosting platform supports WebSockets

### Database Not Persisting
- Ensure persistent volume is mounted
- Check `DATABASE_PATH` points to mounted volume
- Verify write permissions

---

## Questions?

- **Why not deploy backend to Vercel?** Vercel serverless functions have 10s timeout and don't support WebSockets
- **Can I use a different database?** Yes! Consider PostgreSQL on Railway/Render for better scalability
- **Do I need to change my code?** Minimal changes - mainly environment variables and CORS configuration
