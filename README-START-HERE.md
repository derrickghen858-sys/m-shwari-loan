# M-Shwari platform update — Paylor + MongoDB

This package contains:
- `frontend/`: the uploaded static website, copied unchanged.
- `backend/`: the Express/MongoDB backend starter integrated with Paylor STK Push, B2C payouts, and signed webhooks.

IMPORTANT: The frontend is included unchanged and has NOT yet been migrated to call the new backend. In particular, do not deploy it as a live payment system until its existing Firebase wallet writes, localStorage transaction history, and legacy admin authentication are replaced. Deploy and configure the backend first, then connect the frontend pages to the backend APIs described in `backend/README.md`.

See `backend/README.md` for setup, environment variables, API routes, and Render deployment.
