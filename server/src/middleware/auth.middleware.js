import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.mergesage_token;
    if (!token) return res.status(401).json({ success: false, error: 'Authentication required' });
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, error: 'Session is no longer valid' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired session' });
  }
}
