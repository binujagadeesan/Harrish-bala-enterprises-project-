import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import type { NextFunction, Request, Response } from 'express';
import { findAdminById } from '../services/repository.ts';

const JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN?.trim() || '1d';

export interface AuthPayload {
  sub: string;
  email: string;
  role: 'admin';
}

export interface AuthenticatedRequest extends Request {
  admin?: {
    id: string;
    name: string;
    email: string;
    role: 'admin';
  };
}

export function signAdminToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

export function verifyAdminToken(token: string): AuthPayload {
  return jwt.verify(token, JWT_SECRET) as AuthPayload;
}

export async function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ success: false, message: 'Authentication token missing' });
      return;
    }
    const decoded = verifyAdminToken(token);
    const admin = await findAdminById(decoded.sub);
    if (!admin || !admin.isActive || admin.role !== 'admin') {
      res.status(401).json({ success: false, message: 'Invalid or inactive admin account' });
      return;
    }
    req.admin = { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Session expired or invalid token' });
  }
}

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again shortly.' },
});

export const enquiryRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many enquiries submitted. Please wait a few minutes.' },
});

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  const status = typeof err?.status === 'number' ? err.status : 500;
  if (err?.name === 'MulterError') {
    res.status(400).json({ success: false, message: err.message || 'Image upload failed' });
    return;
  }
  const message =
    status >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred'
      : err?.message || 'Request failed';
  res.status(status).json({ success: false, message });
}
