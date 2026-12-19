import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import type { NextRequest, NextResponse } from 'next/server';
import type { Role } from '@prisma/client';

export const SESSION_COOKIE_NAME = 'tq_session';

export interface SessionPayload {
  sub: string;
  name: string;
  phone: string;
  email: string | null;
  role: Role;
}

const globalForSecret = globalThis as unknown as {
  __tqAuthSecret?: Uint8Array;
};

function getJwtSecret(): Uint8Array {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return new TextEncoder().encode(envSecret);
  }
  if (!globalForSecret.__tqAuthSecret) {
    globalForSecret.__tqAuthSecret = crypto.randomBytes(32);
  }
  return globalForSecret.__tqAuthSecret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashOtp(phone: string, code: string): string {
  const secret = process.env.AUTH_SECRET?.trim() || 'the-queen-otp-salt';
  return crypto
    .createHmac('sha256', secret)
    .update(`${phone}:${code}`)
    .digest('hex');
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function verifyEnvAdminPasscode(input: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured) return false;
  const inputDigest = crypto.createHash('sha256').update(input).digest();
  const targetDigest = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(inputDigest, targetDigest);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    name: payload.name,
    phone: payload.phone,
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || !payload.role || !payload.phone) return null;
    return {
      sub: String(payload.sub),
      name: String(payload.name ?? ''),
      phone: String(payload.phone),
      email: payload.email ? String(payload.email) : null,
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

export function extractTokenFromRequest(req: NextRequest | Request): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice('Bearer '.length).trim();
    if (bearer) return bearer;
  }
  if ('cookies' in req && typeof req.cookies?.get === 'function') {
    const cookieVal = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookieVal) return cookieVal;
  }
  const cookieHeader = req.headers.get('cookie');
  if (cookieHeader) {
    const match = cookieHeader
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
    if (match) {
      return decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
    }
  }
  return null;
}

export async function getSessionFromRequest(req: NextRequest | Request): Promise<SessionPayload | null> {
  const token = extractTokenFromRequest(req);
  if (!token) return null;
  return verifySessionToken(token);
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${60 * 60 * 24 * 7}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function clearSessionCookie(res: NextResponse): void {
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function verifyMutationOrigin(req: NextRequest | Request): boolean {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) return true;
  if (req.headers.get('x-requested-with')) return true;

  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (!origin || !host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export const ALL_ROLES: Role[] = [
  'SUPER_ADMIN',
  'MANAGER',
  'RECEPTIONIST',
  'STYLIST',
  'CUSTOMER',
  'AFFILIATE',
];

export const STAFF_ROLES: Role[] = [
  'SUPER_ADMIN',
  'MANAGER',
  'RECEPTIONIST',
  'STYLIST',
];

export const ROLE_HOME_PATH: Record<Role, string> = {
  SUPER_ADMIN: '/admin-dashboard/AnalyticsDashboard.html',
  MANAGER: '/admin-dashboard/AnalyticsDashboard.html',
  RECEPTIONIST: '/admin-queue/WalkInQueue.html',
  STYLIST: '/admin-calendar/AppointmentCalendar.html',
  AFFILIATE: '/affiliate-dashboard/AffiliateDashboard.html',
  CUSTOMER: '/profile/CustomerDashboard.html',
};

const ROUTE_RULES: Array<{ prefix: string; roles: Role[] }> = [
  { prefix: '/admin-cms', roles: ['SUPER_ADMIN'] },
  { prefix: '/admin-services', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/admin-users', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { prefix: '/admin-offers', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/admin-packages', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/admin-dashboard', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/admin-staff', roles: ['SUPER_ADMIN', 'MANAGER', 'STYLIST'] },
  { prefix: '/admin-pos', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { prefix: '/admin-invoice', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { prefix: '/admin-queue', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST', 'STYLIST'] },
  { prefix: '/admin-calendar', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST', 'STYLIST'] },
  { prefix: '/admin', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST', 'STYLIST'] },
  { prefix: '/affiliate-dashboard', roles: ['AFFILIATE', 'MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/profile', roles: ['CUSTOMER', 'AFFILIATE', 'STYLIST', 'RECEPTIONIST', 'MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/api/admin/cms', roles: ['SUPER_ADMIN'] },
  { prefix: '/api/admin/services', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/api/admin/users', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { prefix: '/api/admin/offers', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/api/admin/packages', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/api/admin/analytics', roles: ['SUPER_ADMIN', 'MANAGER'] },
  { prefix: '/api/admin/staff', roles: ['SUPER_ADMIN', 'MANAGER', 'STYLIST'] },
  { prefix: '/api/admin/pos', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { prefix: '/api/admin/invoices', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST'] },
  { prefix: '/api/admin/queue', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST', 'STYLIST'] },
  { prefix: '/api/admin/calendar', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST', 'STYLIST'] },
  { prefix: '/api/admin', roles: ['SUPER_ADMIN', 'MANAGER', 'RECEPTIONIST', 'STYLIST'] },
  { prefix: '/api/affiliate', roles: ['AFFILIATE', 'MANAGER', 'SUPER_ADMIN'] },
  { prefix: '/api/profile', roles: ALL_ROLES },
];

export function getRequiredRolesForPath(pathname: string): Role[] | null {
  for (const rule of ROUTE_RULES) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return rule.roles;
    }
  }
  return null;
}

export function canRoleAccessPath(role: Role, pathname: string): boolean {
  const required = getRequiredRolesForPath(pathname);
  if (!required) return true;
  return required.includes(role);
}
