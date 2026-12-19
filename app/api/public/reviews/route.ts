import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromRequest, verifyMutationOrigin } from '@/lib/auth';

export async function GET() {
  try {
    const reviews = await prisma.review.findMany({
      where: { isApproved: true },
      orderBy: { createdAt: 'desc' },
    });

    const total = reviews.length;
    const avg =
      total > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1))
        : 5.0;

    return NextResponse.json({ reviews, total, averageRating: avg });
  } catch (error) {
    console.error('GET /api/public/reviews failed:', error);
    return NextResponse.json({ error: 'Unable to load reviews.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyMutationOrigin(req)) {
    return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
  }

  try {
    const session = await getSessionFromRequest(req);
    const body = (await req.json()) as {
      authorName?: unknown;
      serviceName?: unknown;
      rating?: unknown;
      comment?: unknown;
    };

    const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
    const serviceName = typeof body.serviceName === 'string' ? body.serviceName.trim() : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const rating = Number(body.rating);

    if (!authorName || !serviceName || !comment || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Name, service, rating (1-5), and review comment are required.' },
        { status: 400 }
      );
    }

    const review = await prisma.review.create({
      data: {
        customerId: session?.sub ?? null,
        authorName,
        serviceName,
        rating,
        comment,
        isVerifiedVisit: Boolean(session),
        isApproved: true,
        isFeatured: rating >= 4,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error('POST /api/public/reviews failed:', error);
    return NextResponse.json({ error: 'Unable to publish review.' }, { status: 500 });
  }
}
