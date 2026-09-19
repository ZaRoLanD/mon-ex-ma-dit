import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { DB_TO_CATEGORY, REACTION_EMOJIS } from '@/lib/categories';
import { prisma } from '@/lib/prisma';
import { COOKIE_NAME, fingerprint } from '@/lib/session';

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const raw = await request.text();
    if (raw.length > 100) return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
    const data: unknown = JSON.parse(raw);
    const emoji = data && typeof data === 'object' ? (data as Record<string, unknown>).emoji : null;
    const { id } = await context.params;
    if (typeof emoji !== 'string' || !/^c[a-z0-9]{15,40}$/.test(id)) {
      return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
    }
    const confession = await prisma.confession.findUnique({ where: { id }, select: { category: true } });
    if (!confession) return NextResponse.json({ error: 'Confession introuvable.' }, { status: 404 });
    if (!REACTION_EMOJIS[DB_TO_CATEGORY[confession.category]].includes(emoji)) {
      return NextResponse.json({ error: 'Réaction non autorisée.' }, { status: 400 });
    }
    const session = request.cookies.get(COOKIE_NAME)?.value ?? randomUUID();
    if (!/^[a-zA-Z0-9-]{1,100}$/.test(session)) {
      return NextResponse.json({ error: 'Session invalide.' }, { status: 400 });
    }
    const visitor = fingerprint(session);
    let alreadyReacted = false;
    try {
      await prisma.reaction.create({ data: { confessionId: id, emoji, fingerprint: visitor } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') alreadyReacted = true;
      else throw error;
    }
    const counts = await prisma.reaction.groupBy({ by: ['emoji'], where: { confessionId: id }, _count: { emoji: true } });
    const response = NextResponse.json({
      alreadyReacted,
      reactions: Object.fromEntries(REACTION_EMOJIS[DB_TO_CATEGORY[confession.category]].map(e => [e, counts.find(c => c.emoji === e)?._count.emoji ?? 0])),
    }, { status: alreadyReacted ? 409 : 200 });
    if (!request.cookies.has(COOKIE_NAME)) response.cookies.set(COOKIE_NAME, session, {
      httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
      path: '/', maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Données invalides.' }, { status: 400 });
    return NextResponse.json({ error: 'Réaction impossible pour le moment.' }, { status: 503 });
  }
}
