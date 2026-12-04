import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export const ADMIN_EMAILS = new Set([
  'serafettindogan001@gmail.com',
  'serafettindoantoplanti@gmail.com',
  'gaunmt21@gmail.com',
  'yonetici@sihli.org',
]);

export interface MemberTokenPayload {
  memberId: string;
  authKey: string;
  phoneKey: string;
  role: 'member' | 'admin';
  exp: number;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  memberAuth?: MemberTokenPayload;
  isAdminUser?: boolean;
}

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.SQL_PASSWORD ||
    'sihli-ephemeral-session-secret-v1'
  );
}

export function signSessionToken(payload: Omit<MemberTokenPayload, 'exp'>): string {
  const fullPayload: MemberTokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `sihli.${encoded}.${sig}`;
}

export function verifySessionToken(token: string): MemberTokenPayload | null {
  if (!token.startsWith('sihli.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as MemberTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isBootstrapAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const isAdmin = Boolean(
      decodedToken.email &&
        decodedToken.email_verified &&
        isBootstrapAdminEmail(decodedToken.email)
    );
    req.isAdminUser = isAdmin;
    await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email || '',
      decodedToken.name || null,
      isAdmin ? 'admin' : 'member'
    ).catch(() => undefined);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireSession = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const signed = verifySessionToken(token);
  if (signed) {
    req.memberAuth = signed;
    req.isAdminUser = signed.role === 'admin';
    return next();
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const isAdmin = Boolean(
      decodedToken.email &&
        decodedToken.email_verified &&
        isBootstrapAdminEmail(decodedToken.email)
    );
    req.isAdminUser = isAdmin;
    await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email || '',
      decodedToken.name || null,
      isAdmin ? 'admin' : 'member'
    ).catch(() => undefined);
    return next();
  } catch (error) {
    console.error('Error verifying session token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid session token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  await requireSession(req, res, () => {
    if (!req.isAdminUser) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }
    return next();
  });
};
