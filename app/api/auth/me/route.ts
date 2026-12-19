import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, ROLE_HOME_PATH } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ user: null });
  }

  if (!process.env.DATABASE_URL?.trim()) {
    return NextResponse.json({
      user: {
        id: session.sub,
        name: session.name,
        email: session.email,
        phone: session.phone,
        role: session.role,
        homePath: ROLE_HOME_PATH[session.role],
      },
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.sub },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        specialty: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ user: null });
    }

    return NextResponse.json({
      user: {
        ...user,
        homePath: ROLE_HOME_PATH[user.role],
      },
    });
  } catch (error) {
    console.error('Failed to fetch current user:', error);
    return NextResponse.json({ user: null });
  }
}
