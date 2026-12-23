// Colour-only skins for Tilly, each with its own map for Bolt (<skin id>_bolt).
// Part colours (palette.txt). Tilly: 3d4a63 trousers, 5e3416 dark leather (boots, belt, straps, gloves, goggle strap),
// d4a64a brass (boot trim, cog in hand), 2f7d5b shirt, 1f5a41 collar and cuffs, 9a5b2c apron and tool roll, fcd34d buckle,
// 9aa7b4 wrench steel, c3cdd8 wrench jaws, ef4444 wrench grip, facc15 screwdriver, b8862e goggle rims and back cog,
// 7c5a1e goggle bridge and cog hub, e0763a / b94d1c hair, 5ec8d8 lens, 1f8a70 iris, 8a3a12 brows.
// Skin, blush, freckles, nose, mouth and the whites (ffffff, shared with the team ring) are left alone.
// Bolt: d4a64a body, b8862e bands, tail spring and muzzle, 7c5a1e ears, legs, jaw and key shaft,
// fcd34d eyes (they glow already), rivets, tail ball and key, 2a1a08 nose, e0655a tongue.
const P = 400;
const skin = (name, title, blurb) => ({ id: `skin_tilly_${name}`, type: 'skin', champion: 'tilly', recolor: true, name: title, blurb, price: P });

export const catalog = [
  skin('nightwatch', 'Night Watchmaker', 'Navy serge and silver tools. Bolt got polished until the moon could check its hair in him.'),
  skin('gumball', 'Penny Gumball', 'Pink hair, mint stripes, and a cherry-red dog that rattles when he runs.'),
  skin('atticfind', 'Attic Find', 'Forty years under a dust sheet. The green is not paint, and Bolt would rather not discuss it.'),
  skin('blacklight', 'Blacklight Shift', 'The workshop after closing time. Everything that glows was supposed to.'),
  skin('rosegold', 'Rose Gold', 'A customer finally paid an invoice. Bolt now has to be polished, and he loves it.'),
  skin('puddleday', 'Puddle Day', 'Yellow oilskin, green wellies, a dog painted like a frog. He is rustproof. Mostly.'),
  skin('dunes', 'Dune Salvager', 'Everything she wears came out of the sand. So did he.'),
  skin('roadworks', 'Roadworks', 'Hi-vis apron, digger-yellow dog. Expect delays, mostly for the other team.'),
];

export const skins = {
  // 1. Midnight clockmaker: navy, slate and silver, ink-blue hair, a moonlit lens.
  skin_tilly_nightwatch: {
    '3d4a63': '2a2d3a', '5e3416': '15182a', 'd4a64a': 'c9d2de_m', '2f7d5b': '2f55b8', '1f5a41': '1d3a86',
    '9a5b2c': '4a5878', 'fcd34d': 'f2f6fb_m', '9aa7b4': 'dde4ec_m', 'c3cdd8': 'ffffff_m', 'ef4444': '3b6fe0',
    'facc15': '8fb8ff', 'b8862e': 'aab4c4_m', '7c5a1e': '6b7488_m', 'e0763a': '36458c', 'b94d1c': '222c5e',
    '5ec8d8': 'a8d8ff_n', '1f8a70': '3b6fe0', '8a3a12': '1a2147',
  },
  skin_tilly_nightwatch_bolt: {
    'd4a64a': 'dfe5ec_m', 'b8862e': '9aa5b6_m', '7c5a1e': '5b6478_m', 'fcd34d': '4da3ff', '2a1a08': '15182a', 'e0655a': '7fb4ff',
  },

  // 2. Candy-shop toymaker: bubblegum hair, mint shirt, cream apron; Bolt is a cherry-red gumball machine.
  skin_tilly_gumball: {
    '3d4a63': 'f2a6c4', '5e3416': 'b0306a', 'd4a64a': 'ffd9e6', '2f7d5b': '7fe0c4', '1f5a41': '4fbf9f',
    '9a5b2c': 'fff1dc', 'fcd34d': 'e0243a', '9aa7b4': 'ff8fb8', 'c3cdd8': 'ffc2d8', 'ef4444': 'fff1dc',
    'facc15': '7fe0c4', 'b8862e': 'e0243a', '7c5a1e': 'a01428', 'e0763a': 'ff6fae', 'b94d1c': 'd9418a',
    '5ec8d8': 'b8f5e4', '1f8a70': '3fae8f', '8a3a12': 'b0306a',
  },
  skin_tilly_gumball_bolt: {
    'd4a64a': 'e0243a', 'b8862e': 'fff1dc', '7c5a1e': 'a01428', 'fcd34d': '7fe0c4', '2a1a08': '5a0c18', 'e0655a': 'ff8fb8',
  },

  // 3. Verdigris antique: faded sepia clothes, grey hair, green corroded copper; Bolt is all patina with bare copper worn through.
  skin_tilly_atticfind: {
    '3d4a63': '5a4a3c', '5e3416': '33261c', 'd4a64a': '5fb5a0', '2f7d5b': 'cdbf9c', '1f5a41': '9c8c68',
    '9a5b2c': '7a5a40', 'fcd34d': 'c0683a', '9aa7b4': '7a8a80', 'c3cdd8': 'a6b4a8', 'ef4444': '8a4a2a',
    'facc15': 'c0683a', 'b8862e': '3f9484', '7c5a1e': '25665c', 'e0763a': 'b9b4a6', 'b94d1c': '8c877a',
    '5ec8d8': 'e8c56a', '1f8a70': '6a8f58', '8a3a12': '6e695e',
  },
  skin_tilly_atticfind_bolt: {
    'd4a64a': '5fb5a0', 'b8862e': '2f8072', '7c5a1e': 'b5623a', 'fcd34d': 'ffb347', '2a1a08': '1c2a26', 'e0655a': 'd98a5a',
  },

  // 4. Blacklight workshop: violet and near-black, hot pink hair, acid-green lens; Bolt is a black chassis with pink bands.
  skin_tilly_blacklight: {
    '3d4a63': '1a1626', '5e3416': '120f1c', 'd4a64a': 'ff3fa4', '2f7d5b': '4a22a0', '1f5a41': '2e1470',
    '9a5b2c': '241c3a', 'fcd34d': 'b6ff2e', '9aa7b4': '6a5acd', 'c3cdd8': '9d8cff', 'ef4444': 'b6ff2e',
    'facc15': 'ff3fa4', 'b8862e': '2a2440', '7c5a1e': 'ff3fa4', 'e0763a': 'ff3fa4', 'b94d1c': 'c2187a',
    '5ec8d8': 'b6ff2e_n', '1f8a70': '8a4dff', '8a3a12': '7a1050',
  },
  skin_tilly_blacklight_bolt: {
    'd4a64a': '2a2440', 'b8862e': 'ff3fa4', '7c5a1e': '15121f', 'fcd34d': 'b6ff2e', '2a1a08': 'ff3fa4', 'e0655a': '9d8cff',
  },

  // 5. Road crew: asphalt grey, a safety-orange apron with black straps, chestnut hair; Bolt is a digger in yellow and black.
  skin_tilly_roadworks: {
    '3d4a63': '3a3f47', '5e3416': '1f2126', 'd4a64a': 'f5c518', '2f7d5b': '6b7682', '1f5a41': '4a535d',
    '9a5b2c': 'ff7a1a', 'fcd34d': 'e8edf2_m', '9aa7b4': 'f5c518', 'c3cdd8': 'ffe36a', 'ef4444': '1f2126',
    'facc15': 'e8edf2', 'b8862e': 'f5c518', '7c5a1e': '1f2126', 'e0763a': '7a4322', 'b94d1c': '552b12',
    '5ec8d8': 'ffb020', '1f8a70': '6b4a2a', '8a3a12': '4a2410',
  },
  skin_tilly_roadworks_bolt: {
    'd4a64a': 'f5c518', 'b8862e': '1f2126', '7c5a1e': '3a3f47', 'fcd34d': 'ff7a1a', '2a1a08': '1f2126', 'e0655a': 'e0655a',
  },

  // 6. The good invoice: aubergine velvet, lilac-silver hair, everything metal in rose gold.
  skin_tilly_rosegold: {
    '3d4a63': '3a2140', '5e3416': '2a1730', 'd4a64a': 'dd8c8c_m', '2f7d5b': '7a3f86', '1f5a41': '532a5e',
    '9a5b2c': 'f3e3ea', 'fcd34d': 'f6c4bc_m', '9aa7b4': 'd99a9c_m', 'c3cdd8': 'f8d8d4_m', 'ef4444': '7a3f86',
    'facc15': 'f6c4bc', 'b8862e': 'b9656e_m', '7c5a1e': '8a4450_m', 'e0763a': 'cfc2e0', 'b94d1c': 'a796c0',
    '5ec8d8': 'ffd0e4', '1f8a70': '8a4fa0', '8a3a12': '6d5a86',
  },
  skin_tilly_rosegold_bolt: {
    'd4a64a': 'dd8c8c_m', 'b8862e': 'b9656e_m', '7c5a1e': '7a3f86', 'fcd34d': 'fff0e0', '2a1a08': '2a1730', 'e0655a': 'e879a6',
  },

  // 7. Rain gear: a yellow oilskin over a navy jersey, green wellies, dark hair; Bolt is painted up as a frog.
  skin_tilly_puddleday: {
    '3d4a63': '35507a', '5e3416': '2f8f4a', 'd4a64a': 'f4f1e6', '2f7d5b': 'ffcf1f', '1f5a41': 'e0a80c',
    '9a5b2c': 'ffdc4a', 'fcd34d': '2f8f4a', '9aa7b4': '5aa9dc', 'c3cdd8': '9fd4f2', 'ef4444': 'ffcf1f',
    'facc15': '2f8f4a', 'b8862e': '2f8f4a', '7c5a1e': '1f6a36', 'e0763a': '5a3524', 'b94d1c': '3d2217',
    '5ec8d8': 'bfe8ff', '1f8a70': '35507a', '8a3a12': '33190f',
  },
  skin_tilly_puddleday_bolt: {
    'd4a64a': '6cc644', 'b8862e': 'f2eeb4', '7c5a1e': '3f8f34', 'fcd34d': 'ffd21f', '2a1a08': '1c3a1a', 'e0655a': 'ff7a9a',
  },

  // 8. Desert scavenger: sand linen, a turquoise scarf and lens, sun-bleached hair; Bolt is rust with turquoise joints.
  skin_tilly_dunes: {
    '3d4a63': '8a6a48', '5e3416': '4a3020', 'd4a64a': 'b0552e', '2f7d5b': 'e8d3a4', '1f5a41': '1fa3a0',
    '9a5b2c': 'b88a56', 'fcd34d': '2fc0b8', '9aa7b4': '8a5a40', 'c3cdd8': 'b07a54', 'ef4444': '1fa3a0',
    'facc15': '2fc0b8', 'b8862e': '7a3a22', '7c5a1e': '4f2616', 'e0763a': 'f0d9a0', 'b94d1c': 'cfae70',
    '5ec8d8': '3fe0d8_n', '1f8a70': '1f7f8a', '8a3a12': '9a7a48',
  },
  skin_tilly_dunes_bolt: {
    'd4a64a': 'b5562c', 'b8862e': '7d3a20', '7c5a1e': '1fa3a0', 'fcd34d': '3fe0d8', '2a1a08': '2a1610', 'e0655a': 'e8b07a',
  },
};
