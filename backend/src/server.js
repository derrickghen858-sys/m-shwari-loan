import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import walletRoutes from './routes/wallet.js';
import depositRoutes from './routes/deposits.js';
import withdrawalRoutes from './routes/withdrawals.js';
import adminRoutes from './routes/admin.js';
import webhookRoutes from './routes/webhooks.js';

const required = ['MONGODB_URI', 'JWT_SECRET'];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters.');
}

const app = express();
app.disable('x-powered-by');
app.use(helmet());
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',').map(v => v.trim()).filter(Boolean);
app.use(cors({
  origin(origin, cb) {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(new Error('Origin is not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({
  limit: '20kb',
  verify: (req, _res, buf) => { req.rawBody = Buffer.from(buf); }
}));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: true, legacyHeaders: false }));

// Root endpoint: visiting the Render service URL should not return "Cannot GET /".
app.get('/', (_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'm-shwari-platform-api',
    message: 'M-Shwari API is running.',
    health: '/api/health'
  });
});

app.get('/api/health', (_req, res) => res.json({
  ok: true,
  service: 'platform-api',
  status: 'healthy'
}));

app.use('/api/webhooks', webhookRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/deposits', depositRoutes);
app.use('/api/withdrawals', withdrawalRoutes);
app.use('/api/admin', adminRoutes);

// Return a predictable JSON response for unknown URLs.
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found', message: 'Check the API endpoint URL.' });
});

// Central error handler.
app.use((err, _req, res, _next) => {
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message
  });
});

const port = Number(process.env.PORT || 10000);
await mongoose.connect(process.env.MONGODB_URI);
console.log('Connected to MongoDB');
app.listen(port, () => console.log(`API listening on ${port}`));
