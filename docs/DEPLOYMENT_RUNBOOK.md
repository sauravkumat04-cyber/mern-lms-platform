# Cloud Deployment & Verification Runbook (Atlas + Render + Vercel)

## 1. MongoDB Atlas Setup
1. Create a free M0 cluster in MongoDB Atlas.
2. Under **Database Access**, create a least-privilege app user (`readWrite` on your LMS database).
3. Under **Network Access**, allow Render egress IPs (or `0.0.0.0/0` if dynamic IPs are used on free tier).
4. Copy the `mongodb+srv://...` connection string for `MONGO_URI`.

## 2. Cloudinary Setup
1. Create a free Cloudinary account.
2. Copy `Cloud Name`, `API Key`, and `API Secret` from the dashboard.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` on Render.

## 3. Render Deployment (`/server`)
1. Create a **New Web Service** (or **New Blueprint** using `render.yaml` in the repo root) connected to your public GitHub repository.
2. Set **Root Directory** to `server`.
3. **Build Command:** `npm install`
4. **Start Command:** `npm start`
5. **Health Check Path:** `/api/health`
6. Set Environment Variables (if using `render.yaml`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are auto-generated):
   - `NODE_ENV=production`
   - `PORT=10000`
   - `MONGO_URI=<your-atlas-uri>`
   - `JWT_ACCESS_SECRET=<64-char-random-hex>`
   - `JWT_REFRESH_SECRET=<64-char-different-random-hex>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `CLOUDINARY_CLOUD_NAME=...`
   - `CLOUDINARY_API_KEY=...`
   - `CLOUDINARY_API_SECRET=...`

> **Cross-Origin Cookie Note:** When `NODE_ENV=production`, the Express server automatically sets `httpOnly: true`, `secure: true`, and `sameSite: 'none'` on refresh/access cookies and enables `trust proxy` (`app.set('trust proxy', 1)`) so Render's TLS reverse proxy preserves secure cookies and client IPs for rate limiting.

## 4. Vercel Deployment (`/client`)
1. Import the same GitHub repository in Vercel.
2. Set **Root Directory** to `client`.
3. **Framework Preset:** Vite (`npm run build`, output `dist`).
4. Set Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api/v1`
5. Deploy and copy your `https://<your-vercel-app>.vercel.app` URL back into Render's `CLIENT_URL` env var.

## 5. Post-Deploy Verification
```bash
curl -s https://<your-render-service>.onrender.com/api/health
```
Expected response: `{"status":"ok","dbState":"connected",...}`
