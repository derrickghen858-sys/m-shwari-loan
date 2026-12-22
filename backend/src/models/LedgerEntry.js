import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', required: true, unique: true },
  direction: { type: String, enum: ['credit', 'debit'], required: true },
  amountMinor: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'KES' },
  balanceAfterMinor: { type: Number, required: true, min: 0 }
}, { timestamps: true });
schema.index({ user: 1, createdAt: -1 });
export default mongoose.model('LedgerEntry', schema);
