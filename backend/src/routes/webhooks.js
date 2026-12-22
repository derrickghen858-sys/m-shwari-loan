import { Router } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import Wallet from '../models/Wallet.js';
import LedgerEntry from '../models/LedgerEntry.js';

const router = Router();

function validSignature(rawBody, supplied, secret) {
  if (!Buffer.isBuffer(rawBody) || typeof supplied !== 'string' || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(supplied, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

router.post('/paylor', async (req, res, next) => {
  if (!validSignature(req.rawBody, req.get('x-webhook-signature'), process.env.PAYLOR_WEBHOOK_SECRET)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }
  const { event, transaction } = req.body || {};
  const reference = transaction?.reference;
  if (!reference || !transaction?.status) return res.status(400).json({ error: 'Missing transaction reference or status' });

  const success = event === 'payment.success' && transaction.status === 'COMPLETED';
  const failure = event === 'payment.failed' || ['FAILED', 'CANCELLED', 'REVERSED'].includes(transaction.status);
  if (!success && !failure) return res.json({ received: true, ignored: true });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const tx = await Transaction.findOne({ reference }).session(session);
      if (!tx || tx.status === 'succeeded' || tx.status === 'failed' || tx.status === 'rejected') return;

      // Cross-check amount and currency against the original server-created record.
      if (Number(transaction.amount) !== tx.amountMinor / 100 ||
          (transaction.currency && transaction.currency !== 'KES')) {
        throw new Error('Webhook amount/currency does not match stored transaction');
      }

      const wallet = await Wallet.findOne({ user: tx.user }).session(session);
      if (!wallet) throw new Error('Wallet not found for transaction');
      tx.providerTransactionId = transaction.id || tx.providerTransactionId;
      tx.providerReference = transaction.providerRef || tx.providerReference;
      tx.providerStatus = transaction.status;
      tx.mpesaReceipt = transaction.mpesaReceipt || transaction.metadata?.mpesaReceipt;

      if (tx.type === 'deposit' && success) {
        wallet.availableMinor += tx.amountMinor;
        tx.status = 'succeeded';
        await LedgerEntry.create([{
          user: tx.user, transaction: tx._id, direction: 'credit',
          amountMinor: tx.amountMinor, currency: 'KES',
          balanceAfterMinor: wallet.availableMinor
        }], { session });
      } else if (tx.type === 'withdrawal' && success) {
        if (wallet.reservedMinor < tx.amountMinor) throw new Error('Reserved balance mismatch on payout success');
        wallet.reservedMinor -= tx.amountMinor;
        tx.status = 'succeeded';
        await LedgerEntry.create([{
          user: tx.user, transaction: tx._id, direction: 'debit',
          amountMinor: tx.amountMinor, currency: 'KES',
          balanceAfterMinor: wallet.availableMinor
        }], { session });
      } else if (failure) {
        tx.status = 'failed';
        if (tx.type === 'withdrawal') {
          if (wallet.reservedMinor < tx.amountMinor) throw new Error('Reserved balance mismatch on payout failure');
          wallet.reservedMinor -= tx.amountMinor;
          wallet.availableMinor += tx.amountMinor;
        }
      } else {
        return;
      }
      await wallet.save({ session });
      await tx.save({ session });
    });
    return res.json({ received: true });
  } catch (e) { next(e); }
  finally { await session.endSession(); }
});
export default router;
