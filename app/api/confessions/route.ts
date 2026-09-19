import { NextRequest, NextResponse } from 'next/server';
import { Category } from '@prisma/client';
import { CATEGORY_TO_DB, isCategory } from '@/lib/categories';
import { toView } from '@/lib/confessions';
import { prisma } from '@/lib/prisma';
import { COOKIE_NAME, fingerprint } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const category = params.get('category') ?? 'toutes';
  const cursor = params.get('cursor');
  if (category !== 'toutes' && !isCategory(category)) {
    return NextResponse.json({ error: 'Catégorie inconnue.' }, { status: 400 });
  }
  if (cursor && !/^c[a-z0-9]{15,40}$/.test(cursor)) {
    return NextResponse.json({ error: 'Curseur invalide.' }, { status: 400 });
  }
  try {
    const session = request.cookies.get(COOKIE_NAME)?.value;
    const visitor = session ? fingerprint(session) : undefined;
    const where = category === 'toutes' ? {} : { category: CATEGORY_TO_DB[category] as Category };
    const rows = await prisma.confession.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 21,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: { reactions: { select: { emoji: true, fingerprint: true } } },
    });
    const hasMore = rows.length > 20;
    const page = rows.slice(0, 20);
    const featuredRow = !cursor ? await prisma.confession.findFirst({
      where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
      orderBy: [{ reactions: { _count: 'desc' } }, { createdAt: 'desc' }],
      include: { reactions: { select: { emoji: true, fingerprint: true } } },
    }) : null;
    return NextResponse.json({
      items: page.map(row => toView(row, visitor)),
      featured: featuredRow ? toView(featuredRow, visitor) : null,
      nextCursor: hasMore ? page.at(-1)?.id : null,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Le fil est momentanément indisponible.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    if (raw.length > 2000) return NextResponse.json({ error: 'Message trop long.' }, { status: 413 });
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object') throw new Error('INVALID');
    const body = data as Record<string, unknown>;
    if (typeof body.text !== 'string' || !isCategory(body.category)) throw new Error('INVALID');
    const text = body.text.trim();
    if (!text || text.length > 240) {
      return NextResponse.json({ error: 'La confession doit contenir entre 1 et 240 caractères.' }, { status: 400 });
    }
    const handle = typeof body.handle === 'string' ? body.handle.trim().replace(/^@/, '') : '';
    if (handle && !/^[\p{L}\p{N}_.-]{1,24}$/u.test(handle)) {
      return NextResponse.json({ error: 'Le pseudo peut contenir 24 lettres, chiffres, points, tirets ou tirets bas.' }, { status: 400 });
    }
    const row = await prisma.confession.create({
      data: { text, handle: handle || null, category: CATEGORY_TO_DB[body.category] },
      include: { reactions: { select: { emoji: true, fingerprint: true } } },
    });
    return NextResponse.json({ item: toView(row) }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError || (error instanceof Error && error.message === 'INVALID')) {
      return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Publication impossible pour le moment.' }, { status: 503 });
  }
}
