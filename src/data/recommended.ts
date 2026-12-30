// Recommended stats and one recommended item per champion, shown in the champion picker and the shop.
// Picked from each kit's scaling and checked with scripts/recommend.ts (win-rate gain from adding
// one stat bundle or one finished item to a round-8 bot board, vs bots of every champion).

export type RecStat = 'hp' | 'ad' | 'ap' | 'as' | 'crit' | 'armor' | 'mr' | 'haste' | 'manaRegen' | 'mana' | 'lifesteal';

export const REC_STAT: Record<RecStat, { icon: string; name: string; color: string }> = {
  hp: { icon: '❤️', name: 'Max HP', color: '#fca5a5' },
  ad: { icon: '⚔️', name: 'Attack damage', color: '#fdba74' },
  ap: { icon: '✨', name: 'Ability power', color: '#c4b5fd' },
  as: { icon: '⚡', name: 'Attack speed', color: '#fde68a' },
  crit: { icon: '🎯', name: 'Crit chance', color: '#fda4af' },
  armor: { icon: '🛡️', name: 'Armor', color: '#cbd5e1' },
  mr: { icon: '🧿', name: 'Magic resist', color: '#93c5fd' },
  haste: { icon: '⏱️', name: 'Haste', color: '#a5f3fc' },
  manaRegen: { icon: '💧', name: 'Mana regen', color: '#7dd3fc' },
  mana: { icon: '💧', name: 'Starting mana', color: '#7dd3fc' },
  lifesteal: { icon: '🩸', name: 'Lifesteal', color: '#f87171' },
};

export interface RecommendedBuild {
  /** Most important first. */
  stats: { stat: RecStat; why: string }[];
  /** Recommended item id. */
  item: string;
  why: string;
}

export const RECOMMENDED: Record<string, RecommendedBuild> = {
  brakka: {
    stats: [
      { stat: 'armor', why: 'His passive boosts item armor, and Shield Bash and Ironclad Challenge\'s Thorns scale with it.' },
      { stat: 'hp', why: 'More HP means a bigger max HP shield, and he lasts long enough to taunt again.' },
      { stat: 'ad', why: 'Shield Bash and his basic attacks hit harder, so taunted enemies take real damage.' },
    ],
    item: 'colossus_maul',
    why: 'Attack damage and a big chunk of HP, and Crushing Blow adds max HP damage and a stun to his sword swings.',
  },
  lyra: {
    stats: [
      { stat: 'ap', why: 'Her passive boosts item AP, and Arcane Lance, Repulse and Starfall all scale with it.' },
      { stat: 'haste', why: 'Arcane Lance has a long cooldown, so haste means more lances and more Starfall charge.' },
      { stat: 'hp', why: 'She is squishy. Extra HP buys time for Repulse to keep melee champions away.' },
    ],
    item: 'echoing_lantern',
    why: 'AP, mana regen and haste, and every skill that lands fires a bonus echo bolt.',
  },
  pebble: {
    stats: [
      { stat: 'hp', why: 'Growth stacks multiply max HP, and Rockfist, Stonewall and Landslide all deal max HP damage.' },
      { stat: 'ad', why: 'Each Growth stack adds AD, so attack damage pays off more as he grows.' },
      { stat: 'mr', why: 'Pebble starts small and slow. Resists keep mages from killing him before he grows.' },
    ],
    item: 'mountainheart_v2',
    why: 'His own core item: he starts every fight with Growth stacks, and each stack gives more max HP.',
  },
  wren: {
    stats: [
      { stat: 'ad', why: 'Her arrows, Piercing Arrow and every Volley arrow scale with AD.' },
      { stat: 'crit', why: 'Some arrows already crit, and with a Boundless item her Piercing Arrow and Volley crit too.' },
      { stat: 'as', why: 'More arrows means more crits and more ultimate charge for Volley.' },
    ],
    item: 'boundless_edge',
    why: 'Damage and crit chance, and Piercing Arrow and every Volley arrow can crit.',
  },
  kesh: {
    stats: [
      { stat: 'ap', why: 'Shadowstep, Twin Fangs and Veil Flurry scale with AP, and his attacks add a share of AP.' },
      { stat: 'crit', why: 'Each crit adds ultimate charge, and with a Boundless item his skills crit too.' },
      { stat: 'haste', why: 'More Shadowsteps means more blinks and more time untargetable in the Veil.' },
    ],
    item: 'boundless_orb',
    why: 'His core item: AP and crit chance, and his skills and Veil Flurry can crit.',
  },
  fizzwick: {
    stats: [
      { stat: 'ap', why: 'Blast Mine, Big Boom and his blowdarts scale with AP.' },
      { stat: 'haste', why: 'Blast Mine has a short cooldown, so haste means more mines on the field for Big Boom.' },
      { stat: 'hp', why: 'He is small and squishy. Extra HP keeps him alive while the enemy walks into his mines.' },
    ],
    item: 'hollowvoid_rod',
    why: 'His core item: AP, mana regen for more mines, and magic pen so every mine and Big Boom hits through magic resist.',
  },
  varro: {
    stats: [
      { stat: 'ad', why: 'My Best Weapon, Blade Recall and her basic attacks all scale with AD, and the swing counts the swung weapon\'s AD again.' },
      { stat: 'hp', why: 'She fights in melee range and needs to live long enough to recall a full set of blades.' },
      { stat: 'crit', why: 'My Best Weapon rolls the swung weapon\'s own crit chance, so a crit blade makes the swing spike.' },
    ],
    item: 'crimson_drinker',
    why: 'Her core item: a high-AD weapon, so it becomes the weapon she swings, and its lifesteal heals on every swing.',
  },
  hektor: {
    stats: [
      { stat: 'ap', why: 'Doom Laser, its fire wall, Orbital Laser and his zaps all scale with AP.' },
      { stat: 'haste', why: 'More Runic Snares means more Orbital Laser hits and more beams lined up on the enemy.' },
      { stat: 'manaRegen', why: 'Mana spent charges Orbital Laser, and his skills need it to keep the zones coming.' },
    ],
    item: 'wizards_overhat',
    why: 'His core item: lots of AP, and bonus magic damage on every beam, fire wall, Snare Shot and Orbital Laser.',
  },
  // Roger, Dec 21: a tanky mage. Sorrowveil; AP, then HP, then resists.
  searra: {
    stats: [
      { stat: 'ap', why: 'Fireblast, Flame Wave, her burn, Gorge and Fury Wing all scale with AP.' },
      { stat: 'hp', why: 'She fights up close and wants long fights: the more of the floor burns, the more she heals.' },
      { stat: 'armor', why: 'Armor and magic resist keep her standing in her fire while it does the work.' },
    ],
    item: 'sorrowveil',
    why: 'A second burn on every skill, and the HP to stand in the fire while the floor fills with it.',
  },
  rex: {
    stats: [
      { stat: 'ad', why: 'Envelopes, Cold Call, Slide Deck and Demo and Close all scale with AD.' },
      { stat: 'as', why: 'More envelopes from any range, and faster charge for Demo and Close.' },
      { stat: 'crit', why: 'His envelopes can crit, and Lucky Coins bring crit along with gold.' },
    ],
    item: 'lucky_coin',
    why: 'His core item: gold every round, and each coin raises the execute line on Demo and Close.',
  },
  sage: {
    stats: [
      { stat: 'as', why: 'His staff and his clones\' staffs spin faster, and both ends hit.' },
      { stat: 'ad', why: 'His staff, Ruyi Thrust, his clones and Thousand Hairs all scale with AD.' },
      { stat: 'hp', why: 'He fights up close, and his clones only buy him time.' },
    ],
    item: 'fallen_kings_edge',
    why: 'Attack damage, attack speed and lifesteal for a staff that hits with both ends.',
  },
  burdock: {
    stats: [
      { stat: 'ad', why: 'Leechvine, Flytrap, his basic attacks and most plants scale with AD.' },
      { stat: 'hp', why: 'He fights up close, and his plants win long fights.' },
      { stat: 'manaRegen', why: 'More casts fill Photosynthesis sooner, so plants fire more often.' },
    ],
    item: 'bloodrose',
    why: 'His core plant: more AD for every vine and thorn, and a beam that heals him on every Photosynthesis.',
  },
  tilly: {
    stats: [
      { stat: 'ap', why: "Fetch!, Rattle and Overwind all scale with AP." },
      { stat: 'as', why: 'More gears wind Bolt up faster, so he lunges more often.' },
      { stat: 'manaRegen', why: 'More Fetch! and Rattle casts, and Overwind fills sooner.' },
    ],
    item: 'wizards_overhat',
    why: 'Her core item: a big pile of AP for every bite, burst and rattle Bolt makes.',
  },
};
