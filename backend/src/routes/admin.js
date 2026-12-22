import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import Transaction from '../models/Transaction.js';
import Wallet from '../models/Wallet.js';
import LedgerEntry from '../models/LedgerEntry.js';
import { paylorRequest } from '../services/paylor.js';

const router = Router();
router.use(requireAuth, requireAdmin);

router.get('/withdrawals', async (_req, res, next) => {
  try {
    const items = await Transaction.find({ type: 'withdrawal', status: 'pending' })
      .populate('user', 'fullName email phone').sort({ createdAt: 1 }).limit(200);
    res.json({ withdrawals: items });
  } catch (e) { next(e); }
});

router.patch('/withdrawals/:id/review', async (req, res, next) => {
  const session = await mongoose.startSession();
  let approvedTx;
  try {
    const { decision } = z.object({ decision: z.enum(['approve', 'reject']) }).parse(req.body);
    await session.withTransaction(async () => {
      const tx = await Transaction.findOne({ _id: req.params.id, type: 'withdrawal', status: 'pending' }).session(session);
      if (!tx) { const err = new Error('Pending withdrawal not found'); err.status = 404; throw err; }
      const wallet = await Wallet.findOne({ user: tx.user }).session(session);
      if (!wallet || wallet.reservedMinor < tx.amountMinor) throw new Error('Wallet reservation mismatch');
      tx.reviewedBy = req.user._id;
      tx.reviewedAt = new Date();
      if (decision === 'reject') {
        wallet.reservedMinor -= tx.amountMinor;
        wallet.availableMinor += tx.amountMinor;
        tx.status = 'rejected';
      } else {
        tx.status = 'processing';
        approvedTx = tx;
      }
      await wallet.save({ session });
      await tx.save({ session });
    });
    if (decision === 'reject') return res.json({ transactionId: req.params.id, status: 'rejected', message: 'Rejected and reserved funds returned.' });

    // Marked processing before external call to prevent duplicate payout on double-click.
    // If network outcome is ambiguous, reconcile this reference with Paylor before retrying.
    try {
      const result = await paylorRequest('/merchants/payments/b2c', {
        phone: approvedTx.phone,
        amount: approvedTx.amountMinor / 100,
        reference: approvedTx.reference,
        remarks: 'Approved customer withdrawal',
        callbackUrl: process.env.PAYLOR_CALLBACK_URL
      }, `payout-${approvedTx.reference}`);
      approvedTx.providerTransactionId = result.transactionId || result.id;
      approvedTx.providerStatus = result.status || 'QUEUED';
      approvedTx.metadata = { payoutInitiationResponse: result };
      await approvedTx.save();
      return res.json({ transactionId: approvedTx.id, status: 'processing', providerStatus: approvedTx.providerStatus, message: 'Payout submitted to Paylor; final status awaits verified callback.' });
    } catch (providerError) {
      approvedTx.metadata = { payoutInitiationError: providerError.providerResponse || providerError.message, reconciliationRequired: true };
      await approvedTx.save();
      return res.status(202).json({ transactionId: approvedTx.id, status: 'processing', message: 'Payout result needs reconciliation with Paylor before any retry.' });
    }
  } catch (e) { next(e); }
  finally { await session.endSession(); }
});
export default router;
