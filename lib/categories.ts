export const CATEGORIES = [
  { id: 'toutes', emoji: '🗂️', label: 'Tout' },
  { id: 'exmadit', emoji: '💔', label: "Mon ex m'a dit" },
  { id: 'avoue', emoji: '🫢', label: "J'avoue" },
  { id: 'argent', emoji: '💸', label: "Jamais je n'aurais dû" },
  { id: 'conseil', emoji: '🔮', label: "Si j'avais su" },
  { id: 'honte', emoji: '😳', label: 'La honte' },
  { id: 'bureau', emoji: '🏢', label: 'Au bureau je regrette' },
] as const;

export type CategoryId = Exclude<(typeof CATEGORIES)[number]['id'], 'toutes'>;
export const CATEGORY_TO_DB = {
  exmadit: 'EXMADIT', avoue: 'AVOUE', argent: 'ARGENT',
  conseil: 'CONSEIL', honte: 'HONTE', bureau: 'BUREAU',
} as const;
export const DB_TO_CATEGORY = Object.fromEntries(
  Object.entries(CATEGORY_TO_DB).map(([key, value]) => [value, key]),
) as Record<string, CategoryId>;

export const REACTION_EMOJIS: Record<CategoryId, readonly string[]> = {
  exmadit: ['💔', '😭', '🤡', '👑'],
  avoue: ['🫢', '😭', '🤡', '👑'],
  argent: ['💸', '😭', '🤡', '👑'],
  conseil: ['🔮', '😭', '🤡', '👑'],
  honte: ['😳', '😭', '🤡', '👑'],
  bureau: ['🏢', '😭', '🤡', '👑'],
};

export function isCategory(value: unknown): value is CategoryId {
  return typeof value === 'string' && Object.hasOwn(CATEGORY_TO_DB, value);
}
