import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const dbConfigured = Boolean(process.env.DATABASE_URL?.trim());
  const envPasscodeActive = Boolean(process.env.ADMIN_PASSCODE?.trim());

  if (!dbConfigured) {
    return NextResponse.json({
      dbConfigured: false,
      adminClaimed: false,
      envPasscodeActive,
    });
  }

  try {
    const superAdmin = await prisma.user.findFirst({
      where: { role: 'SUPER_ADMIN' },
      select: { passwordHash: true },
    });

    return NextResponse.json({
      dbConfigured: true,
      adminClaimed: Boolean(superAdmin?.passwordHash),
      envPasscodeActive,
    });
  } catch (error) {
    console.error('Bootstrap status query failed:', error);
    return NextResponse.json(
      {
        dbConfigured: true,
        adminClaimed: false,
        envPasscodeActive,
        error: 'Unable to check database status',
      },
      { status: 500 }
    );
  }
}
