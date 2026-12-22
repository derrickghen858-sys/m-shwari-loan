# Paylor + MongoDB backend starter

This Express/MongoDB backend starter now integrates Paylor's Kenya merchant payment endpoints:
- Deposits: Paylor M-PESA STK Push
- Withdrawals: administrator approval followed by Paylor B2C payout
- Status: signed Paylor webhook with HMAC-SHA256 verification
- Records: MongoDB transactions, wallets, and immutable ledger entries

This is an integration foundation. It must be tested with your Paylor merchant account and reviewed before production use. The original static website has not yet been connected to these endpoints.

## Environment setup
Copy `.env.example` to `.env` and set:
- `MONGODB_URI`
- `JWT_SECRET` (at least 32 random characters)
- `CORS_ORIGINS`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 16 characters)
- `PAYLOR_API_KEY`
- `PAYLOR_WEBHOOK_SECRET` (the “Webhook ID (Secret)” from Paylor Developers > API Keys)
- `PAYLOR_CHANNEL_ID` (optional; omit to use Paylor's default active channel)
- `PAYLOR_CALLBACK_URL` (your public HTTPS Render URL + `/api/webhooks/paylor`)

Never expose these values to browser JavaScript or commit `.env`.

## Run locally
1. Node.js 20+
2. `npm install`
3. `npm run create-admin`
4. `npm run dev`

MongoDB Atlas replica set support is required for multi-document wallet/ledger transactions.

## API
- `GET /api/health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (Bearer token)
- `GET /api/wallet` (Bearer token)
- `GET /api/wallet/ledger` (Bearer token)
- `POST /api/deposits` (Bearer token; creates STK Push)
- `POST /api/withdrawals` (Bearer token; reserves balance)
- `GET /api/withdrawals/mine` (Bearer token)
- `GET /api/admin/withdrawals` (admin Bearer token)
- `PATCH /api/admin/withdrawals/:id/review` (admin Bearer token; reject or approve and initiate B2C)
- `POST /api/webhooks/paylor` (public callback; HMAC signature required)

### Deposit request
```json
{
  "amountKes": 1000,
  "phone": "0712345678",
  "idempotencyKey": "deposit-order-unique-0001"
}
```
The API normalizes Kenyan `07...` to `2547...`. The deposit remains pending until Paylor sends a valid `payment.success` callback with `COMPLETED` status and matching reference, amount, and currency.

### Withdrawal request
```json
{
  "amountKes": 500,
  "phone": "0712345678",
  "idempotencyKey": "withdrawal-order-unique-0001"
}
```
This reserves funds. The admin approval endpoint submits the payout to Paylor B2C. The wallet debit is finalized only after a verified success callback. A verified failure releases the reservation.

## Paylor behavior and operational cautions
- Production API base: `https://api.paylorke.com/api/v1`
- STK endpoint: `POST /merchants/payments/stk-push`
- B2C endpoint: `POST /merchants/payments/b2c`
- Query endpoint: `GET /merchants/payments/transactions/:transactionId`
- Paylor docs state B2C payouts are 10–150,000 KES per transaction.
- Paylor API keys need the relevant `payments:create` and `b2c:payout` scopes.
- Webhook signature is HMAC-SHA256 over the exact raw request body in `X-Webhook-Signature`.
- Do not trust browser redirects or frontend success messages. Use signed callbacks and transaction query reconciliation.
- If a payout initiation times out or returns an ambiguous result, do not automatically retry. Query/reconcile the same merchant reference first to avoid duplicate payouts.
- Paylor's docs describe the sandbox as coming soon; verify current testing options with Paylor before sending live funds.

## Render
Create a Render Web Service:
- Build: `npm install`
- Start: `npm start`
Set the environment variables above in Render. Set `CORS_ORIGINS` to the exact HTTPS origin hosting the frontend. Configure the Paylor dashboard callback URL to `https://YOUR-SERVICE.onrender.com/api/webhooks/paylor` if you are not passing callbackUrl per request.

## Before production
Connect and migrate the original frontend away from direct Firestore wallet balance writes and localStorage transaction records. Test successful, failed, duplicate, delayed, and out-of-order webhooks; payout rejection; API timeout; and transaction reconciliation. Add monitoring, audit logging, rate limits per account, account verification, operational reconciliation, backups, privacy controls, and a security review. Confirm applicable financial-services licensing, consumer-protection, AML/KYC and data-protection requirements with qualified professionals.

The old admin UI must not be used until its plaintext password/sessionStorage logic is replaced with this API's role-based authentication.
