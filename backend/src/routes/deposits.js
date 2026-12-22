import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import Transaction from '../models/Transaction.js';
import { paylorRequest } from '../services/paylor.js';

const router = Router();
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const input = z.object({
      amountKes: z.number().int().min(50).max(500000),
      phone: z.string().regex(/^(?:254|0)7\d{8}$/),
      idempotencyKey: z.string().min(16).max(180)
    }).parse(req.body);

    let tx = await Transaction.findOne({ idempotencyKey: input.idempotencyKey });
    if (tx) {
      if (String(tx.user) !== String(req.user._id)) return res.status(409).json({ error: 'Idempotency key already used' });
      return res.status(200).json({ transactionId: tx.id, reference: tx.reference, status: tx.status });
    }

    const phone = input.phone.startsWith('0') ? `254${input.phone.slice(1)}` : input.phone;
    const reference = `MSH-D-${crypto.randomUUID()}`;
    tx = await Transaction.create({
      user: req.user._id, type: 'deposit', status: 'pending',
      amountMinor: input.amountKes * 100, phone, provider: 'paylor',
      reference, idempotencyKey: input.idempotencyKey,
      description: 'M-PESA deposit'
    });

    try {
      const payload = {
        phone, amount: input.amountKes, reference,
        description: 'Wallet deposit',
        callbackUrl: process.env.PAYLOR_CALLBACK_URL,
        ...(process.env.PAYLOR_CHANNEL_ID ? { channelId: process.env.PAYLOR_CHANNEL_ID } : {})
      };
      const result = await paylorRequest('/merchants/payments/stk-push', payload, input.idempotencyKey);
      tx.providerTransactionId = result.transactionId || result.id;
      tx.providerStatus = result.status || 'SENT';
      tx.metadata = { initiationResponse: result };
      await tx.save();
      return res.status(202).json({
        transactionId: tx.id, reference, providerTransactionId: tx.providerTransactionId,
        status: tx.status, providerStatus: tx.providerStatus,
        message: 'STK Push initiated. Wallet credit awaits verified Paylor confirmation.'
      });
    } catch (providerError) {
      tx.status = 'failed';
      tx.metadata = { initiationError: providerError.providerResponse || providerError.message };
      await tx.save();
      throw providerError;
    }
  } catch (e) { next(e); }
});
export default router;
