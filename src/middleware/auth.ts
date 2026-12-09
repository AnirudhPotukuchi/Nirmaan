import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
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

  const token = authHeader.split('Bearer ')[1];
  let decodedToken: DecodedIdToken;
  try {
    decodedToken = await adminAuth.verifyIdToken(token);
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }

  req.user = decodedToken;
  try {
    await getOrCreateUser(
      decodedToken.uid,
      decodedToken.email || 'coordinator@nirmaan.org',
      decodedToken.name
    );
    next();
  } catch (error) {
    console.error('Error syncing authenticated user to database:', error);
    return res.status(500).json({
      error:
        'Database connection or user sync failed. Check PostgreSQL settings in .env and run Drizzle migrations.',
    });
  }
};
