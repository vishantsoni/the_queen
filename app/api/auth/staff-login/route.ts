import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  ROLE_HOME_PATH,
  setSessionCookie,
  signSessionToken,
  verifyEnvAdminPasscode,
  verifyMutationOrigin,
  verifyPassword,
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
      identifier?: unknown;
      password?: unknown;
    };
    const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: 'Email or mobile number and password are required.' },
        { status: 400 }
      );
    }

    const digits = rawIdentifier.replace(/\D/g, '');
    const normalizedPhone = digits.length >= 10 ? digits.slice(-10) : '';

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: rawIdentifier.toLowerCase() },
          ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        passwordHash: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    let valid = false;
    if (user.role === 'SUPER_ADMIN' && verifyEnvAdminPasscode(password)) {
      valid = true;
    } else if (user.passwordHash) {
      valid = await verifyPassword(password, user.passwordHash);
    }

    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };

    const token = await signSessionToken({
      sub: safeUser.id,
      name: safeUser.name,
      phone: safeUser.phone,
      email: safeUser.email,
      role: safeUser.role,
    });

    const res = NextResponse.json({
      user: safeUser,
      token,
      redirectTo: ROLE_HOME_PATH[safeUser.role],
    });
    setSessionCookie(res, token);
    return res;
  } catch (error) {
    console.error('Staff login failed:', error);
    return NextResponse.json({ error: 'Sign-in failed.' }, { status: 500 });
  }
}
