import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Wallet from '../models/Wallet.js';
import LedgerEntry from '../models/LedgerEntry.js';

const router = Router();
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ user: req.user._id });
    res.json({ currency: wallet.currency, availableMinor: wallet.availableMinor, reservedMinor: wallet.reservedMinor });
  } catch (e) { next(e); }
});
router.get('/ledger', requireAuth, async (req, res, next) => {
  try {
    const entries = await LedgerEntry.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
    res.json({ entries });
  } catch (e) { next(e); }
});
export default router;
