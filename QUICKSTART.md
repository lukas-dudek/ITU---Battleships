# Quick Start: Deploying to Vercel

## TL;DR - The Problem

You have:
- ✅ **Frontend**: Vite + React (can deploy to Vercel)
- ❌ **Backend**: Node.js + WebSockets + SQLite (CANNOT deploy to Vercel)

**Why backend won't work on Vercel:**
1. Vercel serverless functions have 10-second timeout
2. WebSockets (Socket.IO) don't work with serverless
3. SQLite requires persistent filesystem

## Solution: Split Deployment

### Frontend → Vercel ✅
### Backend → Railway/Render/Fly.io ✅

---

## Step-by-Step Guide

### 1️⃣ Deploy Backend First (Choose One Platform)

#### Option A: Railway (Easiest)
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# From backend directory
cd backend
railway init

# Deploy
railway up
```

**Configure in Railway Dashboard:**
- Add environment variables (see backend/.env.example)
- Add a **Volume** at `/app/data` for SQLite persistence
- Copy your Railway URL (e.g., `https://your-app.railway.app`)

#### Option B: Render
1. Go to [render.com](https://render.com)
2. Create **New Web Service**
3. Connect your GitHub repo
4. Settings:
   - Root Directory: `backend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
5. Add environment variables
6. Add **Disk** at `/app/data`

#### Option C: Fly.io
```bash
# Install Fly CLI
curl -L https://fly.io/install.sh | sh

# From backend directory
cd backend
fly launch

# Create volume
fly volumes create battleship_data --size 1

# Deploy
fly deploy
```

---

### 2️⃣ Deploy Frontend to Vercel

```bash
# Install Vercel CLI (if not already installed)
npm install -g vercel

# From project root
vercel
```

**When prompted:**
- Project name: Choose a name
- Directory: `.` (current directory)
- The `vercel.json` is already configured ✅

**Set Environment Variables in Vercel Dashboard:**

Go to your project → Settings → Environment Variables:

```
VITE_API_URL = https://your-backend.railway.app/api
VITE_WS_URL = https://your-backend.railway.app
```

**Redeploy:**
```bash
vercel --prod
```

---

### 3️⃣ Update Backend CORS

In your backend, update the CORS configuration to allow your Vercel frontend:

**File:** `backend/src/server.ts` (or wherever CORS is configured)

```typescript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
```

**Set in Railway/Render/Fly.io:**
```
FRONTEND_URL = https://your-app.vercel.app
```

Redeploy backend after setting this.

---

## Testing Your Deployment

1. **Test Backend:**
   ```bash
   curl https://your-backend.railway.app/api/lobby/templates
   ```

2. **Test Frontend:**
   - Visit `https://your-app.vercel.app`
   - Open browser console
   - Look for WebSocket connection messages

3. **Test Full Flow:**
   - Register/login
   - Join a game
   - Check that WebSocket events work

---

## Files Changed

✅ **Created:**
- `vercel.json` - Vercel configuration for frontend
- `frontend/.env.example` - Environment variable template
- `DEPLOYMENT.md` - Detailed deployment guide
- `QUICKSTART.md` - This file

✅ **Modified:**
- `frontend/src/lib/api.ts` - Now uses `VITE_API_URL` env var
- `frontend/src/lib/socketClient.ts` - Now uses `VITE_WS_URL` env var

---

## Common Issues

### ❌ CORS Error
**Solution:** Make sure `FRONTEND_URL` is set in backend environment variables

### ❌ WebSocket Connection Failed
**Solution:** Verify `VITE_WS_URL` is set correctly in Vercel

### ❌ Database Not Persisting
**Solution:** Ensure volume/disk is mounted at `/app/data` in backend hosting

### ❌ 404 on Frontend Routes
**Solution:** Already handled by `vercel.json` rewrites ✅

---

## Cost Estimate

- **Vercel**: Free tier (plenty for this project)
- **Railway**: $5/month (500 hours free for hobby plan)
- **Render**: Free tier available (spins down after inactivity)
- **Fly.io**: Free tier (3 shared-cpu VMs)

---

## Need Help?

1. Check `DEPLOYMENT.md` for detailed instructions
2. Check backend logs in Railway/Render/Fly.io dashboard
3. Check Vercel deployment logs
4. Verify all environment variables are set correctly

---

## Alternative: Deploy Everything to Railway

If you don't want to use Vercel at all:

```bash
# Create two Railway services
railway init  # For backend
railway init  # For frontend (in separate directory)
```

**Frontend on Railway:**
- Build Command: `cd frontend && npm install && npm run build`
- Start Command: `cd frontend && npx serve -s dist -p $PORT`

This is simpler but costs more (two Railway services instead of one).
