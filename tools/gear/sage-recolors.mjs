// Recolours for Jinhou (champion id `sage`). Colour maps only: his staff and his clones wear them too.
//
// His part colours (tools/web-models.mjs):
//   c98a3c fur            a56a28 dark fur (ruff, ears, cheek tufts, tail rings)
//   f6d3ae face           f9e0c4 muzzle            f3c9a0 hands, inner ears, tail tip
//   5e320f brows          5b3416 nose              5b2410 mouth        fff7db eye whites
//   f59e0b irises (glow)  3a1a06 pupils AND the kilt's stripes
//   dc2626 armour, sleeves, scarf                  991b1b trousers, sash tails, shoulder caps
//   fbbf24 trim: circlet, collar, sash, cuffs, boot tips, staff caps      d49a12 breastplate, staff rings
//   ee9a3a tiger kilt     2e1a14 boots             ef4444 gems (glow)  c81e1e staff shaft

const skin = (name, title, blurb, extra = {}) => ({ id: `skin_sage_${name}`, type: 'skin', champion: 'sage', recolor: true, name: title, blurb, price: 400, ...extra });

export const catalog = [
  skin('sixeared', 'Six-Eared Rival', 'Same face, same staff, same boasts. Even the Buddha had to look twice.'),
  skin('peachthief', 'Peach Thief', 'Hired to guard the orchard of immortality. The peaches never stood a chance.', { fx: 'petals' }),
  skin('stoneegg', 'Stone Egg', 'Hatched from a mountain-top boulder. The moss came with him.'),
  skin('operastage', 'Opera Stage', 'Yellow silk, a white face and a red heart on it. Mind the somersaults.'),
  skin('snubnose', 'Golden Snub-Nose', 'The blue face is natural. He tells everyone he won it.'),
  skin('inkwash', 'Ink Wash', 'Painted in eleven strokes. The red seal is where the painter gave up and signed.'),
  skin('thunderfur', 'Thunder Fur', 'He caught one lightning bolt to see how it tasted. It has not left.'),
  skin('seapalace', 'Sea Palace', 'He went down to borrow a staff. He came back up with the wardrobe.'),
];

export const skins = {
  // the false monkey king: ink-black fur, imperial purple under the same gold, a bone-white pelt, jade-green eyes
  skin_sage_sixeared: {
    c98a3c: '2b2733', a56a28: '15131a',
    f6d3ae: 'bfaecb', f9e0c4: 'd9cce2', f3c9a0: '9c8aab',
    '5e320f': '100e15', '5b3416': '2f2438', '5b2410': '2a1a30', fff7db: 'f4f0ff',
    f59e0b: '6dff4a_n', '3a1a06': '0d0b11',
    dc2626: '6a2c9c', '991b1b': '3b1a5c',
    fbbf24: 'ffc933', d49a12: 'b98a10',
    ee9a3a: 'e4dccb', '2e1a14': '121017',
    ef4444: '6dff4a_n', c81e1e: '1d1a24',
  },
  // peach-skin fur, leaf-green armour, a blossom-pink kilt and a staff cut from the orchard
  skin_sage_peachthief: {
    c98a3c: 'f6a183', a56a28: 'de6f6a',
    f6d3ae: 'fff0e4', f9e0c4: 'fffaf2', f3c9a0: 'ffd8c8',
    '5e320f': '8a2f3c', '5b3416': 'a8445a', '5b2410': '7a2438', fff7db: 'ffffff',
    f59e0b: '4fd660_n', '3a1a06': '4a1326',
    dc2626: '63ad3c', '991b1b': '3c7a2c',
    fbbf24: 'ffe08a', d49a12: 'e9a84a',
    ee9a3a: 'ff8fae', '2e1a14': '4a2c1c',
    ef4444: 'ff4f8a_n', c81e1e: '7b4b2a',
  },
  // the newborn stone monkey: granite fur, moss armour, lichen trim and the two beams of gold light from his eyes
  skin_sage_stoneegg: {
    c98a3c: '8f969e', a56a28: '646b74',
    f6d3ae: 'cdd0d3', f9e0c4: 'e2e4e5', f3c9a0: 'b3b8bc',
    '5e320f': '363a40', '5b3416': '4a4e55', '5b2410': '3a3d42', fff7db: 'f3f1e4',
    f59e0b: 'ffe23a_n', '3a1a06': '23221f',
    dc2626: '5f7f38', '991b1b': '3b5425',
    fbbf24: 'c8c26a', d49a12: '8f8a44',
    ee9a3a: '8a705a', '2e1a14': '35383d',
    ef4444: 'ffe23a_n', c81e1e: '57524c',
  },
  // the stage Monkey King: yellow silk, royal-blue trim, crimson trousers, a white face with a red heart at the muzzle
  skin_sage_operastage: {
    c98a3c: 'e9a51a', a56a28: 'c27c0e',
    f6d3ae: 'fbf6f1', f9e0c4: 'e5343f', f3c9a0: 'f8e4d6',
    '5e320f': '15100c', '5b3416': '1a120e', '5b2410': '5a0e16', fff7db: 'ffffff',
    f59e0b: 'ffb81a_n', '3a1a06': '17100a',
    dc2626: 'ffd42a', '991b1b': 'c41d3a',
    fbbf24: '2f5be0', d49a12: '1c3a9c',
    ee9a3a: 'f5f0e4', '2e1a14': '15130f',
    ef4444: 'ff3b30_n', c81e1e: 'd4202a',
  },
  // dressed by the Dragon King of the Eastern Sea: sea-foam fur, deep-blue armour, pearl trim, a kelp kilt, coral gems
  skin_sage_seapalace: {
    c98a3c: 'd8ebf1', a56a28: '9fc3d3',
    f6d3ae: 'ffe9dc', f9e0c4: 'fff5ee', f3c9a0: 'f7d3c4',
    '5e320f': '2c5a78', '5b3416': '6a4a58', '5b2410': '5a2a3a', fff7db: 'ffffff',
    f59e0b: '4fe4ff_n', '3a1a06': '0c2c3c',
    dc2626: '1e63b0', '991b1b': '123c7c',
    fbbf24: 'f1efe2', d49a12: 'a9c4cc',
    ee9a3a: '2fb7a2', '2e1a14': '0f2a48',
    ef4444: 'ff7458_n', c81e1e: '0e8f93',
  },
  // the golden snub-nosed monkey of the snow mountains: flame-gold fur, a sky-blue face, pine-green armour
  skin_sage_snubnose: {
    c98a3c: 'f58f1e', a56a28: 'c9561a',
    f6d3ae: '86c2f0', f9e0c4: 'e4f3fc', f3c9a0: '5f8fc0',
    '5e320f': '7a3210', '5b3416': '3a6ea5', '5b2410': '274a70', fff7db: 'ffffff',
    f59e0b: 'ffd23a_n', '3a1a06': '10231f',
    dc2626: '1c7a5c', '991b1b': '0f4c3c',
    fbbf24: 'f7ecd0', d49a12: 'cbb27a',
    ee9a3a: 'e8eef2', '2e1a14': '14302a',
    ef4444: '86e0ff_n', c81e1e: '14614a',
  },
  // brush and ink on rice paper, with one red seal
  skin_sage_inkwash: {
    c98a3c: 'f3efe6', a56a28: '2b2b30',
    f6d3ae: 'fbf8f1', f9e0c4: 'ffffff', f3c9a0: '8c8a8a',
    '5e320f': '17171a', '5b3416': '17171a', '5b2410': '2b2b30', fff7db: 'ffffff',
    f59e0b: 'd92323_n', '3a1a06': '101013',
    dc2626: '56565e', '991b1b': '1d1d21',
    fbbf24: 'c9c5bb', d49a12: '84827f',
    ee9a3a: 'ece7db', '2e1a14': '101013',
    ef4444: 'e02424_n', c81e1e: '1d1d21',
  },
  // slate fur and black-blue armour, with every bit of trim lit up
  skin_sage_thunderfur: {
    c98a3c: '3a4458', a56a28: '1f2634',
    f6d3ae: 'a9bdd2', f9e0c4: 'd3e0ec', f3c9a0: '7f95ad',
    '5e320f': '10141d', '5b3416': '1f2634', '5b2410': '1f2634', fff7db: '10141d',
    f59e0b: '6ff0ff_n', '3a1a06': '0d1119',
    dc2626: '22335c', '991b1b': '141e3a',
    fbbf24: '3fd8ff_n', d49a12: '2c6f9e',
    ee9a3a: '56627a', '2e1a14': '10141d',
    ef4444: 'ffffff_n', c81e1e: '141e3a',
  },
};
