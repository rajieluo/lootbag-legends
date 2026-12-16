/** Floating damage number colors by source (Roger, Dec 3). */
export const DMG_COLOR = { auto: '#f8fafc', physSkill: '#fb923c', magicSkill: '#c084fc', tarBurn: '#ff4a1c' } as const;

/** Autos (including Tempest Bow's Split Shot arrow) vs skill hits, which cover skills, ults, burns and item procs like Echo. */
export function damageKind(e: { skill?: string; magic: boolean }): keyof typeof DMG_COLOR {
  if (!e.skill || e.skill === 'Split Shot') return 'auto';
  // Fizzwick's lit tar burns orange-red (Roger, Dec 6).
  if (e.skill === 'Tar Burn') return 'tarBurn';
  return e.magic ? 'magicSkill' : 'physSkill';
}

/** Crits keep their source color and get this gold glow on top. */
export const CRIT_GLOW = '#facc15';
