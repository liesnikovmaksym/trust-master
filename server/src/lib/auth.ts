import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import type { Role, User } from '@prisma/client';
import { prisma } from './prisma.js';
import { HttpError } from './http.js';

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 32).toString('hex')}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = scryptSync(password, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const newToken = () => randomBytes(24).toString('hex');

export async function currentUser(req: Request): Promise<User | null> {
  const h = req.get('authorization');
  const token = h?.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return null;
  return prisma.user.findUnique({ where: { token } });
}

export async function requireUser(req: Request, role?: Role): Promise<User> {
  const u = await currentUser(req);
  if (!u) throw new HttpError(401, 'login required');
  if (role && u.role !== role) throw new HttpError(403, 'wrong role');
  return u;
}

export const publicUser = (u: User) => ({ id: u.id, role: u.role, name: u.name, email: u.email, masterId: u.masterId });
