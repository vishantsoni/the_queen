import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  hashPassword,
  ROLE_HOME_PATH,
  setSessionCookie,
  signSessionToken,
  STAFF_ROLES,
  verifyMutationOrigin,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      name?: unknown;
      phone?: unknown;
      email?: unknown;
      instagramHandle?: unknown;
      upiId?: unknown;
      password?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '').slice(-10) : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : null;
    const instagramHandle = typeof body.instagramHandle === 'string' ? body.instagramHandle.trim() : null;
    const upiId = typeof body.upiId === 'string' ? body.upiId.trim() : null;
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || phone.length !== 10 || password.length < 6) {
      return NextResponse.json(
        { error: 'Name, 10-digit mobile number, and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing && STAFF_ROLES.includes(existing.role)) {
      return NextResponse.json(
        { error: 'Staff accounts cannot be registered as affiliate partners.' },
        { status: 403 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.upsert({
      where: { phone },
      update: {
        name,
        ...(email ? { email } : {}),
        passwordHash,
        role: 'AFFILIATE',
      },
      create: {
        name,
        phone,
        email,
        passwordHash,
        role: 'AFFILIATE',
      },
    });

    const baseCode = name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 5) || 'QUEEN';
    const referralCode = `${baseCode}${crypto.randomInt(10, 99)}`;

    const partner = await prisma.affiliatePartner.upsert({
      where: { userId: user.id },
      update: {
        instagramHandle,
        upiId,
      },
      create: {
        userId: user.id,
        referralCode,
        instagramHandle,
        upiId,
        commissionRate: 15,
        isApproved: true,
      },
    });

    const token = await signSessionToken({
      sub: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    });

    const res = NextResponse.json(
      {
        user: { id: user.id, name: user.name, phone: user.phone, email: user.email, role: user.role },
        partner,
        token,
        redirectTo: ROLE_HOME_PATH.AFFILIATE,
      },
      { status: 201 }
    );
    setSessionCookie(res, token);
    return res;
  } catch (error) {
    console.error('POST /api/public/affiliate/register failed:', error);
    return NextResponse.json({ error: 'Unable to register affiliate partner.' }, { status: 500 });
  }
}
