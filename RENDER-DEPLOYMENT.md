# M-Shwari Render deployment

## Render Web Service settings

Use the repository root as **Root Directory** (leave it blank).

- Build Command: `npm run build`
- Start Command: `npm start`
- Node version: 20 or newer

The root `package.json` installs and starts the backend in `backend/`. The backend serves the existing static website from `frontend/` and exposes its API under `/api`.

## Required Render environment variables

Configure these in Render → your service → Environment:

- `MONGODB_URI` — your MongoDB connection string
- `JWT_SECRET` — a random secret with at least 32 characters
- `CORS_ORIGINS` — `https://m-shwari-loan.onrender.com` (add any other exact frontend origins as comma-separated values)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` — only if required by the admin creation workflow
- `PAYLOR_API_KEY`, `PAYLOR_WEBHOOK_SECRET`, and optional `PAYLOR_CHANNEL_ID`
- `PAYLOR_CALLBACK_URL` — `https://m-shwari-loan.onrender.com/api/webhooks/paylor`

Do not put secrets in frontend files or commit a `.env` file. Render supplies `PORT` automatically.

## After deployment

- Website: `https://m-shwari-loan.onrender.com/`
- API health: `https://m-shwari-loan.onrender.com/api/health`

## Important: frontend/payment integration is not complete

This package serves the original frontend pages, but those pages were copied from the supplied project and have **not** been migrated to use the new backend authentication, wallet, deposit, withdrawal, or admin APIs. The supplied project README specifically notes legacy Firebase wallet writes, localStorage transaction history, and legacy admin authentication.

Therefore, this ZIP fixes same-service website hosting and the missing root page, but it is **not a verified live-money platform**. Do not accept real deposits or withdrawals until the frontend is migrated, payment callbacks and reconciliation are tested with the merchant, and the system receives a security/compliance review.

## Deployment steps

1. Upload the contents of this ZIP to the GitHub repository used by Render, preserving the `backend/` and `frontend/` folders.
2. Set Render Root Directory to blank.
3. Set Build Command to `npm run build` and Start Command to `npm start`.
4. Add the environment variables above.
5. Deploy the latest commit.
