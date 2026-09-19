import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { toView } from '@/lib/confessions';
import { COOKIE_NAME, fingerprint } from '@/lib/session';

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^c[a-z0-9]{15,40}$/.test(id)) return NextResponse.json({ error: 'Confession introuvable.' }, { status: 404 });
  try {
    const row = await prisma.confession.findUnique({
      where: { id }, include: { reactions: { select: { emoji: true, fingerprint: true } } },
    });
    if (!row) return NextResponse.json({ error: 'Confession introuvable.' }, { status: 404 });
    const session = request.cookies.get(COOKIE_NAME)?.value;
    return NextResponse.json({ item: toView(row, session ? fingerprint(session) : undefined) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Lecture impossible pour le moment.' }, { status: 503 });
  }
}
