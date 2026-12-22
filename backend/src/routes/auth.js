import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import Wallet from '../models/Wallet.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().email().max(254),
  phone: z.string().trim().max(20).optional(),
  password: z.string().min(12).max(128)
});
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1).max(128) });

router.post('/register', async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const email = input.email.toLowerCase();
    if (await User.exists({ email })) return res.status(409).json({ error: 'Email already registered' });
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await User.create({ fullName: input.fullName, email, phone: input.phone, passwordHash });
    await Wallet.create({ user: user._id });
    res.status(201).json({ id: user.id, email: user.email, message: 'Account created. Sign in to continue.' });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await User.findOne({ email: input.email.toLowerCase() }).select('+passwordHash');
    if (!user || user.status !== 'active' || !(await bcrypt.compare(input.password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1h' });
    res.json({ token, user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});

router.get('/me', requireAuth, (req, res) => res.json({
  user: { id: req.user.id, email: req.user.email, role: req.user.role, status: req.user.status }
}));
export default router;
