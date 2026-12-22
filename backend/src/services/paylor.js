const BASE = (process.env.PAYLOR_API_BASE || 'https://api.paylorke.com/api/v1').replace(/\/$/, '');

export async function paylorRequest(path, body, idempotencyKey) {
  if (!process.env.PAYLOR_API_KEY) {
    const err = new Error('Paylor API key is not configured'); err.status = 503; throw err;
  }
  const headers = {
    Authorization: `Bearer ${process.env.PAYLOR_API_KEY}`,
    'Content-Type': 'application/json'
  };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const response = await fetch(`${BASE}${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data?.error?.message || data?.message || `Paylor request failed (${response.status})`);
    err.status = response.status >= 400 && response.status < 500 ? 502 : 503;
    err.providerResponse = data;
    throw err;
  }
  return data;
}

export function requirePaylorWebhookConfig() {
  if (!process.env.PAYLOR_WEBHOOK_SECRET) {
    const err = new Error('Paylor webhook secret is not configured'); err.status = 503; throw err;
  }
}
