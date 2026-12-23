// Recolours for Searra (champion id `searra`), worn by her and by the dragon she turns into. The four older ones came
// from the Blender files.
//
// Her part colours: c2261b / 8a1410 / e83a20 hair, dark and light    8a221c / 5e120e / d4503a scales, dark and light
//   f6c850 gold  b8801e dark gold  e0443a gem  a08060 / 4a3428 horns and their rings  f3e6c8 claws  3a1a14 boots
//   d04632 / b02a24 wing skin, 5a0f0f wing bones    ff6a1a, ffd84d, fff6c0 flame    ff8a3a glowing scales
//   3a0a08 lashes  ffcf30 irises  e2714a cheek scales
// The dragon's: b81c1c / 6a0e0e / e0442c scales  2e1f18 spikes and horns  a8261c / 7a1410 wing skin, 4a0808 bones
//   fff3dc claws and teeth  ff8a1a glowing seams  ffd23a eyes  ff5a14 mouth
const skin = (name, title, blurb, extra = {}) => ({ id: `skin_searra_${name}`, type: 'skin', champion: 'searra', recolor: true, name: title, blurb, price: 400, ...extra });

export const catalog = [
  skin('dragonfruit', 'Dragonfruit', 'Sweet, full of seeds, and not to be picked by hand.', { hold: 'pass' }),
  skin('kintsugi', 'Fine Porcelain', 'Every crack is mended in gold. Nobody asks what happened to whoever dropped her.', { hold: 'pass' }),
  skin('bumble', 'Bumblewyrm', 'By every law of flight she should never leave the ground. She ate the lawmakers.', { hold: 'pass' }),
  skin('winterrose', 'Winter Rose', 'White as the first snow, red as whoever walked across it.', { hold: 'pass' }),
  skin('lastlight', 'Last Light', 'The whole sunset, every evening, whether or not the sun has finished with it.', { hold: 'pass' }),
];

/** One set of colours for her and the dragon. */
const both = (c) => ({
  c2261b: c.hair[0], '8a1410': c.hair[1], e83a20: c.hair[2],
  '8a221c': c.scale[0], '5e120e': c.scale[1], d4503a: c.scale[2], b81c1c: c.scale[0], '6a0e0e': c.scale[1], e0442c: c.scale[2],
  f6c850: c.gold[0], b8801e: c.gold[1], e0443a: c.gem,
  a08060: c.horn[0], '4a3428': c.horn[1], '2e1f18': c.horn[0], f3e6c8: c.claw, fff3dc: c.claw, '3a1a14': c.boot,
  d04632: c.wing[0], b02a24: c.wing[1], a8261c: c.wing[0], '7a1410': c.wing[1], '5a0f0f': c.bone, '4a0808': c.bone,
  ff6a1a: c.fire[0], ffd84d: c.fire[1], fff6c0: c.fire[2], ff5a14: c.fire[0], ff8a3a: c.glow, ff8a1a: c.glow,
  '3a0a08': c.lash, ffcf30: c.eye, ffd23a: c.eye, e2714a: c.cheek,
});

export const skins = {
  // hot-pink rind, lime scales' edges, white flesh for wings
  skin_searra_dragonfruit: both({
    hair: ['ff3f9a', 'c21c6c', 'ff8cc8'], scale: ['e0247f', '96155a', 'ff78b8'], gold: ['b9ee5a', '6fae2e'], gem: 'd4ff6a_n',
    horn: ['9fd848', '4f8a2a'], claw: 'c8f06a', boot: '3a1428', wing: ['fff6fb', 'f1dce8'], bone: 'e0247f',
    fire: ['ff4fa8_n', 'ffc0e0_n', 'ffffff_n'], glow: 'c6ff5a_n', lash: '4a0c2c', eye: 'b6ff3a_n', cheek: 'ff8cc0',
  }),
  // white glaze, cobalt brushwork, gold in the mends
  skin_searra_kintsugi: both({
    hair: ['2450b4', '15327c', '4f80e6'], scale: ['f3f6fb', '2450b4', 'c5d6f2'], gold: ['f2c14a_m', 'c8922a_m'], gem: 'ffd76a_n',
    horn: ['f3f6fb', '2450b4'], claw: 'f2c14a', boot: '15327c', wing: ['fbfdff', 'd3e0f5'], bone: 'f2c14a',
    fire: ['ffb52e_n', 'ffe08a_n', 'ffffff_n'], glow: 'ffc93a_n', lash: '0f2050', eye: '4f9aff_n', cheek: '8fb0ea',
  }),
  // yellow and black, with wings like windowpanes and a honey flame
  skin_searra_bumble: both({
    hair: ['2b2018', '19120d', 'ffc21a'], scale: ['ffc21a', '2b2018', 'ffe07a'], gold: ['fff1bf', 'd9a92a'], gem: 'ff9a1a_n',
    horn: ['2b2018', 'ffc21a'], claw: '2b2018', boot: '19120d', wing: ['d9f1fa', 'a8d4e8'], bone: '2b2018',
    fire: ['ffa51a_n', 'ffdf5a_n', 'fffbe0_n'], glow: 'ffb01a_n', lash: '19120d', eye: 'ffd21a_n', cheek: 'ffb347',
  }),
  // snow-white hair, black scales, crimson wings and flame
  skin_searra_winterrose: both({
    hair: ['f4f1f4', 'c9c3cf', 'ffffff'], scale: ['2b2a35', '191820', 'b3142f'], gold: ['dfe3ec_m', '9aa1b2_m'], gem: 'ff2f4f_n',
    horn: ['3a3844', 'dfe3ec'], claw: 'e9ecf2', boot: '191820', wing: ['cf1a38', '8f0f28'], bone: '2b2a35',
    fire: ['ff2747_n', 'ff8a9a_n', 'ffffff_n'], glow: 'ff2f4f_n', lash: '191820', eye: 'ff3a55_n', cheek: 'e58a98',
  }),
  // dusk from the ground up: violet scales, coral hair, wings of orange cloud and a pale star of a flame
  skin_searra_lastlight: both({
    hair: ['ff7a66', 'd9486e', 'ffc06a'], scale: ['5a3fa8', '36256e', 'b45cc0'], gold: ['ffd98a', 'e09a5a'], gem: 'ffe9a8_n',
    horn: ['2e2458', 'ff9a6a'], claw: 'ffe3b0', boot: '241a4a', wing: ['ffb05e', 'ff6f70'], bone: '6a3f9e',
    fire: ['ffd45a_n', 'fff0b0_n', 'ffffff_n'], glow: 'ffc06a_n', lash: '36256e', eye: 'ffd45a_n', cheek: 'ffa07a',
  }),
};
