import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['deposit', 'withdrawal', 'adjustment'], required: true },
  status: { type: String, enum: ['pending', 'processing', 'succeeded', 'failed', 'rejected'], default: 'pending', index: true },
  amountMinor: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'KES' },
  provider: { type: String, default: 'paylor' },
  providerReference: { type: String, sparse: true, unique: true },
  providerTransactionId: { type: String, sparse: true, index: true },
  reference: { type: String, required: true, unique: true, index: true },
  idempotencyKey: { type: String, required: true, unique: true },
  phone: { type: String },
  description: { type: String, maxlength: 250 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  providerStatus: { type: String },
  mpesaReceipt: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });
export default mongoose.model('Transaction', schema);
