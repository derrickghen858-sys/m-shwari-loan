import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  currency: { type: String, default: 'KES', immutable: true },
  availableMinor: { type: Number, default: 0, min: 0 },
  reservedMinor: { type: Number, default: 0, min: 0 }
}, { timestamps: true });
export default mongoose.model('Wallet', schema);
