# MediBot AI — Deployment Guide (GitHub Pages + Render)

> Important: GitHub Pages hosts static frontend assets only and cannot run FastAPI. Deploy the Python backend to Render and the React frontend to GitHub Pages, then connect them via `VITE_API_BASE_URL` and `CORS_ORIGINS`.

## 1. Account & Repository Setup (New GitHub Account)

1. Sign in to GitHub using your **new GitHub account** in your browser or via official GitHub CLI (`gh auth login`). Never reuse an existing personal/work account or share passwords in chat.
2. Create a new public repository named **`MediBot-AI`**.
3. Push this local repository to your new remote:
   ```powershell
   git remote add origin https://github.com/<NEW_USERNAME>/MediBot-AI.git
   git push -u origin main
   ```

## 2. Deploy the FastAPI Backend on Render

1. Sign in to [Render](https://render.com) and select **New + -> Blueprint** (or **Web Service**) connected to your `MediBot-AI` repository.
2. If creating a Web Service manually, configure:
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
3. Configure Environment Variables on Render:
   - `GEMINI_API_KEY`: Your Google AI Studio Gemini API key
   - `GEMINI_MODEL`: `gemini-3.5-flash-lite` (or another supported Gemini model)
   - `CORS_ORIGINS`: `https://<NEW_USERNAME>.github.io` (exact origin without trailing slash; include `,http://localhost:5173` only if testing locally against Render)
   - `APP_ENV`: `production`
4. Deploy and verify the public health endpoint:
   ```text
   https://<your-render-service>.onrender.com/api/health
   ```
   Confirm `status` is `"ok"` and `ai_configured` is `true`.

## 3. Configure & Deploy the Frontend on GitHub Pages

1. In your GitHub repository (`https://github.com/<NEW_USERNAME>/MediBot-AI`):
   - Go to **Settings -> Pages -> Build and deployment -> Source** and select **GitHub Actions**.
   - Go to **Settings -> Secrets and variables -> Actions -> Variables** and create a repository variable:
     - Name: `VITE_API_BASE_URL`
     - Value: `https://<your-render-service>.onrender.com` (no trailing slash)
2. Trigger `.github/workflows/deploy.yml` (push to `main` or run **Actions -> Deploy Frontend to GitHub Pages -> Run workflow**).
3. Wait for both `build-and-test` and `deploy` jobs to pass.
4. Visit your live website:
   ```text
   https://<NEW_USERNAME>.github.io/MediBot-AI/
   ```
5. Verify in the browser UI that the sidebar status indicator reads **AI Service Online** and test a medical question.
