import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  hashPassword,
  ROLE_HOME_PATH,
  setSessionCookie,
  signSessionToken,
  verifyMutationOrigin,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  if (process.env.ADMIN_PASSCODE?.trim()) {
    return NextResponse.json(
      { error: 'Admin passcode is managed via environment configuration.' },
      { status: 403 }
    );
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json(
      { error: 'DATABASE_URL is not configured in environment secrets.' },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { password?: unknown };
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);

    const updated = await prisma.user.updateMany({
      where: {
        role: 'SUPER_ADMIN',
        passwordHash: null,
      },
      data: { passwordHash },
    });

    if (updated.count === 0) {
      return NextResponse.json(
        { error: 'Super Admin password has already been claimed.' },
        { status: 409 }
      );
    }

    const superAdmin = await prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    if (!superAdmin) {
      return NextResponse.json({ error: 'Super Admin account not found.' }, { status: 404 });
    }

    const token = await signSessionToken({
      sub: superAdmin.id,
      name: superAdmin.name,
      phone: superAdmin.phone,
      email: superAdmin.email,
      role: superAdmin.role,
    });

    const res = NextResponse.json({
      user: superAdmin,
      token,
      redirectTo: ROLE_HOME_PATH[superAdmin.role],
    });
    setSessionCookie(res, token);
    return res;
  } catch (error) {
    console.error('Admin claim failed:', error);
    return NextResponse.json(
      { error: 'Unable to complete Super Admin setup.' },
      { status: 500 }
    );
  }
}
