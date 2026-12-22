import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import Transaction from '../models/Transaction.js';
import Wallet from '../models/Wallet.js';

const router = Router();
router.post('/', requireAuth, async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const input = z.object({
      amountKes: z.number().int().min(50).max(150000),
      phone: z.string().regex(/^(?:254|0)7\d{8}$/),
      idempotencyKey: z.string().min(16).max(180)
    }).parse(req.body);
    let created;
    await session.withTransaction(async () => {
      const prior = await Transaction.findOne({ idempotencyKey: input.idempotencyKey }).session(session);
      if (prior) {
        if (String(prior.user) !== String(req.user._id)) { const err = new Error('Idempotency key already used'); err.status = 409; throw err; }
        created = prior; return;
      }
      const amountMinor = input.amountKes * 100;
      const wallet = await Wallet.findOne({ user: req.user._id }).session(session);
      if (!wallet || wallet.availableMinor < amountMinor) {
        const err = new Error('Insufficient available balance'); err.status = 409; throw err;
      }
      wallet.availableMinor -= amountMinor;
      wallet.reservedMinor += amountMinor;
      await wallet.save({ session });
      const phone = input.phone.startsWith('0') ? `254${input.phone.slice(1)}` : input.phone;
      [created] = await Transaction.create([{
        user: req.user._id, type: 'withdrawal', status: 'pending',
        amountMinor, phone, provider: 'paylor',
        reference: `MSH-W-${crypto.randomUUID()}`,
        idempotencyKey: input.idempotencyKey,
        description: 'Withdrawal reserved and awaiting administrator review'
      }], { session });
    });
    res.status(202).json({ transactionId: created.id, reference: created.reference, status: created.status, message: 'Withdrawal request submitted for review.' });
  } catch (e) { next(e); }
  finally { await session.endSession(); }
});
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const items = await Transaction.find({ user: req.user._id, type: 'withdrawal' }).sort({ createdAt: -1 }).limit(100);
    res.json({ withdrawals: items });
  } catch (e) { next(e); }
});
export default router;
