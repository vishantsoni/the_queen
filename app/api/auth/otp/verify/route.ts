import crypto from 'crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  hashOtp,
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

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json(
      { error: 'DATABASE_URL is not configured in environment secrets.' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      phone?: unknown;
      code?: unknown;
      name?: unknown;
    };
    const rawPhone = typeof body.phone === 'string' ? body.phone : '';
    const digits = rawPhone.replace(/\D/g, '').slice(-10);
    const code = typeof body.code === 'string' ? body.code.replace(/\D/g, '') : '';
    const customName = typeof body.name === 'string' ? body.name.trim() : '';

    if (!/^\d{10}$/.test(digits) || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit mobile number and 6-digit OTP.' },
        { status: 400 }
      );
    }

    const otpRecord = await prisma.otpVerification.findFirst({
      where: {
        phone: digits,
        verifiedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otpRecord) {
      return NextResponse.json(
        { error: 'OTP expired or not found. Please request a new code.' },
        { status: 401 }
      );
    }

    const expectedHash = hashOtp(digits, code);
    const a = Buffer.from(otpRecord.codeHash, 'hex');
    const b = Buffer.from(expectedHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json({ error: 'Incorrect OTP code.' }, { status: 401 });
    }

    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { verifiedAt: new Date() },
    });

    let user = await prisma.user.findUnique({
      where: { phone: digits },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
      },
    });

    if (user && STAFF_ROLES.includes(user.role)) {
      return NextResponse.json(
        { error: 'Staff and Admin accounts must sign in using Staff Access.' },
        { status: 403 }
      );
    }

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: customName || `Guest ${digits.slice(-4)}`,
          phone: digits,
          role: 'CUSTOMER',
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
        },
      });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Account is inactive.' }, { status: 403 });
    }

    const token = await signSessionToken({
      sub: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    });

    const res = NextResponse.json({
      user,
      token,
      redirectTo: ROLE_HOME_PATH[user.role],
    });
    setSessionCookie(res, token);
    return res;
  } catch (error) {
    console.error('Verify OTP failed:', error);
    return NextResponse.json({ error: 'Unable to verify OTP.' }, { status: 500 });
  }
}
