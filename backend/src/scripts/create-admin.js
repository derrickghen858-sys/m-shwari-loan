import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

if (!process.env.MONGODB_URI || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD before running this script.');
}
if (process.env.ADMIN_PASSWORD.length < 16) throw new Error('ADMIN_PASSWORD must be at least 16 characters.');
await mongoose.connect(process.env.MONGODB_URI);
const email = process.env.ADMIN_EMAIL.toLowerCase();
const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
const existing = await User.findOne({ email });
if (existing) {
  existing.passwordHash = passwordHash;
  existing.role = 'admin';
  existing.status = 'active';
  await existing.save();
  console.log('Existing account promoted/updated as admin.');
} else {
  await User.create({ fullName: 'Platform Administrator', email, passwordHash, role: 'admin' });
  console.log('Admin account created.');
}
await mongoose.disconnect();
