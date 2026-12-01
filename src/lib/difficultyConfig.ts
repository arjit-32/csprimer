// Shared difficulty configuration for DSA courses and problem articles

export type DsaDifficulty = 'Easy' | 'Medium' | 'Hard';

export const DSA_DIFFICULTY_CONFIG: Record<
  DsaDifficulty,
  { label: string; cls: string }
> = {
  Easy: {
    label: 'Easy',
    cls: 'difficulty-pill--easy',
  },
  Medium: {
    label: 'Medium',
    cls: 'difficulty-pill--medium',
  },
  Hard: {
    label: 'Hard',
    cls: 'difficulty-pill--hard',
  },
};

export function getDsaDifficultyConfig(difficulty?: string) {
  if (!difficulty) return null;
  return DSA_DIFFICULTY_CONFIG[difficulty as DsaDifficulty] ?? null;
}
