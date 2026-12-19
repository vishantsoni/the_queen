import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyMutationOrigin } from '@/lib/auth';

export async function GET() {
  try {
    const jobs = await prisma.jobOpening.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    });
    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('GET /api/public/careers failed:', error);
    return NextResponse.json({ error: 'Unable to load open roles.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      jobId?: unknown;
      applicantName?: unknown;
      phone?: unknown;
      email?: unknown;
      portfolioUrl?: unknown;
      experienceYears?: unknown;
      notes?: unknown;
    };

    const applicantName = typeof body.applicantName === 'string' ? body.applicantName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '').slice(-10) : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const jobId = typeof body.jobId === 'string' && body.jobId.trim() ? body.jobId.trim() : null;
    const portfolioUrl = typeof body.portfolioUrl === 'string' ? body.portfolioUrl.trim() : null;
    const notes = typeof body.notes === 'string' ? body.notes.trim() : null;
    const experienceYears = Math.max(0, Number(body.experienceYears) || 1);

    if (!applicantName || phone.length !== 10 || !email) {
      return NextResponse.json(
        { error: 'Full name, 10-digit phone, and email are required.' },
        { status: 400 }
      );
    }

    const application = await prisma.careerApplication.create({
      data: {
        jobId,
        applicantName,
        phone,
        email,
        portfolioUrl,
        experienceYears,
        notes,
      },
    });

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    console.error('POST /api/public/careers failed:', error);
    return NextResponse.json({ error: 'Unable to submit application.' }, { status: 500 });
  }
}
