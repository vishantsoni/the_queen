import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  generateSixDigitOtp,
  hashOtp,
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
    const body = (await req.json()) as { phone?: unknown };
    const rawPhone = typeof body.phone === 'string' ? body.phone : '';
    const digits = rawPhone.replace(/\D/g, '').slice(-10);

    if (!/^\d{10}$/.test(digits)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit mobile number.' },
        { status: 400 }
      );
    }

    const code = generateSixDigitOtp();
    const codeHash = hashOtp(digits, code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpVerification.create({
      data: {
        phone: digits,
        codeHash,
        expiresAt,
      },
    });

    const isPreviewNoSms =
      process.env.NODE_ENV !== 'production' && !process.env.SMS_API_KEY?.trim();

    return NextResponse.json({
      sent: true,
      phone: digits,
      expiresInSeconds: 600,
      ...(isPreviewNoSms ? { previewOtp: code } : {}),
    });
  } catch (error) {
    console.error('Send OTP failed:', error);
    return NextResponse.json({ error: 'Unable to send OTP.' }, { status: 500 });
  }
}
