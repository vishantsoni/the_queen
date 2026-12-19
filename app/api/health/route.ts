import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const dbConfigured = Boolean(process.env.DATABASE_URL?.trim());
  if (!dbConfigured) {
    return NextResponse.json({ ok: true, dbConfigured: false, dbConnected: false });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, dbConfigured: true, dbConnected: true });
  } catch (error) {
    console.error('Health DB check failed:', error);
    return NextResponse.json(
      { ok: false, dbConfigured: true, dbConnected: false },
      { status: 503 }
    );
  }
}
