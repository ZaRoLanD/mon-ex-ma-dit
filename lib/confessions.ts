import type { Confession, Reaction } from '@prisma/client';
import { DB_TO_CATEGORY, REACTION_EMOJIS } from './categories';

export type ConfessionView = {
  id: string;
  text: string;
  handle: string | null;
  category: keyof typeof REACTION_EMOJIS;
  createdAt: string;
  reposts: number;
  reactions: Record<string, number>;
  reacted: string[];
};

export function toView(row: Confession & { reactions: Pick<Reaction, 'emoji' | 'fingerprint'>[] }, fingerprint?: string): ConfessionView {
  const category = DB_TO_CATEGORY[row.category];
  const reactions = Object.fromEntries(REACTION_EMOJIS[category].map(emoji => [emoji, 0]));
  const reacted: string[] = [];
  for (const reaction of row.reactions) {
    if (reaction.emoji in reactions) reactions[reaction.emoji]++;
    if (fingerprint && reaction.fingerprint === fingerprint) reacted.push(reaction.emoji);
  }
  return {
    id: row.id, text: row.text, handle: row.handle, category,
    createdAt: row.createdAt.toISOString(), reposts: row.reposts,
    reactions, reacted,
  };
}
