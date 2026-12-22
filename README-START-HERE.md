# M-Shwari platform — Render-ready package

This package contains:
- `frontend/`: the supplied static website.
- `backend/`: the Express/MongoDB API starter and Paylor integration foundation.
- Root `package.json`: Render build/start commands.
- `RENDER-DEPLOYMENT.md`: deployment settings and required environment variables.

The backend now serves the static frontend from the same Render service. Read `RENDER-DEPLOYMENT.md` before deploying.

IMPORTANT: Serving the frontend does not mean its legacy account, wallet, deposit, withdrawal, and admin flows have been migrated to the new backend. The supplied frontend still contains legacy Firebase/localStorage behavior. Do not use this as a live-money platform until those flows are migrated and security, payment, and compliance testing is complete.
