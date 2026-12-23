// @ts-nocheck
// Built by `npm run build:wallet` from src/server/walletFunction.ts. Do not edit by hand.

// <define:import.meta.env>
var define_import_meta_env_default = {};

// src/data/gearList.json
var gearList_default = [
  { id: "skin_brakka_obsidian", type: "skin", champion: "brakka", name: "Obsidian Warlord", blurb: "Black plate, crimson trim and ash-grey hide.", price: 400 },
  { id: "head_brakka_crest", type: "head", champion: "brakka", name: "Warchief's Crest", blurb: "A red plume from brow to nape, with two hanging feathers.", price: 250 },
  { id: "back_brakka_banner", type: "back", champion: "brakka", name: "War Banner", blurb: "His clan's banner, carried high on his back.", price: 300 },
  { id: "weapon_brakka_molten", type: "weapon", champion: "brakka", name: "Molten Greatsword", blurb: "A jagged obsidian blade with a core of lava.", price: 350, replace: "Sword" },
  { id: "skin_brakka_frost", type: "skin", champion: "brakka", name: "Frostborn Jarl", blurb: "Ice-blue hide, steel-blue plate and a frozen shield.", price: 400 },
  { id: "head_brakka_skull", type: "head", champion: "brakka", name: "Trophy Skull", blurb: "A beast's skull on his helm, and bone spikes round the rim.", price: 250 },
  { id: "back_brakka_wings", type: "back", champion: "brakka", name: "Wyvern Wings", blurb: "A pair of leathery red wings. He says he won them fairly.", price: 300 },
  { id: "weapon_brakka_frostaxe", type: "weapon", champion: "brakka", name: "Frost Axe", blurb: "A long double axe with blades of blue ice.", price: 350, replace: "Sword" },
  { id: "skin_brakka_gilded", type: "skin", champion: "brakka", name: "Gilded Champion", blurb: "Golden plate, a white shield and red leather.", price: 400 },
  { id: "skin_brakka_ashen", type: "skin", champion: "brakka", name: "Ashen Raider", blurb: "Violet-grey hide, copper plate and a teal shield.", price: 400 },
  { id: "side_brakka_embers", type: "side", champion: "brakka", name: "Ember Ring", blurb: "Shards of fire that circle his waist.", price: 500 },
  { id: "skin_lyra_eclipse", type: "skin", champion: "lyra", name: "Midnight Eclipse", blurb: "Night-blue robes, silver trim and pale starlit hair.", price: 400 },
  { id: "head_lyra_halo", type: "head", champion: "lyra", name: "Constellation Halo", blurb: "A ring of stars, a moon and a little planet round her hat.", price: 250 },
  { id: "back_lyra_wings", type: "back", champion: "lyra", name: "Comet Wings", blurb: "Two fans of glowing crystal feathers.", price: 300 },
  { id: "skin_lyra_rose", type: "skin", champion: "lyra", name: "Rose Quartz", blurb: "Pink robes and a teal hat, for a softer kind of magic.", price: 400 },
  { id: "head_lyra_cat", type: "head", champion: "lyra", name: "Hat Cat", blurb: "A small black cat who rides on the brim of her hat.", price: 250 },
  { id: "back_lyra_tomes", type: "back", champion: "lyra", name: "Orbiting Tomes", blurb: "Three open spellbooks that circle her as she casts.", price: 500 },
  { id: "skin_lyra_emerald", type: "skin", champion: "lyra", name: "Emerald Sage", blurb: "Forest-green robes and golden hair.", price: 400 },
  { id: "skin_lyra_sunfire", type: "skin", champion: "lyra", name: "Sunfire", blurb: "White robes, a flame-red hat and a blazing star.", price: 400 },
  { id: "side_lyra_familiar", type: "side", champion: "lyra", name: "Star Familiar", blurb: "A small smiling star that floats at her shoulder.", price: 300 },
  { id: "skin_pebble_magma", type: "skin", champion: "pebble", name: "Magma Core", blurb: "Black basalt under a cap of glowing lava.", price: 400 },
  { id: "head_pebble_nest", type: "head", champion: "pebble", name: "Songbird Nest", blurb: "A bluebird has moved in. Pebble doesn't mind.", price: 250 },
  { id: "back_pebble_crystals", type: "back", champion: "pebble", name: "Crystal Spines", blurb: "Amethyst crystals growing out of its back.", price: 300 },
  { id: "weapon_pebble_geode", type: "weapon", champion: "pebble", name: "Geode Flail", blurb: "A dark stone cracked open on glowing crystals.", price: 350, replace: "Boulder" },
  { id: "skin_pebble_frost", type: "skin", champion: "pebble", name: "Glacier Heart", blurb: "Blue ice all through, under a cap of fresh snow.", price: 400 },
  { id: "head_pebble_crown", type: "head", champion: "pebble", name: "Tiny Crown", blurb: "A little jewelled crown. King of the rock pile.", price: 250 },
  { id: "back_pebble_mushrooms", type: "back", champion: "pebble", name: "Mushroom Patch", blurb: "Red toadstools on its back, and one that glows.", price: 300 },
  { id: "weapon_pebble_anchor", type: "weapon", champion: "pebble", name: "Iron Anchor", blurb: "A ship's anchor on the end of the chain.", price: 350, replace: "Boulder" },
  { id: "skin_pebble_gold", type: "skin", champion: "pebble", name: "Golden Nugget", blurb: "Solid gold, with a cap of jade moss.", price: 400 },
  { id: "skin_pebble_blossom", type: "skin", champion: "pebble", name: "Cherry Blossom", blurb: "Pale stone under a drift of pink petals.", price: 400 },
  { id: "side_pebble_butterflies", type: "side", champion: "pebble", name: "Butterflies", blurb: "Three butterflies that flutter round it.", price: 500 },
  { id: "skin_wren_frost", type: "skin", champion: "wren", name: "Frost Stalker", blurb: "Snow-white cloak, ice-blue trim and a white bow.", price: 400 },
  { id: "head_wren_antlers", type: "head", champion: "wren", name: "Antler Crown", blurb: "A stag's antlers, with holly over the brow.", price: 250 },
  { id: "back_wren_hawk", type: "back", champion: "wren", name: "Hawk Companion", blurb: "A hawk that glides at her shoulder.", price: 300 },
  { id: "skin_wren_autumn", type: "skin", champion: "wren", name: "Autumn Scout", blurb: "A cloak of orange leaves, golden hair and a yellow feather.", price: 400 },
  { id: "head_wren_foxears", type: "head", champion: "wren", name: "Fox Ears", blurb: "A pair of russet ears sewn onto her hood.", price: 250 },
  { id: "back_wren_foxtail", type: "back", champion: "wren", name: "Fox Tail", blurb: "A bushy tail with a white tip.", price: 300 },
  { id: "skin_wren_shadow", type: "skin", champion: "wren", name: "Nightshade", blurb: "A black cloak lined in violet, and silver hair.", price: 400 },
  { id: "skin_wren_rosethorn", type: "skin", champion: "wren", name: "Rose Thorn", blurb: "A crimson cloak, raven hair and a white feather.", price: 400 },
  { id: "side_wren_squirrel", type: "side", champion: "wren", name: "Squirrel", blurb: "A red squirrel with an acorn, riding a leaf beside her.", price: 300 },
  { id: "skin_kesh_bloodmoon", type: "skin", champion: "kesh", name: "Blood Moon", blurb: "Dark crimson cloak, a bone-white veil and red eyes.", price: 400 },
  { id: "head_kesh_horns", type: "head", champion: "kesh", name: "Oni Horns", blurb: "Crimson horns banded in gold, and a glowing brow gem.", price: 250 },
  { id: "back_kesh_tail", type: "back", champion: "kesh", name: "Scorpion Tail", blurb: "A plated tail with its sting held over her head.", price: 300 },
  { id: "skin_kesh_jade", type: "skin", champion: "kesh", name: "Jade Viper", blurb: "A deep green cloak, a gold veil and venom-green blades.", price: 400 },
  { id: "head_kesh_bladehalo", type: "head", champion: "kesh", name: "Blade Halo", blurb: "Five daggers that hang in a fan behind her head.", price: 250 },
  { id: "back_kesh_shuriken", type: "back", champion: "kesh", name: "Great Shuriken", blurb: "A huge throwing star slung across her back.", price: 300 },
  { id: "skin_kesh_sandstorm", type: "skin", champion: "kesh", name: "Sandstorm", blurb: "A desert-tan cloak, a red veil and golden blades.", price: 400 },
  { id: "skin_kesh_ghost", type: "skin", champion: "kesh", name: "Pale Ghost", blurb: "A white cloak, an ice-blue veil and violet blades.", price: 400 },
  { id: "side_kesh_wisps", type: "side", champion: "kesh", name: "Spirit Wisps", blurb: "Three violet ghost-flames that circle her.", price: 500 },
  { id: "skin_fizzwick_frostbeard", type: "skin", champion: "fizzwick", name: "Frostbeard", blurb: "A snow-white beard, a blue cap and a bomb of ice.", price: 400 },
  { id: "head_fizzwick_whirligig", type: "head", champion: "fizzwick", name: "Whirligig Cap", blurb: "A propeller on his cap. It really spins.", price: 400 },
  { id: "back_fizzwick_rocket", type: "back", champion: "fizzwick", name: "Rocket Pack", blurb: "Two brass rockets, lit and ready. Probably safe.", price: 300 },
  { id: "skin_fizzwick_winterfest", type: "skin", champion: "fizzwick", name: "Winterfest", blurb: "A red coat and cap, and a beard as white as snow.", price: 400 },
  { id: "head_fizzwick_tophat", type: "head", champion: "fizzwick", name: "Tinker's Top Hat", blurb: "A tall hat with a red band and a brass gear.", price: 250 },
  { id: "back_fizzwick_key", type: "back", champion: "fizzwick", name: "Wind-up Key", blurb: "A big brass key in his back. It turns on its own.", price: 400 },
  { id: "skin_fizzwick_royal", type: "skin", champion: "fizzwick", name: "Royal Tinker", blurb: "A purple coat, gold trim and a coal-black beard.", price: 400 },
  { id: "skin_fizzwick_toxic", type: "skin", champion: "fizzwick", name: "Toxic Brew", blurb: "A hazard-yellow coat, a green beard and a glowing bomb.", price: 400 },
  { id: "side_fizzwick_blimp", type: "side", champion: "fizzwick", name: "Mini Blimp", blurb: "A toy airship that floats along beside him.", price: 300 },
  { id: "skin_varro_crimson", type: "skin", champion: "varro", name: "Crimson Duelist", blurb: "A blood-red coat, raven hair and a sapphire.", price: 400 },
  { id: "head_varro_tricorn", type: "head", champion: "varro", name: "Plumed Tricorn", blurb: "A navy three-cornered hat with a long red plume.", price: 250 },
  { id: "back_varro_scarf", type: "back", champion: "varro", name: "Windblown Scarf", blurb: "A red scarf with two tails streaming behind her.", price: 300 },
  { id: "skin_varro_tidal", type: "skin", champion: "varro", name: "Tidecaller", blurb: "A sea-teal coat, violet hair and a gold ribbon.", price: 400 },
  { id: "head_varro_wolf", type: "head", champion: "varro", name: "Wolf Pelt", blurb: "A grey wolf's head worn as a hood, the pelt down her back.", price: 250 },
  { id: "back_varro_cape", type: "back", champion: "varro", name: "Duelist's Cape", blurb: "A blue cape with a gold yoke and a gold star.", price: 300 },
  { id: "skin_varro_snowfox", type: "skin", champion: "varro", name: "Snow Fox", blurb: "A white coat and ice-blue hair.", price: 400 },
  { id: "skin_varro_corsair", type: "skin", champion: "varro", name: "Emerald Corsair", blurb: "A green coat, flame-red hair and a gold ribbon.", price: 400 },
  { id: "side_varro_parrot", type: "side", champion: "varro", name: "Parrot", blurb: "A scarlet parrot that flies at her shoulder.", price: 300 },
  { id: "skin_hektor_void", type: "skin", champion: "hektor", name: "Void Engineer", blurb: "Deep-blue cloak, a brass faceplate and cyan optics.", price: 400 },
  { id: "head_hektor_halo", type: "head", champion: "hektor", name: "Targeting Halo", blurb: "A glowing reticle that hovers over his hood.", price: 250 },
  { id: "back_hektor_reactor", type: "back", champion: "hektor", name: "Reactor Pack", blurb: "A humming power core with coolant tanks.", price: 300 },
  { id: "pet_hektor_saucer", type: "pet", champion: "hektor", name: "Scout Saucer", blurb: "A little flying saucer instead of his satellite.", price: 350, replace: "Drone" },
  { id: "skin_hektor_solar", type: "skin", champion: "hektor", name: "Solar Engineer", blurb: "White robes, gold plate and warm amber optics.", price: 400 },
  { id: "head_hektor_radar", type: "head", champion: "hektor", name: "Radar Dish", blurb: "A little dish over his hood that sweeps the sky.", price: 400 },
  { id: "back_hektor_missiles", type: "back", champion: "hektor", name: "Missile Rack", blurb: "Two launch pods, loaded with red-tipped missiles.", price: 300 },
  { id: "pet_hektor_moon", type: "pet", champion: "hektor", name: "Pocket Moon", blurb: "A small cratered moon, flag and all, instead of his satellite.", price: 350, replace: "Drone" },
  { id: "skin_hektor_reclaimer", type: "skin", champion: "hektor", name: "Reclaimer", blurb: "Moss-green robes, bare steel plate and lime optics.", price: 400 },
  { id: "skin_hektor_stealth", type: "skin", champion: "hektor", name: "Stealth Unit", blurb: "Matte black all over, with magenta optics.", price: 400 },
  { id: "side_hektor_shields", type: "side", champion: "hektor", name: "Hex Shields", blurb: "Three hologram panels that circle him.", price: 500 },
  { id: "skin_searra_frost", type: "skin", champion: "searra", name: "Rimewyrm", blurb: "Ice-blue scales, silver trim and a cold blue flame.", price: 400 },
  { id: "skin_searra_jade", type: "skin", champion: "searra", name: "Jade Empress", blurb: "Jade scales, deep emerald hair, ivory horns and a green flame.", price: 400 },
  { id: "skin_searra_obsidian", type: "skin", champion: "searra", name: "Obsidian Queen", blurb: "Black glass scales, gold bones and horns, and magma in the seams.", price: 400 },
  { id: "skin_searra_void", type: "skin", champion: "searra", name: "Voidflame", blurb: "Amethyst wings, midnight scales and a violet fire that burns pink.", price: 400 },
  { id: "head_searra_crown", type: "head", champion: "searra", name: "Molten Crown", blurb: "A gold crown between her horns, its points still burning.", price: 250 },
  { id: "head_searra_toque", type: "head", champion: "searra", name: "Hearthkeeper's Toque", blurb: "A tall chef's hat. Everything is served well done.", price: 250 },
  { id: "back_searra_hoard", type: "back", champion: "searra", name: "Hoard Pack", blurb: "An open chest of coins, gems and one very nice sword, carried where everyone can see it.", price: 300 },
  { id: "side_searra_egg", type: "side", champion: "searra", name: "Hoard Egg", blurb: "A dragon egg in a floating nest, with someone peeking out.", price: 400 },
  { id: "skin_searra_geode", type: "skin", champion: "searra", kit: true, fx: "sparkles", name: "Geode Wyrm", blurb: "Plain grey rock until she cracked. Now it is crystal all the way through.", price: 700 },
  { id: "s1_skin_brakka", type: "skin", champion: "brakka", name: "Forgelord", blurb: "Black iron plate with white-hot edges. He hammered it himself.", fx: "embers", season: 1, src: "premium", rarity: "epic", cost: 800 },
  { id: "s1_skin_lyra", type: "skin", champion: "lyra", name: "Cinder Sage", blurb: "Soot-dark robes, hair like a banked fire and a star straight from the furnace.", fx: "embers", season: 1, src: "shop", rarity: "epic", cost: 800 },
  { id: "s1_skin_pebble", type: "skin", champion: "pebble", name: "Crucible Heart", blurb: "Cast iron all through, with a cap of molten gold.", fx: "embers", season: 1, src: "premium", rarity: "epic", cost: 800 },
  { id: "s1_skin_wren", type: "skin", champion: "wren", name: "Ashen Fletcher", blurb: "A cloak of grey ash, coal-red hair and a bow like a hot wire.", fx: "embers", season: 1, src: "shop", rarity: "epic", cost: 800 },
  { id: "s1_skin_kesh", type: "skin", champion: "kesh", name: "Slagblade", blurb: "A scorched cloak and blades still glowing from the quench.", fx: "embers", season: 1, src: "premium", rarity: "epic", cost: 800 },
  { id: "s1_skin_varro", type: "skin", champion: "varro", name: "Tempered Duelist", blurb: "A coat of dark leather and iron, and a blade tempered straw-gold.", fx: "embers", season: 1, src: "shop", rarity: "epic", cost: 800 },
  { id: "s1_skin_fizzwick", type: "skin", champion: "fizzwick", name: "Furnace Tinker", blurb: "A soot-black coat, a beard like live coals and a bomb that is already lit.", fx: "embers", season: 1, src: "free", rarity: "epic", cost: 800 },
  { id: "s1_tint_brakka_brass", type: "skin", champion: "brakka", recolor: true, name: "Soot and Brass", blurb: "Sooty hide, brass plate and a copper shield.", season: 1, src: "premium", rarity: "common", cost: 400 },
  { id: "s1_tint_lyra_coalfire", type: "skin", champion: "lyra", recolor: true, name: "Coalfire", blurb: "Charcoal robes, a red hat and copper hair.", season: 1, src: "premium", rarity: "common", cost: 400 },
  { id: "s1_tint_pebble_pigiron", type: "skin", champion: "pebble", recolor: true, name: "Pig Iron", blurb: "Rust-brown stone under a cap of verdigris.", season: 1, src: "premium", rarity: "common", cost: 400 },
  { id: "s1_tint_wren_kiln", type: "skin", champion: "wren", recolor: true, name: "Kiln Red", blurb: "A brick-red cloak, black hair and a brass feather.", season: 1, src: "premium", rarity: "common", cost: 400 },
  { id: "s1_tint_kesh_bluing", type: "skin", champion: "kesh", recolor: true, name: "Blued Steel", blurb: "A gunmetal cloak, a steel-blue veil and orange blades.", season: 1, src: "premium", rarity: "common", cost: 400 },
  { id: "s1_tint_hektor_smelter", type: "skin", champion: "hektor", recolor: true, name: "Smelter", blurb: "Rust-orange robes, black iron plate and yellow optics.", season: 1, src: "premium", rarity: "common", cost: 400 },
  { id: "s1_tint_fizzwick_copper", type: "skin", champion: "fizzwick", recolor: true, name: "Copper Kettle", blurb: "A copper coat, a teal cap and a grey beard.", season: 1, src: "free", rarity: "common", cost: 400 },
  { id: "s1_tint_varro_charcoal", type: "skin", champion: "varro", recolor: true, name: "Charcoal Burner", blurb: "A charcoal coat, ember-orange hair and a red sash.", season: 1, src: "free", rarity: "common", cost: 400 },
  { id: "s1_tint_hektor_rivet", type: "skin", champion: "hektor", recolor: true, name: "Hot Rivet", blurb: "Slate robes, copper plate and red-hot optics.", season: 1, src: "free", rarity: "common", cost: 400 },
  { id: "s1_tint_brakka_quenched", type: "skin", champion: "brakka", recolor: true, name: "Quenched", blurb: "Teal hide and dark blued plate, fresh from the trough.", season: 1, src: "free", rarity: "common", cost: 400 },
  { id: "s1_tint_lyra_brasswork", type: "skin", champion: "lyra", recolor: true, name: "Brasswork", blurb: "Brown robes, a brass-yellow hat and cream hair.", season: 1, src: "drop", rarity: "common", cost: 400 },
  { id: "s1_tint_pebble_clinker", type: "skin", champion: "pebble", recolor: true, name: "Clinker", blurb: "Pale ash-grey stone under a cap of red coals.", season: 1, src: "drop", rarity: "common", cost: 400 },
  { id: "s1_tint_wren_tin", type: "skin", champion: "wren", recolor: true, name: "Tinsmith", blurb: "A pewter cloak, white hair and a blue feather.", season: 1, src: "drop", rarity: "common", cost: 400 },
  { id: "s1_tint_kesh_hearth", type: "skin", champion: "kesh", recolor: true, name: "Hearthglow", blurb: "A warm brown cloak, an orange veil and golden blades.", season: 1, src: "drop", rarity: "common", cost: 400 },
  { id: "s1_tint_fizzwick_soot", type: "skin", champion: "fizzwick", recolor: true, name: "Sootcoat", blurb: "A coat black with soot, a grey beard and a red cap.", season: 1, src: "drop", rarity: "common", cost: 400 },
  { id: "s1_tint_varro_bellows", type: "skin", champion: "varro", recolor: true, name: "Bellows Blue", blurb: "A slate-blue coat, cream hair and a copper sash.", season: 1, src: "drop", rarity: "common", cost: 400 },
  { id: "s1_tint_hektor_annealed", type: "skin", champion: "hektor", recolor: true, name: "Annealed", blurb: "Violet-blue robes with rainbow-tempered plate.", season: 1, src: "drop", rarity: "common", cost: 400 },
  { id: "s1_head_brakka_visor", type: "head", champion: "brakka", name: "Smith's Visor", blurb: "An iron forge mask with one glowing slit.", season: 1, src: "premium", rarity: "uncommon", cost: 250 },
  { id: "s1_head_lyra_candles", type: "head", champion: "lyra", name: "Candle Crown", blurb: "Five lit candles round the brim of her hat.", season: 1, src: "premium", rarity: "uncommon", cost: 250 },
  { id: "s1_side_lyra_sprite", type: "side", champion: "lyra", name: "Ember Sprite", blurb: "A small living flame that bobs at her shoulder.", season: 1, src: "premium", rarity: "rare", cost: 400 },
  { id: "s1_head_pebble_chimney", type: "head", champion: "pebble", name: "Chimney Pot", blurb: "A little brick chimney with a glowing top.", season: 1, src: "premium", rarity: "uncommon", cost: 250 },
  { id: "s1_back_wren_quiver", type: "back", champion: "wren", name: "Ember Quiver", blurb: "An iron quiver of arrows with red-hot heads.", season: 1, src: "premium", rarity: "uncommon", cost: 300 },
  { id: "s1_head_kesh_mask", type: "head", champion: "kesh", name: "Smelter's Mask", blurb: "An iron half-mask with a row of glowing vents.", season: 1, src: "premium", rarity: "uncommon", cost: 250 },
  { id: "s1_back_fizzwick_furnace", type: "back", champion: "fizzwick", name: "Pocket Furnace", blurb: "A small furnace on his back, door open and roaring.", season: 1, src: "premium", rarity: "uncommon", cost: 300 },
  { id: "s1_side_varro_lantern", type: "side", champion: "varro", name: "Forge Lantern", blurb: "An iron lantern that sways beside her.", season: 1, src: "premium", rarity: "rare", cost: 400 },
  { id: "s1_head_wren_goggles", type: "head", champion: "wren", name: "Soot Goggles", blurb: "Brass goggles pushed up on her hood.", season: 1, src: "free", rarity: "uncommon", cost: 250 },
  { id: "s1_back_hektor_stacks", type: "back", champion: "hektor", name: "Exhaust Stacks", blurb: "Two iron exhaust pipes, glowing at the tips.", season: 1, src: "free", rarity: "uncommon", cost: 300 },
  { id: "s1_back_brakka_hammers", type: "back", champion: "brakka", name: "Crossed Hammers", blurb: "Two smith's hammers slung across his back.", season: 1, src: "drop", rarity: "uncommon", cost: 300 },
  { id: "s1_back_pebble_ingots", type: "back", champion: "pebble", name: "Cooling Ingots", blurb: "A stack of ingots on its back, the top one still hot.", season: 1, src: "drop", rarity: "uncommon", cost: 300 },
  { id: "s1_back_kesh_tongs", type: "back", champion: "kesh", name: "Smith's Tongs", blurb: "Long iron tongs on her back, gripping a hot blade.", season: 1, src: "drop", rarity: "uncommon", cost: 300 },
  { id: "s1_head_fizzwick_goggles", type: "head", champion: "fizzwick", name: "Welder's Goggles", blurb: "Round brass goggles with dark green glass.", season: 1, src: "drop", rarity: "uncommon", cost: 250 },
  { id: "s1_head_varro_bandana", type: "head", champion: "varro", name: "Smith's Bandana", blurb: "A red bandana knotted at the back, tails flying.", season: 1, src: "drop", rarity: "uncommon", cost: 250 },
  { id: "s1_head_hektor_heatsink", type: "head", champion: "hektor", name: "Heat Sink", blurb: "A crest of iron cooling fins, glowing at the roots.", season: 1, src: "drop", rarity: "uncommon", cost: 250 },
  { id: "s1_trail_cinders", type: "trail", name: "Cinder Wake", blurb: "Glowing cinders rise behind you and burn out as smoke.", style: "cinders", color: 16757575, color2: 3813942, season: 1, src: "premium", rarity: "rare", cost: 500 },
  { id: "s1_floor_foundry", type: "floor", name: "Quenchfire Foundry", blurb: "The forge on the night shift, burning blue-white.", arena: "foundry", season: 1, src: "premium", rarity: "epic", cost: 600 },
  { id: "s1_frame_forgemaster", type: "frame", name: "Forgemaster's Seal", blurb: "An iron ring with rivets, wrapped in licking flames.", style: "forge", color: 16742938, color2: 16765802, season: 1, src: "premium", rarity: "rare", cost: 500 },
  { id: "s1_frame_apprentice", type: "frame", name: "Apprentice's Band", blurb: "A plain band of hot iron, cooling from orange to black.", style: "ring", color: 16747050, color2: 3813942, season: 1, src: "free", rarity: "uncommon", cost: 300 },
  { id: "s1_frame_veteran", type: "frame", name: "Emberforged Veteran", blurb: "For those who played Season 1.", style: "scales", color: 4867664, color2: 16742938, season: 1, src: "end", rarity: "uncommon", cost: 300 },
  { id: "side_brakka_goblin", type: "side", champion: "brakka", name: "Hype Goblin", blurb: "A tiny goblin with a war drum. He floats at Brakka's shoulder and never stops.", price: 400, set: "dreams" },
  { id: "weapon_brakka_tuna", type: "weapon", champion: "brakka", name: "Big Tuna", blurb: "A whole frozen tuna, swung by the tail. Still fresh.", price: 350, replace: "Sword", set: "dreams" },
  { id: "skin_brakka_reef", type: "skin", champion: "brakka", kit: true, fx: "bubbles", name: "Reef Warlord", blurb: "Coral plate, a starfish on his shield and seaweed down his back.", price: 700, set: "dreams" },
  { id: "skin_brakka_gingerbread", type: "skin", champion: "brakka", kit: true, name: "Gingerbread Brute", blurb: "Baked hard, iced all over, with candy-cane horns and a peppermint shield.", price: 700, set: "dreams" },
  { id: "back_lyra_galaxy", type: "back", champion: "lyra", name: "Pocket Galaxy", blurb: "A small spiral galaxy that turns behind her back.", price: 400, set: "dreams" },
  { id: "side_lyra_broom", type: "side", champion: "lyra", name: "Enchanted Broom", blurb: "It sweeps round and round her all by itself.", price: 500, set: "dreams" },
  { id: "skin_lyra_toadstool", type: "skin", champion: "lyra", kit: true, fx: "spores", name: "Toadstool Witch", blurb: "A red spotted cap for a hat, and mushrooms growing at her hem.", price: 700, set: "dreams" },
  { id: "skin_lyra_synthwave", type: "skin", champion: "lyra", kit: true, fx: "sparkles", name: "Synthwave Sorceress", blurb: "Neon grid robes, pink hair, dark shades and a setting sun on her back.", price: 700, set: "dreams" },
  { id: "back_pebble_village", type: "back", champion: "pebble", name: "Hillside Hamlet", blurb: "Two tiny houses, a tree and a windmill. Somebody lives on its back.", price: 400, set: "dreams" },
  { id: "side_pebble_raincloud", type: "side", champion: "pebble", name: "Personal Raincloud", blurb: "A small cloud that follows it about and waters its sprout.", price: 300, set: "dreams" },
  { id: "skin_pebble_sundae", type: "skin", champion: "pebble", kit: true, name: "Double Scoop", blurb: "Vanilla and strawberry under whipped cream, sprinkles, sauce and a cherry.", price: 700, set: "dreams" },
  { id: "skin_pebble_planet", type: "skin", champion: "pebble", kit: true, fx: "sparkles", name: "Small World", blurb: "A little blue planet with continents, clouds, a moon and one brave rocket.", price: 700, set: "dreams" },
  { id: "side_wren_target", type: "side", champion: "wren", name: "Lucky Target", blurb: "A practice target that floats beside her on two balloons.", price: 300, set: "dreams" },
  { id: "head_wren_flowercrown", type: "head", champion: "wren", name: "Bee-loved Crown", blurb: "A ring of daisies on her hood, and two bees that cannot leave it alone.", price: 500, set: "dreams" },
  { id: "skin_wren_strawberry", type: "skin", champion: "wren", kit: true, name: "Strawberry Scout", blurb: "A ripe red hood with seeds, a leafy cap and cream-blonde hair.", price: 700, set: "dreams" },
  { id: "skin_wren_peacock", type: "skin", champion: "wren", kit: true, name: "Peacock Huntress", blurb: "Teal and gold, with a great fan of eyed tail feathers.", season: 1, src: "premium", rarity: "epic", cost: 700, set: "dreams" },
  { id: "back_kesh_spider", type: "back", champion: "kesh", name: "Widow's Legs", blurb: "Four jointed spider legs arch out of her back, flexing.", price: 400, set: "dreams" },
  { id: "side_kesh_cranes", type: "side", champion: "kesh", name: "Thousand Cranes", blurb: "Three folded paper cranes that fly round her.", price: 500, set: "dreams" },
  { id: "skin_kesh_koi", type: "skin", champion: "kesh", kit: true, fx: "bubbles", name: "Koi Spirit", blurb: "White, orange and ink-black, with fins, barbels and a long sweeping tail.", price: 700, set: "dreams" },
  { id: "skin_kesh_rosewindow", type: "skin", champion: "kesh", kit: true, name: "Rose Window", blurb: "A cloak of glowing stained glass, and a rose window turning behind her head.", price: 700, set: "dreams" },
  { id: "head_fizzwick_idea", type: "head", champion: "fizzwick", name: "Bright Idea", blurb: "A lightbulb over his head, with two little gears that never stop turning.", price: 500, set: "dreams" },
  { id: "back_fizzwick_cuckoo", type: "back", champion: "fizzwick", name: "Cuckoo Clock", blurb: "A clock on his back. The pendulum swings and the cuckoo keeps looking out.", price: 400, set: "dreams" },
  { id: "skin_fizzwick_diver", type: "skin", champion: "fizzwick", kit: true, fx: "bubbles", name: "Deep Sea Diver", blurb: "A brass diving helmet, a canvas suit and a sea mine instead of his bomb.", price: 700, set: "dreams" },
  { id: "skin_fizzwick_tintoy", type: "skin", champion: "fizzwick", kit: true, name: "Tin Soldier", blurb: "A painted tin toy: red coat, rosy cheeks, brass buttons and a plume.", price: 700, set: "dreams" },
  { id: "side_varro_blades", type: "side", champion: "varro", name: "Dancing Blades", blurb: "Two ghostly swords that circle her, points down.", price: 500, set: "dreams" },
  { id: "head_varro_masque", type: "head", champion: "varro", name: "Midnight Masque", blurb: "A ball mask trimmed in gold, with three long plumes.", price: 250, set: "dreams" },
  { id: "skin_varro_flamenco", type: "skin", champion: "varro", kit: true, fx: "petals", name: "Flamenco Blade", blurb: "Red and black ruffles, a rose in her hair and a fan in her free hand.", price: 700, set: "dreams" },
  { id: "skin_varro_thunderhead", type: "skin", champion: "varro", kit: true, fx: "sparks", name: "Thunderhead", blurb: "Storm clouds at her collar, lightning for hair and three bolts that circle her.", price: 700, set: "dreams" },
  { id: "pet_hektor_orrery", type: "pet", champion: "hektor", name: "Pocket Orrery", blurb: "A small sun with two planets going round it, instead of his satellite.", price: 400, replace: "Drone", set: "dreams" },
  { id: "back_hektor_sails", type: "back", champion: "hektor", name: "Solar Sails", blurb: "Two wings of solar panels that tilt to catch the light.", price: 400, set: "dreams" },
  { id: "skin_hektor_pharaoh", type: "skin", champion: "hektor", kit: true, fx: "sparkles", name: "Star Pharaoh", blurb: "Lapis and gold, a cobra on his brow and a golden mask.", price: 700, set: "dreams" },
  { id: "skin_hektor_hologram", type: "skin", champion: "hektor", kit: true, fx: "static", name: "Projection Error", blurb: "He is not really here. Scan lines sweep him and bits of him glitch.", season: 1, src: "premium", rarity: "epic", cost: 700, set: "dreams" },
  { id: "head_sage_plumes", type: "head", champion: "sage", name: "Marshal's Plumes", blurb: "Two pheasant feathers, each longer than he is tall. Doorways are a negotiation.", price: 250 },
  { id: "head_sage_stablehat", type: "head", champion: "sage", name: "Stable Master's Hat", blurb: "His first job in Heaven came with a hat. Then he asked what the rank was.", price: 250 },
  { id: "head_sage_peach", type: "head", champion: "sage", name: "Banquet Peach", blurb: "Ripens once every nine thousand years. He was not invited, so he took one bite.", price: 250 },
  { id: "back_sage_flags", type: "back", champion: "sage", name: "General's Flags", blurb: "Two flags for a general of the opera stage. The other two are waiting on his next promotion.", price: 300 },
  { id: "back_sage_fan", type: "back", champion: "sage", name: "Borrowed Fan", blurb: "One wave puts out a mountain of fire. Princess Iron Fan would like it back.", price: 300 },
  { id: "side_sage_clone", type: "side", champion: "sage", name: "Spare Hair", blurb: "One plucked hair that never changed back. It has its own cloud and its own opinions.", price: 400 },
  { id: "weapon_sage_brush", type: "weapon", champion: "sage", name: "Was Here Brush", blurb: "He signed a pillar at the edge of the sky with it. The pillar was a finger.", price: 350, replace: "Staff" },
  { id: "skin_sage_lionnight", type: "skin", champion: "sage", name: "Lantern Night Lion", blurb: "A festival lion takes two dancers. He plucked a hair and hired the back half.", price: 700, kit: true, fx: "sparkles" },
  { id: "skin_sage_hotspring", type: "skin", champion: "sage", name: "Hot Spring Macaque", blurb: "Five hundred years under a mountain earns a long soak. He brought the tub along.", price: 700, kit: true, fx: "bubbles" },
  { id: "skin_sage_sixeared", type: "skin", champion: "sage", recolor: true, name: "Six-Eared Rival", blurb: "Same face, same staff, same boasts. Even the Buddha had to look twice.", price: 400 },
  { id: "skin_sage_peachthief", type: "skin", champion: "sage", recolor: true, name: "Peach Thief", blurb: "Hired to guard the orchard of immortality. The peaches never stood a chance.", price: 400, fx: "petals" },
  { id: "skin_sage_stoneegg", type: "skin", champion: "sage", recolor: true, name: "Stone Egg", blurb: "Hatched from a mountain-top boulder. The moss came with him.", price: 400 },
  { id: "skin_sage_operastage", type: "skin", champion: "sage", recolor: true, name: "Opera Stage", blurb: "Yellow silk, a white face and a red heart on it. Mind the somersaults.", price: 400 },
  { id: "skin_sage_seapalace", type: "skin", champion: "sage", recolor: true, name: "Sea Palace", blurb: "He went down to borrow a staff. He came back up with the wardrobe.", price: 400 },
  { id: "head_tilly_blueprint", type: "head", champion: "tilly", hide: ["e0763b", "b94d1d"], name: "Blueprint Hat", blurb: "A paper hat folded from her best plan. She remembers most of it.", price: 250 },
  { id: "head_tilly_weathercock", type: "head", champion: "tilly", name: "Weathercock", blurb: "A weather vane on her bun. It points wherever she is not going.", price: 250 },
  { id: "head_tilly_handybun", type: "head", champion: "tilly", name: "Handy Bun", blurb: "Pencil, screwdriver, paintbrush. The bun holds more than the toolbox.", price: 250 },
  { id: "back_tilly_geartrain", type: "back", champion: "tilly", name: "Gear Train", blurb: "Three cogs that turn each other all day. What they drive is a secret, even to her.", price: 300 },
  { id: "back_tilly_helpinghand", type: "back", champion: "tilly", name: "Helping Hand", blurb: "A third arm on a spring. So far all it has learned is waving.", price: 300 },
  { id: "side_tilly_tintot", type: "side", champion: "tilly", name: "Tin Tot", blurb: "A toy robot she built at six. It still marches beside her and still cannot turn left.", price: 400 },
  { id: "pet_tilly_quackwork", type: "pet", champion: "tilly", name: "Quackwork", blurb: "A tin duck on wheels instead of Bolt. Wind it up and it bites just as hard.", price: 400 },
  { id: "skin_tilly_moonshot", type: "skin", champion: "tilly", kit: true, fx: "sparkles", name: "Moonshot", blurb: "She went up to tighten one bolt on the moon. Bolt went up to chase it.", price: 700 },
  { id: "skin_tilly_greenthumb", type: "skin", champion: "tilly", kit: true, fx: "petals", name: "Green Thumb", blurb: "Everything she plants comes up with teeth. Bolt now runs on sunlight.", price: 700 },
  { id: "skin_tilly_nightwatch", type: "skin", champion: "tilly", recolor: true, name: "Night Watchmaker", blurb: "Navy serge and silver tools. Bolt got polished until the moon could check its hair in him.", price: 400 },
  { id: "skin_tilly_gumball", type: "skin", champion: "tilly", recolor: true, name: "Penny Gumball", blurb: "Pink hair, mint stripes, and a cherry-red dog that rattles when he runs.", price: 400 },
  { id: "skin_tilly_atticfind", type: "skin", champion: "tilly", recolor: true, name: "Attic Find", blurb: "Forty years under a dust sheet. The green is not paint, and Bolt would rather not discuss it.", price: 400 },
  { id: "skin_tilly_blacklight", type: "skin", champion: "tilly", recolor: true, name: "Blacklight Shift", blurb: "The workshop after closing time. Everything that glows was supposed to.", price: 400 },
  { id: "skin_tilly_roadworks", type: "skin", champion: "tilly", recolor: true, name: "Roadworks", blurb: "Hi-vis apron, digger-yellow dog. Expect delays, mostly for the other team.", price: 400 }
];

// src/data/gear.ts
var ALL = gearList_default;
var GEAR = ALL.filter((d) => "champion" in d);
var SEASON_COSMETICS = ALL.filter((d) => !("champion" in d));
var BY_ID = new Map(GEAR.map((g) => [g.id, g]));
var gearById = (id) => id ? BY_ID.get(id) : void 0;
var gearSlotKey = (d) => `${d.type}:${d.champion}`;

// src/data/champions.ts
var BRAKKA = {
  id: "brakka",
  name: "Brakka",
  title: "the Ironhide",
  role: "Fighter",
  damage: "physical",
  baseHp: 105,
  hpPerRound: 10,
  baseAd: 5,
  attackSpeed: 0.9,
  body: { radius: 40, speed: 260, attackRange: 130, chase: 0 },
  icon: "\u{1F6E1}\uFE0F",
  passive: "Armor items give 20% more armor and magic resist. Basic attack: a long sword spins around Brakka and hits the enemy each time it sweeps over them. Attack speed makes it spin faster.",
  ultimate: "Ironclad Challenge: charges as you spend mana on skills and land basic attacks (not while active). Each time it fills with the enemy within 220, taunt it for 1.5s (basic attacks only), gain a 4% max HP shield and Thorns 3 + 3% armor for 4s. Stuns wait until the taunt ends.",
  armorMult: 1.2,
  baseArmor: 10,
  baseMr: 10,
  mana: { start: 20, regen: 8, max: 100 },
  skills: [
    {
      name: "Shield Bash",
      desc: "Shield Bash (30 mana, 5s cooldown): deal 6 + 60% AD + 15% armor physical damage and stun for 0.5s.",
      cost: 30,
      cooldown: 5,
      range: 140,
      fx: "bash",
      damage: { base: 6, ad: 0.6, armor: 0.15 },
      stun: 0.5
    },
    {
      name: "Seismic Slam",
      desc: "Seismic Slam (40 mana, 7s cooldown): deal 8 + 100% AP + 15% magic resist magic damage. Enemy attacks 25% slower for 3s.",
      cost: 40,
      cooldown: 7,
      range: 220,
      fx: "ring",
      damage: { base: 8, ap: 1, mr: 0.15, magic: true },
      slow: { pct: 0.25, duration: 3 }
    }
  ],
  ult: {
    kind: "taunt",
    name: "Ironclad Challenge",
    icon: "\u26D3\uFE0F",
    charge: 75,
    chargePerAuto: 8,
    range: 220,
    taunt: 1.5,
    shieldMaxHp: 0.04,
    thorns: { base: 3, armor: 0.03, duration: 4 }
  },
  starter: ["iron_plate", "wooden_sword"],
  auto: { orbit: { length: 130 } }
};
var LYRA = {
  id: "lyra",
  name: "Lyra Vex",
  title: "the Starcaller",
  role: "Mage",
  damage: "magic",
  baseHp: 92,
  hpPerRound: 10,
  baseAd: 4,
  attackSpeed: 0.5,
  body: { radius: 30, speed: 240, attackRange: 240, chase: 0 },
  icon: "\u{1F52E}",
  passive: "Ability power from items is 10% higher. Basic attacks are star bolts that deal magic damage (AD + 5% AP).",
  ultimate: "Starfall: charges as you spend mana on skills and land basic attacks. Each time it fills, call down 5 homing stars over 2 seconds. Each deals 3 + 8% AP magic damage.",
  armorMult: 1,
  apMult: 1.1,
  baseArmor: 16,
  baseMr: 20,
  mana: { start: 30, regen: 5, max: 100 },
  auto: { projectile: { speed: 650 }, apRatio: 0.05, magic: true },
  skills: [
    {
      name: "Arcane Lance",
      desc: "Arcane Lance (25 mana, 8s cooldown): fire a fast bolt that deals 20 + 30% AP magic damage.",
      cost: 25,
      cooldown: 8,
      range: 380,
      fx: "bolt",
      projectile: { speed: 900 },
      damage: { base: 20, ap: 0.3, magic: true }
    },
    {
      name: "Repulse",
      desc: "Repulse (20 mana, 9s cooldown): a blast that deals 6 + 12% AP magic damage, stuns for 0.25s and shoves the enemy away.",
      cost: 20,
      cooldown: 9,
      range: 200,
      fx: "push",
      damage: { base: 6, ap: 0.12, magic: true },
      stun: 0.25,
      knockback: { speed: 450, duration: 0.8 }
    }
  ],
  ult: { kind: "barrage", name: "Starfall", icon: "\u{1F320}", charge: 90, chargePerAuto: 8, bolts: 5, interval: 0.5, speed: 700, damage: { base: 3, ap: 0.08 } },
  starter: ["primer_tome", "garnet_shard"]
};
var PEBBLE = {
  id: "pebble",
  name: "Pebble",
  title: "the Rising Mountain",
  role: "Juggernaut",
  baseHp: 82,
  hpPerRound: 6,
  baseAd: 5,
  attackSpeed: 1.1,
  body: { radius: 22, speed: 290, attackRange: 120, chase: 0 },
  icon: "\u{1FAA8}",
  passive: "Growth: each skill adds 1 stack and each ultimate 5 (cap 5 in round 1, rising to 15). Per stack: 7% bigger, +1% max HP, +2.5% AD, 1.5% slower. Basic attack: a chained boulder swings around Pebble for AD magic damage.",
  ultimate: "Landslide: charges as you spend mana on skills and land basic attacks. Each time it fills, gain 5 Growth stacks and 20% extra size (max +80%), heal 10% max HP and slam nearby enemies for 4 + 5% max HP physical damage.",
  armorMult: 1,
  baseArmor: 10,
  baseMr: 8,
  mana: { start: 25, regen: 8, max: 100 },
  growth: { maxStacks: 15, maxUltSize: 0.8, capStart: 5, capPerRound: 1, perSkill: 1, size: 0.07, hp: 0.01, ad: 0.025, speed: 0.015 },
  skills: [
    {
      name: "Rockfist",
      desc: "Rockfist (25 mana, 4s cooldown): punch for 4 + 60% AD + 3% max HP physical damage.",
      cost: 25,
      cooldown: 4,
      range: 140,
      fx: "fist",
      damage: { base: 4, ad: 0.6, maxHp: 0.03 }
    },
    {
      name: "Stonewall",
      desc: "Stonewall (35 mana, 6s cooldown): slam for 3 + 50% AD + 3% max HP magic damage (enemy attacks 20% slower for 2s) and drop a boulder toward the enemy. It blocks one enemy projectile, or deals 1 + 3% max HP + 15% AP magic damage when the enemy bounces off it. Max 2.",
      cost: 35,
      cooldown: 6,
      range: 240,
      fx: "rock",
      damage: { base: 3, ad: 0.5, maxHp: 0.03, magic: true },
      slow: { pct: 0.2, duration: 2 },
      rock: { radius: 30, duration: Infinity, hits: 1, impact: Infinity, growthSize: 0.05, max: 2, bounceDamage: { base: 1, maxHp: 0.03, ap: 0.15 } }
    }
  ],
  ult: { kind: "grow", name: "Landslide", icon: "\u26F0\uFE0F", charge: 70, chargePerAuto: 6, stacks: 5, extraSize: 0.2, healPct: 0.1, range: 160, damage: { base: 4, maxHp: 0.05 } },
  starter: ["garnet_shard", "glimmer_mote"],
  auto: { orbit: { length: 120, look: "boulder" }, magic: true }
};
var WREN = {
  id: "wren",
  name: "Wren Woodcrest",
  title: "the Far-Sight",
  role: "Marksman",
  damage: "physical",
  baseHp: 70,
  hpPerRound: 10,
  baseAd: 18,
  attackSpeed: 0.6,
  body: { radius: 28, speed: 250, attackRange: 340, chase: 0 },
  icon: "\u{1F3F9}",
  passive: "Bullseye: every 4th basic attack is a guaranteed crit. Basic attacks are long-range arrows that deal 40% AD physical damage and can crit.",
  ultimate: "Volley: charges as you spend mana on skills and land basic attacks. Each time it fills, loose 6 rapid arrows. Each deals 2 + 20% AD physical damage. Volley arrows are skill hits: no on-hit effects or lifesteal.",
  armorMult: 1,
  baseArmor: 35,
  baseMr: 25,
  mana: { start: 10, regen: 6, max: 100 },
  auto: { projectile: { speed: 800 }, adRatio: 0.4 },
  critEvery: 4,
  autoBuild: true,
  skills: [
    {
      name: "Piercing Arrow",
      desc: "Piercing Arrow (30 mana, 4s cooldown): a fast long-range arrow that deals 10 + 70% AD physical damage and knocks the enemy back.",
      cost: 30,
      cooldown: 4,
      range: 400,
      fx: "arrow",
      projectile: { speed: 1e3 },
      damage: { base: 10, ad: 0.7 },
      knockback: { speed: 400, duration: 0.7 }
    },
    {
      name: "Quickdraw",
      desc: "Quickdraw (35 mana, 8s cooldown): tumble away from the enemy. Your next basic attack is ready at once, and you attack 60% faster for 3s.",
      cost: 35,
      cooldown: 8,
      range: 400,
      fx: "buff",
      selfHaste: { as: 0.6, duration: 3 },
      dash: { speed: 600, duration: 0.6 }
    }
  ],
  ult: { kind: "volley", name: "Volley", icon: "\u{1F3AF}", charge: 90, chargePerAuto: 5, arrows: 6, interval: 0.15, speed: 950, damage: { base: 2, ad: 0.2 } },
  starter: ["quill_dagger", "warded_bracer"]
};
var KESH = {
  id: "kesh",
  name: "Kesh",
  title: "the Veilblade",
  role: "Assassin",
  damage: "magic",
  baseHp: 90,
  hpPerRound: 10,
  baseAd: 7,
  attackSpeed: 0.7,
  body: { radius: 26, speed: 300, attackRange: 120, chase: 0 },
  icon: "\u{1F5E1}\uFE0F",
  passive: "Veilblade: basic attacks deal 60% AD + 10% AP magic damage. All damage is 25% higher against ranged champions. Untargetable for 1s after each blink. Each attack or skill crit adds 10 ultimate charge.",
  ultimate: "Veil Flurry: charges as you spend mana on skills and land basic attacks. Each time it fills, blink past the enemy and strike 4 times in 0.6s. Each strike deals 3 + 6% AP magic damage.",
  armorMult: 1,
  apMult: 1,
  baseArmor: 10,
  baseMr: 10,
  mana: { start: 20, regen: 6, max: 100 },
  auto: { adRatio: 0.6, apRatio: 0.1, magic: true, look: "dagger" },
  critCharge: 10,
  bonusVsRanged: 0.25,
  blinkVeil: 1,
  skills: [
    {
      name: "Shadowstep",
      desc: "Shadowstep (25 mana, 5s cooldown): blink past the enemy and slash for 12 + 12% AP magic damage. Kesh is untargetable for 1s after the blink.",
      cost: 25,
      cooldown: 5,
      range: 170,
      fx: "blink",
      blink: true,
      damage: { base: 12, ap: 0.12, magic: true }
    },
    {
      name: "Twin Fangs",
      desc: "Twin Fangs (30 mana, 10s cooldown): throw a pair of daggers that deal 12 + 15% AP magic damage. Enemy attacks 25% slower for 2s.",
      cost: 30,
      cooldown: 10,
      range: 260,
      fx: "bolt",
      projectile: { speed: 950 },
      damage: { base: 12, ap: 0.15, magic: true },
      slow: { pct: 0.25, duration: 2 }
    }
  ],
  ult: { kind: "flurry", name: "Veil Flurry", icon: "\u{1F312}", charge: 80, chargePerAuto: 8, strikes: 4, interval: 0.15, damage: { base: 3, ap: 0.06 } },
  starter: ["sparkcaster_wand", "agility_cloak"]
};
var FIZZWICK = {
  id: "fizzwick",
  name: "Fizzwick",
  title: "the Sapper Gnome",
  role: "Trapper",
  damage: "magic",
  baseHp: 110,
  hpPerRound: 10,
  baseAd: 9,
  attackSpeed: 0.7,
  body: { radius: 24, speed: 270, attackRange: 230, chase: 0 },
  icon: "\u{1F4A3}",
  passive: "Volatile: skills drop hidden traps at his feet. They arm after 0.5s and last all fight, up to 6 mines and 2 tar pots. Blowdarts deal 60% AD + 10% AP magic damage.",
  ultimate: "Big Boom: every mine goes off at once with a huge blast for its 8 + 15% AP magic damage, stunning for 1.5s. Then 3 armed mines land around the enemy.",
  armorMult: 1,
  apMult: 1,
  baseArmor: 14,
  baseMr: 18,
  mana: { start: 30, regen: 7, max: 100 },
  auto: { projectile: { speed: 700 }, adRatio: 0.6, apRatio: 0.1, magic: true },
  skills: [
    {
      name: "Blast Mine",
      desc: "Blast Mine (20 mana, 3s cooldown): drop a mine that blows up when the enemy touches it, for 8 + 15% AP magic damage.",
      cost: 20,
      cooldown: 3,
      range: 9999,
      fx: "mine",
      damage: { base: 8, ap: 0.15, magic: true },
      trap: { radius: 55, arm: 0.5, max: 6, look: "mine" }
    },
    {
      name: "Tar Pot",
      desc: "Tar Pot (15 mana, 3s cooldown): drop hidden tar that slows the enemy for 2.5s. Its next mine hit deals 25% more and lights the tar, burning 2% max HP per second for 3s. Stacks per puddle.",
      cost: 15,
      cooldown: 3,
      range: 9999,
      fx: "tar",
      trap: { radius: 50, arm: 0.5, max: 2, look: "tar" },
      slow: { pct: 0.2, duration: 2.5 },
      moveSlow: { pct: 0.4, duration: 2.5 },
      mineAmp: 0.25,
      tarBurn: { pctMaxHp: 0.02, duration: 3 }
    }
  ],
  skillGap: 1,
  ult: { kind: "boom", name: "Big Boom", icon: "\u{1F4A5}", charge: 120, chargePerAuto: 6, blast: 250, mult: 1, reseed: 3, ring: 90, stun: 1.5 },
  starter: ["sparkcaster_wand", "glimmer_mote"]
};
var VARRO = {
  id: "varro",
  name: "Varrie",
  title: "the Hundred Blades",
  role: "Fighter",
  damage: "physical",
  baseHp: 90,
  // was 95 (Roger, Dec 6: still strong after the swing lifesteal cut)
  hpPerRound: 10,
  baseAd: 5,
  attackSpeed: 0.75,
  body: { radius: 30, speed: 280, attackRange: 120, chase: 0 },
  icon: "\u2694\uFE0F",
  passive: "Arsenal: +1 AD per different Weapon in your bag. Every 2nd autoattack and each skill drops a blade past the enemy, up to 8.",
  ultimate: "Blade Recall: every blade flies back through the enemy for 1 + 15% AD each, then Varrie slashes it for 8 + 80% AD physical damage.",
  armorMult: 1,
  baseArmor: 15,
  baseMr: 15,
  mana: { start: 20, regen: 7, max: 100 },
  skills: [
    {
      name: "My Best Weapon",
      desc: "My Best Weapon (30 mana, 5s cooldown): spin your strongest Weapon in a full circle. Longer weapons reach further. Deals 8 + 40% AD + 35% of the weapon's AD physical, plus 25% AP magic. Uses its crit and half its lifesteal. Drops 2 blades.",
      cost: 30,
      cooldown: 5,
      range: 120,
      fx: "swing",
      weaponSwing: { base: 8, ad: 0.4, ap: 0.25, wpnAd: 0.35, wpnAp: 0, reach: 120, perCell: 10, blades: 2, lifesteal: 0.5 }
      // swing heals at half the weapon's lifesteal (Roger, Dec 6: Crimson Drinker swings were too strong)
    },
    {
      name: "Blade Step",
      desc: "Blade Step (20 mana, 7s cooldown): charge through the enemy for 5 + 30% AD physical damage, leaving a trail of blades. Take 30% less damage until 2s after.",
      cost: 20,
      cooldown: 7,
      range: 200,
      fx: "dash",
      damage: { base: 5, ad: 0.3 },
      dashThrough: { speed: 900, past: 70, every: 110, reduce: 0.3, reduceFor: 2 }
    }
  ],
  blades: { max: 8, perAutos: 2, past: [40, 90] },
  arsenal: { adPer: 1 },
  ult: { kind: "recall", name: "Blade Recall", icon: "\u{1F5E1}\uFE0F", charge: 110, chargePerAuto: 6, range: 120, speed: 1100, perBlade: { base: 1, ad: 0.15 }, slash: { base: 8, ad: 0.8 } },
  auto: { look: "slash" },
  starter: ["wooden_sword", "warded_bracer"]
};
var HEKTOR = {
  id: "hektor",
  name: "Hektor Van Doom",
  title: "the Doomcaller",
  role: "Mage",
  damage: "magic",
  baseHp: 90,
  hpPerRound: 10,
  baseAd: 4,
  attackSpeed: 0.65,
  body: { radius: 28, speed: 250, attackRange: 260, chase: 0 },
  icon: "\u{1F6F0}\uFE0F",
  passive: "Doom Mark: enemies in his fire or Runic Snares take 10% more skill damage. Picks an upgrade after rounds 4, 7 and 10.",
  ultimate: "Orbital Laser: a target locks onto the enemy and follows it, then a sky beam strikes after 1.5s for 30 + 30% AP magic damage.",
  armorMult: 1,
  apMult: 1,
  baseArmor: 14,
  baseMr: 20,
  mana: { start: 30, regen: 6, max: 100 },
  auto: { projectile: { speed: 750 }, adRatio: 0.6, apRatio: 0.1, magic: true },
  skills: [
    {
      name: "Doom Laser",
      desc: "Doom Laser (25 mana, 5s cooldown): a warning line along the enemy's path, then a beam for 8 + 15% AP magic damage.",
      upgradeDesc: "Laser+: the beam leaves a fire wall until the next Doom Laser, burning for 2 + 3% AP magic damage per second.",
      cost: 25,
      cooldown: 5,
      range: 280,
      fx: "beam",
      damage: { base: 8, ap: 0.15, magic: true },
      beam: { length: 260, width: 30, delay: 0.3, spread: Math.PI / 12, back: 40, wall: { duration: Infinity, base: 2, ap: 0.03 } }
    },
    {
      name: "Runic Snare",
      desc: "Runic Snare (20 mana, 6s cooldown): a rune circle ahead of the enemy slows it 50%. Your next autoattack on it adds 4 + 10% AP magic damage.",
      upgradeDesc: "Snare+: the enemy is yanked to the centre the first time it steps in.",
      cost: 20,
      cooldown: 6,
      range: 280,
      fx: "field",
      field: { radius: 90, duration: Infinity, slow: 0.5, shot: { base: 4, ap: 0.1 }, pull: 220, lead: 60 }
    }
  ],
  doomMark: 0.1,
  upgrades: { first: 5, second: 8, ult: 11 },
  ult: {
    kind: "orbital",
    name: "Orbital Laser",
    icon: "\u{1F6F0}\uFE0F",
    charge: 100,
    chargePerAuto: 8,
    lock: 1.5,
    follow: 120,
    radius: 90,
    waitForField: 1.5,
    damage: { base: 30, ap: 0.3 },
    upgrade: { pool: { radius: 110, duration: 6, base: 2, ap: 0.03 } }
  },
  starter: ["sparkcaster_wand", "sparkcaster_wand"]
};
var SEARRA = {
  id: "searra",
  name: "Searra",
  title: "the Hearthwyrm",
  role: "Fighter",
  damage: "magic",
  baseHp: 110,
  // was 105 (Roger, Dec 9: a little tankier)
  hpPerRound: 8,
  baseAd: 6,
  attackSpeed: 0.75,
  body: { radius: 30, speed: 270, attackRange: 110, chase: 0 },
  icon: "\u{1F409}",
  auto: { look: "claw" },
  passive: "Scorched Earth: her abilities set the ground on fire for the rest of the fight. Enemies burn only while standing in it. She heals while standing in it, but moves at half speed there.",
  ultimate: "Dragonborn: charges as you spend mana on skills and land basic attacks. When it fills with the enemy close, she charges down the enemy, drives it along and pins it, and becomes a dragon for 10s. Dragon skills bite and breathe fire, and a fire trail follows her.",
  armorMult: 1,
  apMult: 1,
  baseArmor: 16,
  baseMr: 14,
  mana: { start: 20, regen: 7, max: 100 },
  skills: [
    {
      name: "Fireblast",
      desc: "Fireblast (20 mana, 4s cooldown): a fireball that cannot miss deals 5 + 20% AP magic damage and sets the ground around the enemy on fire.",
      cost: 20,
      cooldown: 4,
      range: 300,
      fx: "fireball",
      damage: { base: 5, ap: 0.2, magic: true },
      projectile: { speed: 650 },
      ignite: 70
    },
    {
      name: "Flame Wave",
      desc: "Flame Wave (30 mana, 7s cooldown): a slow, wide wave of fire rolls toward the enemy, setting everything it crosses on fire. It deals 8 + 25% AP magic damage if it reaches the enemy.",
      cost: 30,
      cooldown: 7,
      range: 260,
      fx: "flamewave",
      damage: { base: 8, ap: 0.25, magic: true },
      flameWave: { width: 200, depth: 30, speed: 180, distance: 220, ultReach: 360 }
    }
  ],
  dragonSkills: [
    {
      name: "Gorge",
      desc: "Gorge (20 mana, 3s cooldown): her next basic attack is a savage bite for 6 + 30% AP magic damage that heals her 4 + 10% AP and sets a big patch of fire under the enemy. A burning enemy takes 1.5x damage and she heals double.",
      cost: 20,
      cooldown: 3,
      range: 110,
      fx: "bite",
      bite: { base: 6, ap: 0.3, heal: { base: 4, ap: 0.1 }, ignite: 60, burningDamage: 1.5, burningHeal: 2 }
    },
    {
      name: "Fury Wing",
      desc: "Fury Wing (30 mana, 6s cooldown): a half-circle cleave and fire breath for 10 + 40% AP magic damage. It knocks the enemy back into the flames and stuns it for 1s if it hits a wall. A burning enemy gets a second burn stack.",
      cost: 30,
      cooldown: 6,
      range: 110,
      fx: "cleave",
      damage: { base: 10, ap: 0.4, magic: true },
      cleave: { knock: { speed: 520, duration: 0.5 }, wallStun: 1, breath: 190 }
    }
  ],
  // Burn (Roger, Dec 7): 0.75% of the target's max HP per second per 100 AP, per stack; at least 1 per 0.5s tick.
  // Only while the target stands in the fire (Roger, Dec 21; it used to linger 1.5s after leaving).
  scorch: { pctMaxHp: 0, pctPer100Ap: 75e-4, ap: 0, breathDuration: 1.5, heal: 0.01, slow: 0.5 },
  ult: {
    kind: "dragon",
    name: "Dragonborn",
    icon: "\u{1F432}",
    charge: 100,
    chargePerAuto: 6,
    range: 260,
    speed: 750,
    distance: 360,
    trail: 40,
    pin: 1,
    damage: { base: 8, ap: 0.3 },
    duration: 10,
    size: 1.3,
    walkTrail: 28,
    healOnBurn: 0.5
  },
  starter: ["sparkcaster_wand", "warded_bracer"]
};
var REX = {
  id: "rex",
  name: "Rex Revenue",
  title: "the Returner",
  role: "Marksman",
  damage: "physical",
  baseHp: 72,
  hpPerRound: 8,
  baseAd: 16,
  attackSpeed: 0.65,
  body: { radius: 26, speed: 250, attackRange: 280, chase: 0 },
  icon: "\u{1F6F9}",
  passive: "Buy Now, Pay Later: shop with any gold above 0 and go into debt. Interest is half the debt, rounded up, charged when you fight. No buying while in debt. Envelopes reach any range, but fly half as often past 280.",
  ultimate: "Demo and Close: once per fight, throw your lowest-rarity item at the enemy and sell it. The enemy is marked, and dies at 5% HP per Lucky Coin you own, up to 25%.",
  armorMult: 1,
  baseArmor: 22,
  baseMr: 18,
  mana: { start: 10, regen: 6, max: 100 },
  auto: { projectile: { speed: 750 }, adRatio: 0.41, far: 0.5, look: "envelope" },
  debt: true,
  autoBuild: true,
  skills: [
    {
      name: "Cold Call",
      desc: "Cold Call (25 mana, 5s cooldown): throw a telephone for 8 + 60% AD physical damage. It slows the enemy 50% for 1s.",
      cost: 25,
      cooldown: 5,
      range: 400,
      fx: "phone",
      projectile: { speed: 600, look: "phone" },
      damage: { base: 8, ad: 0.6 },
      moveSlow: { pct: 0.5, duration: 1 }
    },
    {
      name: "Slide Deck",
      desc: "Slide Deck (30 mana, 7s cooldown): ride away from the enemy and fling the skateboard for 12 + 100% AD physical damage.",
      cost: 30,
      cooldown: 7,
      range: 280,
      fx: "skate",
      projectile: { speed: 1e3, look: "board" },
      damage: { base: 12, ad: 1 },
      dash: { speed: 720, duration: 0.5, smart: true }
    }
  ],
  ult: {
    kind: "demo",
    name: "Demo and Close",
    icon: "\u{1F4B2}",
    charge: 60,
    chargePerAuto: 6,
    speed: 600,
    damage: { base: 10, ad: 0.8 },
    rarityBonus: { Common: 10, Rare: 20, Epic: 35, Legendary: 0 },
    execute: { per: 0.05, maxCoins: 5 }
  },
  starter: ["lucky_coin"]
};
var BURDOCK = {
  id: "burdock",
  name: "Burdock",
  title: "the Seedkeeper",
  role: "Fighter",
  damage: "physical",
  baseHp: 104,
  hpPerRound: 7,
  baseAd: 9,
  attackSpeed: 0.7,
  body: { radius: 30, speed: 260, attackRange: 120, chase: 0 },
  icon: "\u{1F331}",
  auto: { look: "whip" },
  passive: "Green Thumb: one in five shop slots offers a seed. A seed grows into a plant after 2 fights in your bag. Plants stand in the arena where they sit in the bag, each with its own passive.",
  ultimate: "Photosynthesis: charges as you spend mana on skills and land basic attacks. When it fills, Burdock heals and every grown plant fires its active.",
  armorMult: 1,
  baseArmor: 18,
  baseMr: 16,
  mana: { start: 20, regen: 7, max: 100 },
  seeds: { chance: 0.2 },
  skills: [
    {
      name: "Leechvine",
      desc: "Leechvine (25 mana, 7s cooldown): a vine drags the enemy toward Burdock for 1s, dealing 11 + 35% AD physical damage over that time. He heals 60% of the damage dealt.",
      cost: 25,
      cooldown: 7,
      range: 260,
      fx: "vine",
      damage: { base: 11, ad: 0.35 },
      leech: { duration: 1, pull: 200, slow: 0.6, ticks: 4, heal: 0.6 }
    },
    {
      name: "Flytrap",
      desc: "Flytrap (30 mana, 6s cooldown): a giant flytrap chomps the enemy for 16 + 60% AD physical damage.",
      cost: 30,
      cooldown: 6,
      range: 150,
      fx: "chomp",
      damage: { base: 16, ad: 0.6 }
    }
  ],
  ult: { kind: "bloom", name: "Photosynthesis", icon: "\u{1F31E}", charge: 80, chargePerAuto: 6, heal: { base: 6, ad: 0.25 } },
  starter: ["warded_bracer", "thornbush"]
};
var TILLY = {
  id: "tilly",
  name: "Tilly Cogsworth",
  title: "the Tinker",
  role: "Mage",
  baseHp: 88,
  hpPerRound: 9,
  baseAd: 5,
  attackSpeed: 0.6,
  body: { radius: 28, speed: 240, attackRange: 230, chase: 0 },
  icon: "\u2699\uFE0F",
  auto: { projectile: { speed: 600 }, apRatio: 0.1, magic: true, look: "gear" },
  passive: "Wind-Up: Bolt, her clockwork dog, circles her and nips enemies he runs into, circling or running home, and each of her basic attacks that lands winds her up for 5 mana. Gear Toss: gears that pass near Bolt bend off him toward the enemy and hit harder.",
  ultimate: "Overwind: charges as you spend mana on skills and land basic attacks. When it fills with the enemy near Bolt, he bursts for big damage and breaks into 3 parts. Tilly fights alone until he rebuilds; each part she picks up speeds it.",
  armorMult: 1,
  baseArmor: 16,
  baseMr: 20,
  mana: { start: 25, regen: 6, max: 100 },
  pet: { orbit: 34, spin: 0.5, speed: 420, manaOnHit: 5, park: 55, nip: { base: 4, ap: 0.1, every: 0.5 }, bend: 40, bendAmp: 0.25 },
  skills: [
    {
      name: "Fetch!",
      desc: "Fetch! (25 mana, 6s cooldown): Bolt runs out past the enemy, knocking it aside for 7 + 25% AP magic damage, and runs circles there. He comes home after 4s, when cast again, or at once if Tilly walks into his circle, and shields Tilly for 10 + 20% AP.",
      cost: 25,
      cooldown: 6,
      range: 300,
      fx: "fetch",
      damage: { base: 7, ap: 0.25, magic: true },
      fetch: { speed: 620, past: 60, knock: { speed: 380, duration: 0.3 }, shield: { base: 10, ap: 0.2 }, rebuildCut: 1.5, recallAfter: 4 }
    },
    {
      name: "Rattle",
      desc: "Rattle (25 mana, 4s cooldown): Bolt shakes out a burst around himself for 18 + 22% AP magic damage. It pulls the enemy toward him and slows it by 50% for 1.5s.",
      cost: 25,
      cooldown: 4,
      range: 130,
      fx: "rattle",
      damage: { base: 18, ap: 0.22, magic: true },
      rattle: { radius: 130, pull: { speed: 420, duration: 0.3 } },
      moveSlow: { pct: 0.5, duration: 1.5 }
    }
  ],
  ult: {
    kind: "overwind",
    name: "Overwind",
    icon: "\u{1F4A5}",
    charge: 90,
    chargePerAuto: 7,
    radius: 150,
    damage: { base: 22, ap: 0.35 },
    parts: 3,
    scatter: [120, 240],
    rebuild: 8,
    perPart: 2,
    afterRattle: 0.4
  },
  starter: ["primer_tome", "null_mantle"]
};
var SAGE = {
  id: "sage",
  name: "Jinhou",
  title: "the Great Sage",
  role: "Fighter",
  damage: "physical",
  baseHp: 90,
  hpPerRound: 9,
  baseAd: 6,
  attackSpeed: 0.9,
  body: { radius: 32, speed: 270, attackRange: 100, chase: 0 },
  icon: "\u{1F412}",
  auto: { orbit: { length: 130, look: "staff", ends: 2, tangent: true }, adRatio: 0.8 },
  passive: "Seventy-Two Changes: when an enemy pops one of his Hair Clones, Jinhou heals 4% max HP. Each clone the enemy pops, ult clones too, makes him attack 10% faster for the rest of the fight. Basic attack: a staff lies against his side and both ends hit for 80% AD as it circles him.",
  changes: { heal: 0.04, as: 0.1 },
  ultimate: "Thousand Hairs: charges as you spend mana on skills and land basic attacks. When it fills with the enemy within 200, four clones pop up around the enemy and thrust their staffs at it, then stand for 6s. A clone the enemy touches bounces it back and vanishes.",
  armorMult: 1,
  baseArmor: 10,
  baseMr: 8,
  mana: { start: 20, regen: 8, max: 100 },
  skills: [
    {
      name: "Ruyi Thrust",
      desc: "Ruyi Thrust (25 mana, 5s cooldown): the staff shoots out at the enemy for 6 + 70% AD physical damage. Every clone near the enemy thrusts too: the nearest for 40% of that, each extra one for half the one before.",
      cost: 25,
      cooldown: 5,
      range: 200,
      fx: "thrust",
      damage: { base: 6, ad: 0.7 },
      cloneThrust: { range: 200, mult: 0.4, falloff: 0.5 }
    },
    {
      name: "Hair Clone",
      desc: "Hair Clone (20 mana, 5s cooldown): drop a clone where Jinhou stands, up to 2. It spins its own staff for 35% AD. Enemies never aim at it, but it pops when the enemy bumps into it or an enemy shot or ability hits it. Spinning weapons pass through.",
      cost: 20,
      cooldown: 5,
      range: 320,
      fx: "clone",
      clone: { max: 2, autoAd: 0.35, spin: 0.5 }
    }
  ],
  ult: { kind: "hairs", name: "Thousand Hairs", icon: "\u{1F300}", charge: 90, chargePerAuto: 6, range: 200, count: 4, spread: 60, life: 6, damage: { base: 4, ad: 0.4 } },
  starter: ["wooden_sword", "null_mantle"]
};
var CHAMPIONS = { brakka: BRAKKA, lyra: LYRA, pebble: PEBBLE, wren: WREN, kesh: KESH, fizzwick: FIZZWICK, varro: VARRO, hektor: HEKTOR, rex: REX, searra: SEARRA, burdock: BURDOCK, tilly: TILLY, sage: SAGE };
var CHAMPION_LIST = [BRAKKA, LYRA, PEBBLE, WREN, KESH, FIZZWICK, VARRO, HEKTOR, REX, SEARRA, BURDOCK, TILLY, SAGE];

// src/data/masteryCosmetics.ts
var MASTERY_TIERS = [
  { tier: "bronze", name: "Bronze", level: 3, label: "Bronze frame", metal: 13467461 },
  { tier: "silver", name: "Silver", level: 7, label: "Silver frame", metal: 14212841 },
  { tier: "gold", name: "Gold", level: 10, label: "Gold frame + Master title", metal: 16498468 }
];
var LOOK = {
  brakka: { color: 13784383, emblem: "shield" },
  lyra: { color: 9141247, emblem: "star" },
  pebble: { color: 8177896, emblem: "rock" },
  wren: { color: 16748467, emblem: "arrow" },
  kesh: { color: 12282598, emblem: "fangs" },
  fizzwick: { color: 7314431, emblem: "bomb" },
  varro: { color: 8102863, emblem: "sword" },
  hektor: { color: 3453858, emblem: "reticle" },
  searra: { color: 16747069, emblem: "flame" },
  rex: { color: 6219926, emblem: "coin" },
  burdock: { color: 10212191, emblem: "leaf" },
  sage: { color: 16498468, emblem: "gem" },
  tilly: { color: 14723146, emblem: "gem" }
};
var PLAIN = { color: 15253872, emblem: "gem" };
var MASTERY_FRAMES = CHAMPION_LIST.flatMap((c) => {
  const look = LOOK[c.id] ?? PLAIN;
  const short = c.name.split(" ")[0];
  return MASTERY_TIERS.map((t) => ({
    id: `mastery_${t.tier}_${c.id}`,
    type: "frame",
    style: "mastery",
    name: `${short} ${t.name}`,
    blurb: `Only ${short} wears it.`,
    unlock: `${short} mastery ${t.level}`,
    color: look.color,
    color2: t.metal,
    emblem: look.emblem,
    champion: c.id,
    tier: t.tier,
    level: t.level
  }));
});

// src/data/seasons.ts
var WEEK = 604800;
var TIERS = 30;
var PER_TIER = 100;
var BONUS_DUST = 20;
var POINTS = { run: 20, win: 5, daily: 30 };
var utc = (y, m, d) => Date.UTC(y, m - 1, d) / 1e3;
var dust = (n) => ({ dust: n });
var cos = (id) => ({ id });
var MISSION_TEXT = {
  runs: (m) => m.goal === 1 ? "Finish a run" : `Finish ${m.goal} runs`,
  wins: (m) => `Win ${m.goal} fights`,
  fights: (m) => `Play ${m.goal} fights`,
  daily: (m) => m.goal === 1 ? "Finish a daily challenge" : `Finish ${m.goal} daily challenges`,
  dailywins: (m) => `Win ${m.goal} fights in daily challenges`,
  champs: (m) => `Finish a run with ${m.goal} different champions`,
  bigrun: (m) => {
    if ((m.min ?? 0) >= 10) return m.goal === 1 ? "Win a run (10 wins)" : `Win ${m.goal} runs (10 wins)`;
    return m.goal === 1 ? `Finish a run with ${m.min} or more wins` : `Finish ${m.goal} runs with ${m.min} or more wins`;
  }
};
var MISSION_POINTS = { runs: 60, wins: 60, fights: 60, daily: 60, dailywins: 60, champs: 80, bigrun: 80 };
function season(s) {
  const { rows, premium: premium2, ...rest } = s;
  const missions = [];
  rows.forEach((row, w) => row.forEach(([kind, goal, min], k) => {
    missions.push({ id: `w${w + 1}${"abc"[k]}`, week: w + 1, kind, goal, min, pts: MISSION_POINTS[kind], text: MISSION_TEXT[kind]({ goal, min }) });
  }));
  return { ...rest, premium: Object.fromEntries(premium2.map((r, i) => [i + 1, r])), weeks: Math.ceil((s.ends - s.starts) / WEEK), missions };
}
var SEASONS = [
  season({
    n: 1,
    name: "Emberforged",
    line: "Molten metal and forge fire.",
    // Thirteen weeks from 2026-12-17, the same dates as the Roblox version.
    starts: utc(2026, 12, 17),
    ends: utc(2027, 3, 18),
    color: 16742938,
    color2: 16765802,
    // Five skins in all, on tiers 5, 10, 15, 20 and 30: three Emberforged ones and two Fever Dreams costume skins.
    premium: [
      cos("s1_head_brakka_visor"),
      cos("s1_tint_brakka_brass"),
      dust(100),
      cos("s1_head_lyra_candles"),
      cos("s1_skin_pebble"),
      cos("s1_tint_lyra_coalfire"),
      cos("s1_back_wren_quiver"),
      dust(100),
      cos("s1_frame_forgemaster"),
      cos("s1_skin_brakka"),
      cos("s1_tint_pebble_pigiron"),
      cos("s1_head_pebble_chimney"),
      dust(100),
      cos("s1_head_kesh_mask"),
      cos("skin_wren_peacock"),
      cos("s1_tint_wren_kiln"),
      dust(100),
      cos("s1_back_fizzwick_furnace"),
      cos("s1_trail_cinders"),
      cos("skin_hektor_hologram"),
      cos("s1_tint_kesh_bluing"),
      dust(100),
      cos("s1_side_varro_lantern"),
      dust(100),
      cos("s1_tint_hektor_smelter"),
      dust(100),
      cos("s1_side_lyra_sprite"),
      cos("s1_floor_foundry"),
      dust(100),
      cos("s1_skin_kesh")
    ],
    free: {
      2: dust(60),
      4: cos("s1_tint_fizzwick_copper"),
      6: dust(60),
      8: cos("s1_head_wren_goggles"),
      10: dust(60),
      12: cos("s1_tint_varro_charcoal"),
      14: cos("s1_frame_apprentice"),
      16: dust(60),
      18: cos("s1_tint_hektor_rivet"),
      20: dust(60),
      22: cos("s1_back_hektor_stacks"),
      24: dust(60),
      26: cos("s1_tint_brakka_quenched"),
      28: dust(60),
      30: cos("s1_skin_fizzwick")
    },
    drops: [
      "s1_tint_lyra_brasswork",
      "s1_back_brakka_hammers",
      "s1_tint_pebble_clinker",
      "s1_head_fizzwick_goggles",
      "s1_tint_wren_tin",
      "s1_back_pebble_ingots",
      "s1_tint_kesh_hearth",
      "s1_head_varro_bandana",
      "s1_tint_fizzwick_soot",
      "s1_back_kesh_tongs",
      "s1_tint_varro_bellows",
      "s1_head_hektor_heatsink",
      "s1_tint_hektor_annealed"
    ],
    shop: ["s1_skin_lyra", "s1_skin_wren", "s1_skin_varro"],
    endReward: "s1_frame_veteran",
    rows: [
      [["runs", 2], ["wins", 8], ["daily", 1]],
      [["wins", 12], ["champs", 2], ["bigrun", 1, 6]],
      [["runs", 3], ["daily", 2], ["fights", 25]],
      [["wins", 15], ["dailywins", 6], ["bigrun", 1, 7]],
      [["runs", 3], ["champs", 3], ["daily", 2]],
      [["wins", 15], ["fights", 30], ["bigrun", 2, 6]],
      [["runs", 4], ["daily", 3], ["dailywins", 8]],
      [["wins", 18], ["champs", 3], ["bigrun", 1, 8]],
      [["runs", 4], ["daily", 3], ["fights", 35]],
      [["wins", 20], ["dailywins", 10], ["bigrun", 2, 7]],
      [["runs", 4], ["champs", 4], ["daily", 3]],
      [["wins", 20], ["fights", 40], ["bigrun", 1, 10]],
      [["runs", 5], ["daily", 4], ["bigrun", 2, 8]]
    ]
  })
];
var BY_N = new Map(SEASONS.map((s) => [s.n, s]));
var seasonByN = (n) => BY_N.get(n);
var PIECES = [...GEAR, ...SEASON_COSMETICS].filter((d) => d.season !== void 0);
var PIECE = new Map(PIECES.map((d) => [d.id, d]));
var WHERE = /* @__PURE__ */ new Map();
for (const s of SEASONS) {
  for (const [tier, r] of Object.entries(s.premium)) if (r.id) WHERE.set(r.id, { n: s.n, src: "premium", tier: Number(tier) });
  for (const [tier, r] of Object.entries(s.free)) if (r.id) WHERE.set(r.id, { n: s.n, src: "free", tier: Number(tier) });
  s.drops.forEach((id, i) => WHERE.set(id, { n: s.n, src: "drop", week: i + 1 }));
  for (const id of s.shop) WHERE.set(id, { n: s.n, src: "shop" });
  if (s.endReward) WHERE.set(s.endReward, { n: s.n, src: "end" });
}
var seasonAt = (now) => SEASONS.find((s) => now >= s.starts && now < s.ends);
var upcomingSeason = (now) => SEASONS.filter((s) => s.starts > now).sort((a, b) => a.starts - b.starts)[0];
function seasonWeek(s, now) {
  const week = Math.min(s.weeks, Math.max(1, Math.floor((now - s.starts) / WEEK) + 1));
  const nextAt = s.starts + week * WEEK;
  return { week, nextAt: week < s.weeks && nextAt < s.ends ? nextAt : void 0 };
}
var tierOf = (pts) => Math.min(TIERS, Math.max(0, Math.floor(pts / PER_TIER)));
var bonusSteps = (pts) => Math.max(0, Math.floor(pts / PER_TIER) - TIERS);
var dropAt = (s, week) => s.starts + (week - 1) * WEEK;
function seasonCost(def, now) {
  const w = def && WHERE.get(def.id);
  const s = w && BY_N.get(w.n);
  if (!s || !w || !def?.cost) return void 0;
  if (now >= s.ends || w.src === "drop" && now >= dropAt(s, w.week) || w.src === "shop" && now >= s.starts) return def.cost;
  return void 0;
}
function seasonNote(id) {
  const w = WHERE.get(id);
  if (!w) return void 0;
  if (w.src === "premium") return `Season ${w.n} pass, tier ${w.tier}`;
  if (w.src === "free") return `Season ${w.n} free track, tier ${w.tier}`;
  if (w.src === "drop") return `Season ${w.n} shop drop, week ${w.week}`;
  if (w.src === "shop") return `In the shop when Season ${w.n} starts`;
  return `For playing Season ${w.n}`;
}

// src/data/cosmetics.ts
var COSMETICS = [
  // Frames
  { id: "frame_gilded", type: "frame", name: "Gilded Ring", blurb: "A plain band of polished gold.", price: 120, style: "ring", color: 15253872, color2: 9069600 },
  { id: "frame_runic", type: "frame", name: "Runic Circle", blurb: "Glowing runes turn slowly around you.", price: 300, style: "runes", color: 9425919, color2: 3824601 },
  { id: "frame_thorn", type: "frame", name: "Thornwreath", blurb: "Briars and tiny blossoms.", price: 300, style: "thorns", color: 6270554, color2: 15902659 },
  { id: "frame_wyrm", type: "frame", name: "Wyrmscale", blurb: "Overlapping dragon scales, red and gold.", price: 500, style: "scales", color: 14239531, color2: 15970619 },
  // Second set (Roger, Dec 15)
  { id: "frame_jade", type: "frame", name: "Jade Band", blurb: "A smooth ring of carved green jade.", price: 120, style: "ring", color: 6280096, color2: 2059086 },
  { id: "frame_halo", type: "frame", name: "Starlit Halo", blurb: "A glowing ring hung with little stars.", price: 300, style: "halo", color: 13089023, color2: 16774064 },
  { id: "frame_jewel", type: "frame", name: "Jeweled Crown", blurb: "Gold set with six cut sapphires.", price: 400, style: "gems", color: 15253872, color2: 3900150 },
  { id: "frame_void", type: "frame", name: "Voidscale", blurb: "Dark scales with a violet sheen.", price: 500, style: "scales", color: 2758471, color2: 10980346 },
  { id: "frame_flame", type: "frame", name: "Flamecrown", blurb: "Fire licks outward all around you.", price: 500, style: "flames", color: 16757575, color2: 16731423 },
  // Trails
  { id: "trail_embers", type: "trail", name: "Ember Sparks", blurb: "Hot sparks fly off as you move.", price: 240, style: "sparks", color: 16757575, color2: 16734751 },
  { id: "trail_frost", type: "trail", name: "Frost Mist", blurb: "A cold haze drifts behind you.", price: 240, style: "mist", color: 12577023, color2: 8176895 },
  { id: "trail_petals", type: "trail", name: "Petal Drift", blurb: "Blossom petals scatter in your wake.", price: 240, style: "petals", color: 16230600, color2: 16773365 },
  { id: "trail_stars", type: "trail", name: "Starlight", blurb: "Little stars twinkle and fade.", price: 400, style: "stars", color: 16774064, color2: 11967743 },
  { id: "trail_shadow", type: "trail", name: "Shadow Ribbon", blurb: "A long violet ribbon follows you.", price: 500, style: "ribbon", color: 9133302, color2: 1970232 },
  // Second set (Roger, Dec 15)
  { id: "trail_leaves", type: "trail", name: "Autumn Leaves", blurb: "Red and amber leaves tumble behind you.", price: 240, style: "petals", color: 14706218, color2: 15905076 },
  { id: "trail_static", type: "trail", name: "Static Sparks", blurb: "Crackling blue-white sparks.", price: 240, style: "sparks", color: 12577279, color2: 5213439 },
  { id: "trail_bubbles", type: "trail", name: "Bubbles", blurb: "A stream of soapy bubbles floats up.", price: 300, style: "bubbles", color: 12578815, color2: 16106239 },
  { id: "trail_hearts", type: "trail", name: "Heartfelt", blurb: "Little hearts float up as you go.", price: 500, style: "hearts", color: 16739226, color2: 16757705 },
  { id: "trail_coins", type: "trail", name: "Gold Rush", blurb: "You drop gold coins everywhere you go.", price: 500, style: "coins", color: 16106818, color2: 15246112 },
  { id: "trail_sunfire", type: "trail", name: "Sunfire Ribbon", blurb: "A blazing gold and crimson ribbon.", price: 500, style: "ribbon", color: 16096779, color2: 12131356 },
  // Floors (the three Dec 8 drafts that were not picked for the random rotation)
  { id: "floor_forge", type: "floor", name: "Ember Forge", blurb: "Basalt plates over glowing coals, ringed by lava.", price: 500, arena: "forge" },
  { id: "floor_frost", type: "floor", name: "Frostpeak Lake", blurb: "Fight on a frozen mountain lake.", price: 500, arena: "frost" },
  { id: "floor_hall", type: "floor", name: "Royal Hall", blurb: "Checkered marble and red carpet.", price: 500, arena: "hall" },
  { id: "floor_reef", type: "floor", name: "Sunken Reef", blurb: "Rippled sea sand ringed with coral.", price: 500, arena: "reef" },
  { id: "floor_vault", type: "floor", name: "Treasure Vault", blurb: "Gold heaped against the vault walls.", price: 500, arena: "vault" },
  { id: "floor_astral", type: "floor", name: "Astral Rift", blurb: "Fight among the stars and nebulae.", price: 500, arena: "astral" },
  // Season frames, trails and arenas (data/gear.ts): earned on the season pass, sold when data/seasons.ts says so.
  ...SEASON_COSMETICS.map((d) => ({ ...d, style: d.style, unlock: seasonNote(d.id) }))
];
var cosmeticPrice = (def, now = Date.now() / 1e3) => def.price ?? seasonCost(def, now);
var BY_ID2 = new Map([...COSMETICS, ...MASTERY_FRAMES].map((c) => [c.id, c]));
var cosmeticById = (id) => id ? BY_ID2.get(id) : void 0;
var STARDUST = { perWin: 3, perRun: 5, perfectBonus: 20 };
function runStardust(wins, winsToWin = 10) {
  return STARDUST.perRun + wins * STARDUST.perWin + (wins >= winsToWin ? STARDUST.perfectBonus : 0);
}

// src/data/release.ts
var UNRELEASED = {
  rex: "60c189b5",
  burdock: "d62efbb6",
  sage: "737be2a4",
  tilly: "8b5cf646"
};
var isReleased = (championId) => !(championId in UNRELEASED);

// src/game/cosmetics.ts
var COSMETICS_KEY = "backpack-battler:cosmetics:v1";
var KEY = COSMETICS_KEY;
var MAX_KEYS = 400;
var EPHEMERAL_KEY = /^(run|daily):/;
var DEVICE_KEY = "backpack-battler:device:v1";
function deviceId() {
  try {
    const have = localStorage.getItem(DEVICE_KEY);
    if (have) return have;
    const id = `d${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return "local";
  }
}
var emptyCosmetics = () => ({ version: 1, stardust: 0, earned: 0, earnedBy: {}, spentBy: {}, equippedAt: 0, owned: [], equipped: {}, floorPool: [], keys: [], unseen: [] });
var sum = (m) => Object.values(m).reduce((a, b) => a + b, 0);
function settle(s) {
  s.earned = sum(s.earnedBy);
  s.stardust = Math.max(0, s.earned - sum(s.spentBy));
  return s;
}
var counts = (v) => {
  const out = {};
  if (v && typeof v === "object") {
    for (const [k, n] of Object.entries(v)) if (typeof n === "number" && Number.isFinite(n) && n > 0) out[k] = Math.floor(n);
  }
  return out;
};
function trimKeys(keys) {
  const ephemeral = keys.filter((k) => EPHEMERAL_KEY.test(k));
  if (ephemeral.length <= MAX_KEYS) return keys;
  const drop = new Set(ephemeral.slice(0, ephemeral.length - MAX_KEYS));
  return keys.filter((k) => !drop.has(k));
}
function parseCosmetics(raw) {
  const s = raw;
  if (!s || typeof s !== "object" || s.version !== 1) return null;
  const n = (v) => typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  let earnedBy = counts(s.earnedBy), spentBy = counts(s.spentBy);
  if (!s.earnedBy) {
    const earned = Math.max(n(s.earned), n(s.stardust));
    const dev = deviceId();
    earnedBy = earned ? { [dev]: earned } : {};
    spentBy = earned - n(s.stardust) > 0 ? { [dev]: earned - n(s.stardust) } : {};
  }
  return settle({
    version: 1,
    stardust: 0,
    earned: 0,
    earnedBy,
    spentBy,
    equippedAt: n(s.equippedAt),
    owned: arr(s.owned),
    equipped: s.equipped && typeof s.equipped === "object" ? { ...s.equipped } : {},
    floorPool: arr(s.floorPool),
    keys: arr(s.keys),
    unseen: arr(s.unseen)
  });
}
var listeners = /* @__PURE__ */ new Set();
var arr = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
function loadCosmetics() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return parseCosmetics(JSON.parse(raw)) ?? emptyCosmetics();
  } catch {
  }
  return emptyCosmetics();
}
function updateCosmetics(change) {
  const s = loadCosmetics();
  change(s);
  save(settle(s));
  return s;
}
function storeCosmetics(s) {
  save(settle(s));
}
function save(s) {
  s.keys = trimKeys(s.keys);
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
  }
  for (const fn of listeners) fn(s);
}
function claim(s, key) {
  if (!key) return true;
  if (s.keys.includes(key)) return false;
  s.keys.push(key);
  return true;
}
var grantHook = null;
function addStardust(n, reason, key) {
  const s = loadCosmetics();
  const amount = Math.floor(n);
  if (amount <= 0 || !claim(s, key)) return s.stardust;
  const dev = deviceId();
  s.earnedBy[dev] = (s.earnedBy[dev] ?? 0) + amount;
  save(settle(s));
  grantHook?.({ t: "earn", key, n: amount, reason });
  if (typeof console !== "undefined" && define_import_meta_env_default?.DEV) console.debug(`[stardust] +${amount} ${reason}`);
  return s.stardust;
}
function grantCosmetic(id, key) {
  if (!cosmeticById(id)) return false;
  const s = loadCosmetics();
  if (s.owned.includes(id) || !claim(s, key)) return false;
  s.owned.push(id);
  s.unseen.push(id);
  save(s);
  grantHook?.({ t: "grant", id, key });
  return true;
}
function buy(id) {
  const def = cosmeticById(id);
  if (!def) return "unknown";
  const s = loadCosmetics();
  if (s.owned.includes(id)) return "owned";
  const price = cosmeticPrice(def);
  if (price === void 0) return "not-for-sale";
  if (s.stardust < price) return "too-poor";
  const dev = deviceId();
  s.spentBy[dev] = (s.spentBy[dev] ?? 0) + price;
  s.owned.push(id);
  s.equipped[def.type] = id;
  if (def.type === "floor" && !s.floorPool.includes(id)) s.floorPool.push(id);
  s.equippedAt = Date.now();
  save(settle(s));
  return "ok";
}

// src/data/lootbags.ts
var DUPLICATE = 0.5;
var BAGS = [
  { id: "bag_skins", name: "Skin Lootbag", price: 250, color: 15253872, color2: 9068346, blurb: "One random skin for one of your champions. Mostly recolours, sometimes a costume.", weights: [["skin", 80], ["costume", 20]] },
  { id: "bag_dreams", name: "Dream Lootbag", price: 500, color: 11693055, color2: 4860538, blurb: "Always a costume skin: the ones that bring a whole new model.", weights: [["costume", 100]] }
];
var bagById = (id) => BAGS.find((b) => b.id === id);
function bagTierOf(def) {
  if (!def || gearById(def.id) !== def) return void 0;
  if (def.type !== "skin" || def.season !== void 0 || def.src !== void 0) return void 0;
  if (typeof def.price !== "number" || def.price <= 0) return void 0;
  return def.kit ? "costume" : "skin";
}
var bagRefund = (def) => Math.floor((def.price ?? 0) * DUPLICATE);
function bagOdds(bag, canUse) {
  const groups = bag.weights.map(([tier, weight]) => ({ tier, weight, items: GEAR.filter((d) => bagTierOf(d) === tier && (!canUse || canUse(d.champion))) })).filter((g) => g.items.length > 0 && g.weight > 0);
  const total2 = groups.reduce((a, g) => a + g.weight, 0);
  const out = { tiers: [], items: [] };
  for (const g of groups) {
    const share = g.weight / total2, each = share / g.items.length;
    out.tiers.push({ tier: g.tier, p: share, each, count: g.items.length });
    for (const def of g.items) out.items.push({ def, tier: g.tier, p: each });
  }
  return out;
}
function bagPick(odds, r) {
  let acc = 0;
  for (const it of odds.items) {
    acc += it.p;
    if (r < acc) return it;
  }
  return odds.items[odds.items.length - 1];
}
var bagAllOwned = (odds, owned) => odds.items.every((it) => owned.includes(it.def.id));
function rollBag(wallet, bagId, canUse, r) {
  const bag = bagById(bagId);
  if (!bag || !(r >= 0 && r <= 1)) return "unknown";
  const odds = bagOdds(bag, canUse);
  if (!odds.items.length) return "empty";
  if (bagAllOwned(odds, wallet.owned)) return "all-owned";
  if (wallet.stardust < bag.price) return "too-poor";
  const it = bagPick(odds, r);
  const dup = wallet.owned.includes(it.def.id);
  return { bag: bag.id, id: it.def.id, tier: it.tier, dup, dust: dup ? bagRefund(it.def) : 0, paid: bag.price };
}

// src/data/types.ts
var SEED_PRICE = { Common: 2, Rare: 4, Epic: 7, Legendary: 15 };

// src/data/plants.ts
var SEED_CHAMPION = "burdock";
var GROW_FIGHTS = 2;
var PLANTS = [
  {
    id: "thornbush",
    name: "Thornbush",
    rarity: "Common",
    icon: "\u{1F335}",
    passive: "Shoots a thorn at a nearby enemy every 2.5s for 2 + 4% AD physical damage.",
    active: "Fires 5 thorns for 2 + 5% AD each.",
    plant: { thorn: { every: 2.5, range: 280, base: 2, ad: 0.04 }, active: { kind: "thorns", count: 5, base: 2, ad: 0.05 } }
  },
  {
    id: "barkroot",
    name: "Barkroot",
    rarity: "Common",
    icon: "\u{1F333}",
    passive: "+3 armor. +3 MR.",
    active: "Shield of 3 + 15% AD.",
    stats: { armor: 3, mr: 3 },
    plant: { active: { kind: "shield", base: 3, ad: 0.15 } }
  },
  {
    id: "sunpetal",
    name: "Sunpetal",
    rarity: "Common",
    icon: "\u{1F33B}",
    passive: "+0.4 HP regen.",
    active: "Heals 3 + 15% AD.",
    stats: { regen: 0.4 },
    plant: { active: { kind: "heal", base: 3, ad: 0.15 } }
  },
  {
    id: "sporecap",
    name: "Sporecap",
    rarity: "Rare",
    icon: "\u{1F344}",
    passive: "Poisons a nearby enemy every 2s. Each stack deals 0.4 + 2.5% AD magic damage per second for 4s, up to 4 stacks.",
    active: "Poisons the enemy to full stacks.",
    plant: { spore: { every: 2, range: 200, base: 0.4, ad: 0.025, duration: 4, max: 4 }, active: { kind: "poison" } }
  },
  {
    id: "ironwood",
    name: "Ironwood",
    rarity: "Rare",
    icon: "\u{1FAB5}",
    passive: "+3 armor. Thorns 1.",
    active: "Shield of 6 + 25% AD. Thorns +2 for 4s.",
    stats: { armor: 3, thorns: 1 },
    plant: { active: { kind: "shield", base: 6, ad: 0.25, thorns: { amount: 2, duration: 4 } } }
  },
  {
    id: "snarevine",
    name: "Snarevine",
    rarity: "Rare",
    icon: "\u{1F33F}",
    passive: "Leechvine lasts 0.5s longer.",
    active: "Roots the enemy for 1s.",
    plant: { pullBonus: 0.5, active: { kind: "root", duration: 1 } }
  },
  {
    id: "bloodrose",
    name: "Bloodrose",
    rarity: "Epic",
    icon: "\u{1F339}",
    passive: "+3 AD. +10% AD.",
    active: "Petal beam for 12 + 35% AD physical damage. Heals half the damage dealt.",
    stats: { ad: 3 },
    plant: { adPct: 0.1, active: { kind: "beam", base: 12, ad: 0.35, heal: 0.5 } }
  },
  {
    id: "elderoak",
    name: "Elderoak",
    rarity: "Epic",
    icon: "\u{1F332}",
    passive: "+32 HP.",
    active: "Shield of 6% max HP. Ends any stun on you.",
    stats: { hp: 32 },
    plant: { active: { kind: "shield", base: 0, ad: 0, maxHp: 0.06, cleanse: true } }
  },
  {
    id: "mirror_orchid",
    name: "Mirror Orchid",
    rarity: "Epic",
    icon: "\u{1FAB7}",
    passive: "Plants next to it have 30% stronger passives.",
    active: "Plants next to it fire again.",
    plant: { boostAdjacent: 0.3, active: { kind: "echo", scope: "adjacent" } }
  },
  // Roger's design (Dec 8): cheaper Photosynthesis, and it copies the plants in the cells right above and right below it.
  {
    id: "worldtree",
    name: "Worldtree Sapling",
    rarity: "Legendary",
    icon: "\u{1F334}",
    passive: "Photosynthesis needs 20% less charge. Unique.",
    active: "The plants directly above and directly below it fire again.",
    plant: { ultDiscount: 0.2, active: { kind: "echo", scope: "column" } }
  }
];
var seedId = (plantId) => `${plantId}_seed`;
var sproutId = (plantId) => `${plantId}_sprout`;
var PLANT_ITEMS = PLANTS.flatMap((p) => {
  const base = { kind: "item", rarity: p.rarity, w: 1, h: 1, tags: ["Trinket"], champion: SEED_CHAMPION, price: SEED_PRICE[p.rarity], family: p.id };
  return [
    {
      ...base,
      id: seedId(p.id),
      name: `${p.name} Seed`,
      icon: "\u{1F330}",
      seed: true,
      growsInto: sproutId(p.id),
      desc: `Grows into ${p.name} after ${GROW_FIGHTS} fights in your bag. Does nothing until then.
${p.name}: ${p.passive}
Photosynthesis: ${p.active}`
    },
    {
      ...base,
      id: sproutId(p.id),
      name: `${p.name} Sprout`,
      icon: "\u{1F331}",
      growsInto: p.id,
      desc: `Grows into ${p.name} after 1 more fight in your bag. Does nothing until then.
${p.name}: ${p.passive}
Photosynthesis: ${p.active}`
    },
    { ...base, id: p.id, name: p.name, icon: p.icon, desc: `${p.passive}
Photosynthesis: ${p.active}`, ...p.stats ? { stats: p.stats } : {}, plant: p.plant }
  ];
});

// src/data/seasonItems.ts
var WOUND_S = 3;
var SEASON_ITEMS = [
  // ---- Season 1 blues (white + white) ----
  {
    kind: "item",
    id: "withering_charm",
    name: "Withering Charm",
    rarity: "Rare",
    w: 1,
    h: 3,
    tags: ["Trinket"],
    icon: "\u{1F940}",
    season: 1,
    desc: "+30 HP. Your damage Wounds: enemy heals 25% less for 3s. Unique.",
    stats: { hp: 30 },
    wound: { pct: 0.25, on: "damage", duration: WOUND_S }
  },
  {
    kind: "item",
    id: "twinward_guard",
    name: "Twinward Guard",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F6E1}\uFE0F",
    season: 1,
    desc: "+14 armor. +26 MR. Stuns, roots, taunts and slows on you are 20% shorter. Unique.",
    stats: { armor: 14, mr: 26 },
    tenacity: 0.2
  },
  {
    kind: "item",
    id: "honed_shortsword",
    name: "Honed Shortsword",
    rarity: "Rare",
    w: 1,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F5E1}\uFE0F",
    season: 1,
    desc: "+10 AD. Ignore 12% armor. Unique.",
    stats: { ad: 10 },
    armorPen: 0.12
  },
  {
    kind: "item",
    id: "voidglass_shard",
    name: "Voidglass Shard",
    rarity: "Rare",
    w: 1,
    h: 3,
    tags: ["Gem", "Magic"],
    icon: "\u{1F52E}",
    season: 1,
    desc: "+16 AP. Ignore 12% MR.",
    stats: { ap: 16 },
    magicPen: 0.12
  },
  {
    kind: "item",
    id: "spellstring_bow",
    name: "Spellstring Bow",
    rarity: "Rare",
    w: 1,
    h: 3,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F3F9}",
    season: 1,
    desc: "+10% attack speed. +10 start mana. +2 mana regen. After a skill, your next autoattack deals 10 + 40% AD more. Unique.",
    stats: { as: 0.1, mana: 10, manaRegen: 2 },
    spellstrike: { base: 10, ad: 0.4, cooldown: 1.5 }
  },
  // ---- Season 1 purples (blue + blue) ----
  {
    kind: "item",
    id: "gravetoll_cleaver",
    name: "Gravetoll Cleaver",
    rarity: "Epic",
    w: 3,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1FA93}",
    season: 1,
    desc: "+24 AD. +30% attack speed. +45 HP. Autoattacks Wound: enemy heals 40% less for 3s. Unique.",
    stats: { ad: 24, as: 0.3, hp: 45 },
    wound: { pct: 0.4, on: "auto", duration: WOUND_S }
  },
  {
    kind: "item",
    id: "witherbloom_censer",
    name: "Witherbloom Censer",
    rarity: "Epic",
    w: 3,
    h: 5,
    tags: ["Magic"],
    icon: "\u{1F3FA}",
    season: 1,
    desc: "+40 AP. +80 HP. Skills and Ult Wound: enemy heals 40% less for 3s. Unique.",
    stats: { ap: 40, hp: 80 },
    wound: { pct: 0.4, on: "skill", duration: WOUND_S }
  },
  {
    kind: "item",
    id: "briarwound_plate",
    name: "Briarwound Plate",
    rarity: "Epic",
    w: 3,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F339}",
    season: 1,
    desc: "+45 armor. +40 HP. Thorns 3. Enemies that damage you are Wounded: they heal 40% less for 3s. Unique.",
    stats: { armor: 45, hp: 40, thorns: 3 },
    wound: { pct: 0.4, on: "struck", duration: WOUND_S }
  },
  {
    kind: "item",
    id: "paragon_bulwark",
    name: "Paragon Bulwark",
    rarity: "Epic",
    w: 3,
    h: 4,
    tags: ["Armor"],
    icon: "\u{1F6E1}\uFE0F",
    season: 1,
    desc: "+55 armor. +32 MR. Stuns, roots, taunts and slows on you are 35% shorter. Unique.",
    stats: { armor: 55, mr: 32 },
    tenacity: 0.35
  },
  // Second paths for the Season 1 blues (Roger, Dec 14): each new blue builds two purples, and War Hammer, Leech Blade and Wraith Cowl gain one.
  {
    kind: "item",
    id: "warlords_gauntlet",
    name: "Warlord's Gauntlet",
    rarity: "Epic",
    w: 3,
    h: 3,
    tags: ["Armor", "Weapon"],
    icon: "\u{1F94A}",
    season: 1,
    desc: "+16 AD. +50 HP. +20 armor. +20 MR. Stuns, roots, taunts and slows on you are 30% shorter. Unique.",
    stats: { ad: 16, hp: 50, armor: 20, mr: 20 },
    tenacity: 0.3
  },
  {
    kind: "item",
    id: "platesplitter_saber",
    name: "Platesplitter Saber",
    rarity: "Epic",
    w: 3,
    h: 5,
    tags: ["Weapon"],
    icon: "\u{1F5E1}\uFE0F",
    season: 1,
    desc: "+26 AD. +45 HP. Ignore 22% armor. Melee autoattacks stun 0.2s, once per second. Unique.",
    stats: { ad: 26, hp: 45 },
    armorPen: 0.22,
    crushingBlow: { maxHpPct: 0, stun: 0.2, cooldown: 1 }
  },
  {
    kind: "item",
    id: "voidward_shroud",
    name: "Voidward Shroud",
    rarity: "Epic",
    w: 3,
    h: 3,
    tags: ["Armor", "Magic"],
    icon: "\u{1F9E5}",
    season: 1,
    desc: "+30 AP. +40 MR. +25 HP. +12 haste. Ignore 15% MR.",
    stats: { ap: 30, mr: 40, hp: 25, haste: 12 },
    magicPen: 0.15
  },
  {
    kind: "item",
    id: "keenstring_shortbow",
    name: "Keenstring Shortbow",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1F3F9}",
    season: 1,
    desc: "+16 AD. +40% attack speed. Ignore 25% armor. Unique.",
    stats: { ad: 16, as: 0.4 },
    armorPen: 0.25
  },
  {
    kind: "item",
    id: "voidscript_grimoire",
    name: "Voidscript Grimoire",
    rarity: "Epic",
    w: 3,
    h: 3,
    tags: ["Magic"],
    icon: "\u{1F4D5}",
    season: 1,
    desc: "+45 AP. +15 start mana. +2 mana regen. Ignore 22% MR.",
    stats: { ap: 45, mana: 15, manaRegen: 2 },
    magicPen: 0.22
  },
  // The first three-part item (Roger, Dec 23): Spellstring Bow + Twinblades + War Hammer.
  {
    kind: "item",
    id: "threefold_warblade",
    name: "Threefold Warblade",
    rarity: "Epic",
    w: 3,
    h: 5,
    tags: ["Weapon"],
    icon: "\u{1F531}",
    season: 1,
    desc: "+25 AD. +40% attack speed. +45 HP. +10 start mana. +2 mana regen. After a skill, your next autoattack deals 15 + 100% AD more. Unique.",
    stats: { ad: 25, as: 0.4, hp: 45, mana: 10, manaRegen: 2 },
    spellstrike: { base: 15, ad: 1, cooldown: 1.5 }
  },
  // ---- Season 2 blues ----
  {
    kind: "item",
    id: "spellbreaker_shortblade",
    name: "Spellbreaker Shortblade",
    rarity: "Rare",
    w: 1,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1F5E1}\uFE0F",
    season: 2,
    desc: "+8 AD. +28 MR.",
    stats: { ad: 8, mr: 28 }
  },
  {
    kind: "item",
    id: "battle_hymnal",
    name: "Battle Hymnal",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Trinket"],
    icon: "\u{1F4EF}",
    season: 2,
    desc: "+15% attack speed. +10 start mana. +2 mana regen.",
    stats: { as: 0.15, mana: 10, manaRegen: 2 }
  },
  // ---- Season 2 purples ----
  {
    kind: "item",
    id: "magebane_edge",
    name: "Magebane Edge",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u2694\uFE0F",
    season: 2,
    desc: "+30 AD. +35 MR. At 30% HP: gain a 60 shield, once. Unique.",
    stats: { ad: 30, mr: 35 },
    lowHpShield: { threshold: 0.3, amount: 60 }
  },
  {
    kind: "item",
    id: "dullward_aegis",
    name: "Dullward Aegis",
    rarity: "Epic",
    w: 4,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F6E1}\uFE0F",
    season: 2,
    desc: "+30 armor. +30 MR. +30 HP. +2.5 HP regen. Enemy crits deal 25% less to you. Unique.",
    stats: { armor: 30, mr: 30, hp: 30, regen: 2.5 },
    critResist: 0.25
  },
  {
    kind: "item",
    id: "warchanters_glaive",
    name: "Warchanter's Glaive",
    rarity: "Epic",
    w: 2,
    h: 6,
    tags: ["Weapon"],
    icon: "\u{1F531}",
    season: 2,
    desc: "+14 AD. +40% attack speed. +20 start mana. +2 mana regen. Autoattacks give 2 mana.",
    stats: { ad: 14, as: 0.4, mana: 20, manaRegen: 2 },
    manaOnHit: 2
  }
];
var SEASON_SHAPES = {
  gravetoll_cleaver: ["###", ".##", ".#.", ".#."],
  // cleaver: square head with a beak on its top left (Roger), haft below
  witherbloom_censer: [".#.", ".#.", ".#.", "###", ".#."],
  // censer hanging on a long chain
  briarwound_plate: ["###", "###", ".#."],
  // breastplate
  paragon_bulwark: ["###", "###", ".#.", ".#."],
  // kite shield
  warlords_gauntlet: ["##.", "###", "###"],
  // armored fist, thumb side short
  platesplitter_saber: ["..#", ".##", ".#.", "##.", "#.."],
  // curved saber, tip up
  voidward_shroud: ["###", "###", "#.#"],
  // cloak, split at the hem
  threefold_warblade: ["#.#", "###", ".#.", ".#.", ".#."],
  // three blades on one long grip, the middle one shorter
  keenstring_shortbow: ["##", "##", "#.", "##"],
  // bow: grip on the left, limbs curling right, string showing up top
  voidscript_grimoire: ["###", "###", "#.."],
  // closed book with a ribbon hanging from its spine
  dullward_aegis: [".##.", "####", ".##."],
  // round shield
  warchanters_glaive: [".#", "##", "##", "#.", "#.", "#."]
  // glaive: blade over a long shaft
};
var SEASON_SHAPE_CELLS = {
  gravetoll_cleaver: 7,
  witherbloom_censer: 7,
  briarwound_plate: 7,
  paragon_bulwark: 8,
  warlords_gauntlet: 8,
  platesplitter_saber: 7,
  voidward_shroud: 8,
  threefold_warblade: 8,
  keenstring_shortbow: 7,
  voidscript_grimoire: 7,
  dullward_aegis: 8,
  warchanters_glaive: 8
};
var SEASON_RECIPES = [
  // Season 1
  { a: "leech_fang", b: "garnet_shard", result: "withering_charm" },
  { a: "warded_bracer", b: "null_mantle", result: "twinward_guard" },
  { a: "whetstone", b: "wooden_sword", result: "honed_shortsword" },
  { a: "dark_shard", b: "sparkcaster_wand", result: "voidglass_shard" },
  { a: "withering_charm", b: "twinquiver", result: "gravetoll_cleaver" },
  { a: "withering_charm", b: "wailing_mask", result: "witherbloom_censer" },
  { a: "withering_charm", b: "spiked_shield", result: "briarwound_plate" },
  { a: "twinward_guard", b: "chain_hauberk", result: "paragon_bulwark" },
  { a: "twinward_guard", b: "war_hammer", result: "warlords_gauntlet" },
  { a: "honed_shortsword", b: "war_hammer", result: "platesplitter_saber" },
  { a: "voidglass_shard", b: "wraith_cowl", result: "voidward_shroud" },
  // Wound and penetration never share a recipe (Roger, Dec 14)
  { a: "honed_shortsword", b: "hunters_recurve", result: "keenstring_shortbow" },
  { a: "voidglass_shard", b: "runic_codex", result: "voidscript_grimoire" },
  // Spellstring Bow (Roger, Dec 23). In Season 1 Echoing Lantern builds from it instead of Runic Codex.
  { a: "primer_tome", b: "recurve_bow", result: "spellstring_bow" },
  { a: "spellstring_bow", b: "wraith_cowl", result: "echoing_lantern" },
  { a: "spellstring_bow", b: "twinquiver", c: "war_hammer", result: "threefold_warblade" },
  // Season 2
  { a: "wooden_sword", b: "null_mantle", result: "spellbreaker_shortblade" },
  { a: "primer_tome", b: "quill_dagger", result: "battle_hymnal" },
  { a: "spellbreaker_shortblade", b: "ga_sword", result: "magebane_edge" },
  { a: "twinward_guard", b: "troll_hide", result: "dullward_aegis" },
  { a: "battle_hymnal", b: "twinquiver", result: "warchanters_glaive" }
];

// src/data/itemSeasons.ts
var ITEM_SEASONS = [
  {
    id: 1,
    name: "Mend and Sever",
    theme: "Healing and its counters: Wound items cut enemy healing, and new defenses shorten stuns, roots, taunts and slows.",
    cosmeticTheme: "Emberforged",
    itemsIn: [
      "withering_charm",
      "twinward_guard",
      "honed_shortsword",
      "voidglass_shard",
      "gravetoll_cleaver",
      "witherbloom_censer",
      "briarwound_plate",
      "paragon_bulwark",
      // second paths for the new blues (Roger, Dec 14)
      "warlords_gauntlet",
      "platesplitter_saber",
      "voidward_shroud",
      // penetration purples kept apart from the Wound line (Roger, Dec 14)
      "keenstring_shortbow",
      "voidscript_grimoire",
      // tome + bow blue (Roger, Dec 23)
      "spellstring_bow",
      "threefold_warblade"
    ],
    // Draft, to be checked against pick and win rates before the season ships. Picked so that every blue that builds
    // a purple still builds at least two while this season is on, leaning on Big Staff routes (5 -> 3); H.A. Sword
    // keeps 3 (Roger). It is 8 out for 13 in, so Season 1 grows the pool by 5 unless Roger picks more to rotate out.
    itemsOut: [
      "stillstone_hourglass",
      "wardveil_scepter",
      "sorrowveil",
      // Echoing Lantern stays: it now builds from Spellstring Bow (Roger, Dec 23)
      "titans_girdle",
      "bramble_mail",
      "specter_waltz",
      "galeshot_longbow"
      // Leviathan Slayer (H.A. Sword + Hunter's Recurve)
      // Crimson Drinker stays in (Roger, Dec 14): H.A. Sword keeps 3 routes.
    ]
  },
  {
    id: 2,
    name: "Spell and Steel",
    theme: "Fighters against casters: attack damage with magic resist, crit defense and mana for attackers.",
    cosmeticTheme: "To be picked",
    itemsIn: ["spellbreaker_shortblade", "battle_hymnal", "magebane_edge", "dullward_aegis", "warchanters_glaive"],
    itemsOut: []
    // not picked yet
  }
];
var LIVE_ITEM_SEASON = 0;
var previewSeason = () => {
  const env = define_import_meta_env_default?.VITE_SEASON ?? globalThis.process?.env?.VITE_SEASON;
  let raw = env;
  try {
    if (typeof location !== "undefined") raw = new URLSearchParams(location.search).get("season") ?? raw;
  } catch {
  }
  const n = raw == null || raw === "" ? NaN : Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= ITEM_SEASONS.length ? n : null;
};
var ACTIVE_ITEM_SEASON = previewSeason() ?? LIVE_ITEM_SEASON;
var itemSeasonDef = (id = ACTIVE_ITEM_SEASON) => ITEM_SEASONS.find((s) => s.id === id);
var seasonReached = (season2, active = ACTIVE_ITEM_SEASON) => !season2 || season2 <= active;
var isVaulted = (id, active = ACTIVE_ITEM_SEASON) => !!itemSeasonDef(active)?.itemsOut.includes(id);

// src/data/items.ts
var BASE_ITEMS = [
  // Neutral
  {
    kind: "item",
    id: "wooden_sword",
    name: "Wooden Sword",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Weapon"],
    icon: "\u{1F5E1}\uFE0F",
    desc: "+8 AD.",
    stats: { ad: 8 }
  },
  {
    kind: "item",
    id: "iron_plate",
    name: "Iron Plate",
    rarity: "Common",
    w: 2,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F529}",
    desc: "+25 armor.",
    stats: { armor: 25 }
  },
  {
    kind: "item",
    id: "health_potion",
    name: "Healing Draught",
    rarity: "Common",
    w: 1,
    h: 1,
    tags: ["Potion"],
    icon: "\u{1F9EA}",
    desc: "At 30% HP: heal 45 once. Used up after the fight.",
    lowHpHeal: { threshold: 0.3, amount: 45 }
  },
  {
    kind: "item",
    id: "apple",
    name: "Apple",
    rarity: "Common",
    w: 1,
    h: 1,
    tags: ["Food"],
    icon: "\u{1F34E}",
    desc: "+2 HP regen. Used up after the fight.",
    stats: { regen: 2 }
  },
  {
    kind: "item",
    id: "whetstone",
    name: "Whetstone",
    rarity: "Common",
    w: 1,
    h: 1,
    tags: ["Trinket"],
    icon: "\u{1FAA8}",
    price: 6,
    desc: "+3 AD per adjacent Weapon.",
    adjWeaponAd: 3,
    synergy: { needs: "weapon", max: 4 }
  },
  {
    kind: "item",
    id: "stamina_tonic",
    name: "Stamina Tonic",
    rarity: "Common",
    w: 1,
    h: 1,
    tags: ["Potion"],
    icon: "\u{1F964}",
    desc: "+25 start mana. +50% attack speed for the first 10s. Used up after the fight. Unique.",
    stats: { mana: 25 },
    haste: { as: 0.5, duration: 10 }
  },
  {
    kind: "item",
    id: "lucky_coin",
    name: "Lucky Coin",
    rarity: "Rare",
    w: 1,
    h: 1,
    tags: ["Trinket"],
    icon: "\u{1FA99}",
    price: 5,
    sell: 3,
    desc: "+1 gold per round. +5% crit.",
    goldPerRound: 1,
    stats: { crit: 0.05 }
  },
  // Health
  {
    kind: "item",
    id: "garnet_shard",
    name: "Garnet Shard",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Gem"],
    icon: "\u2764\uFE0F",
    desc: "+28 HP. Pebble: +1 Growth at the start.",
    stats: { hp: 28 },
    startGrowth: 1
  },
  {
    kind: "item",
    id: "ogre_sash",
    name: "Ogre's Sash",
    rarity: "Rare",
    w: 1,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F380}",
    desc: "+55 HP.",
    stats: { hp: 55 }
  },
  // Brakka's items
  {
    kind: "item",
    id: "spiked_shield",
    name: "Spiked Shield",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F335}",
    desc: "+25 armor. Thorns 2: attackers take 2 damage.",
    stats: { armor: 25, thorns: 2 }
  },
  {
    kind: "item",
    id: "troll_hide",
    name: "Troll Hide",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F9CC}",
    desc: "+20 HP. +2.5 HP regen.",
    stats: { regen: 2.5, hp: 20 }
  },
  {
    kind: "item",
    id: "war_hammer",
    name: "War Hammer",
    rarity: "Rare",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F528}",
    desc: "+8 AD. +28 HP. Melee autoattacks stun 0.2s, once per second. Unique.",
    stats: { ad: 8, hp: 28 },
    crushingBlow: { maxHpPct: 0, stun: 0.2, cooldown: 1 }
  },
  {
    kind: "item",
    id: "bramble_mail",
    name: "Thornweave Mail",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F940}",
    desc: "+67 armor. Thorns 4: attackers take 4 damage.",
    stats: { armor: 67, thorns: 4 }
  },
  {
    kind: "item",
    id: "titans_girdle",
    name: "Titan's Girdle",
    rarity: "Epic",
    w: 1,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F397}\uFE0F",
    desc: "+25 armor. +20 HP. +3 HP regen. Thorns 2. Adjacent Armor items: +5% armor and MR.",
    stats: { armor: 25, regen: 3, thorns: 2, hp: 20 },
    adjArmorPct: 0.05,
    synergy: { needs: "armor", max: 4 }
  },
  {
    kind: "item",
    id: "berserkers_heart",
    name: "Berserker's Heart",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Gem", "Armor"],
    icon: "\u2764\uFE0F\u200D\u{1F525}",
    champion: "brakka",
    desc: "+15 armor. +10 MR. Ironclad Challenge: Berserk for 4s, trading half your armor and MR for attack speed. Unique.",
    stats: { armor: 15, mr: 10 },
    berserk: { share: 0.5, asPer: 75e-4, duration: 4 }
  },
  // Legendaries (shop only, from round 9, one per champion): each bends its champion's kit. Plain 2x3 rectangles, balanced for 6 cells (Roger).
  {
    kind: "item",
    id: "starcallers_galaxy",
    name: "Starcaller's Galaxy",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Magic"],
    icon: "\u{1FA90}",
    champion: "lyra",
    desc: "+40 AP. +10 haste. Starfall becomes 10 orbiting stars for 20s. The stars creep toward the enemy. Unique.",
    stats: { ap: 40, haste: 10 },
    starTrap: { stars: 10, ring: 160, starR: 26, revs: 0.5, duration: 20, startCharge: 0, creep: 30 }
  },
  {
    kind: "item",
    id: "worldspine_core",
    name: "Worldspine Core",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Gem", "Armor"],
    icon: "\u{1F30B}",
    champion: "pebble",
    desc: "+40 HP. +10 armor. +10 MR. Landslide drops 3 boulders. Boulders never break. Unique.",
    stats: { hp: 40, armor: 10, mr: 10 },
    ultRocks: 3,
    rockBuff: { base: 1, maxHp: 0.03 }
  },
  {
    kind: "item",
    id: "trappers_snarebow",
    name: "Trapper's Snarebow",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F985}",
    champion: "wren",
    desc: "+18 AD. +30% attack speed. Volley drops a trap that roots 1.25s. A snare readies a free Piercing Arrow with +50% damage. Unique.",
    stats: { ad: 18, as: 0.3 },
    snareTrap: { radius: 72, root: 1.25, duration: 10, qBonus: 0.5 }
  },
  {
    kind: "item",
    id: "nightfall_kris",
    name: "Nightfall Kris",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F318}",
    champion: "kesh",
    desc: "+15 AP. +10% crit. Veil Flurry resets your skills and readies a free Shadowstep. Unique.",
    stats: { ap: 15, crit: 0.1 },
    ultResetSkill: 0
  },
  {
    kind: "item",
    id: "hundredfold_scabbard",
    name: "Hundredfold Scabbard",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F5E1}\uFE0F",
    champion: "varro",
    desc: "+20 AD. +15% attack speed. Up to 12 blades. My Best Weapon drops 2 more. Unique.",
    stats: { ad: 20, as: 0.15 },
    bladeSheath: { max: 12, swing: 2, slash: 4 }
  },
  {
    kind: "item",
    id: "blast_powder_barrel",
    name: "Blast Powder Barrel",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Magic"],
    icon: "\u{1F9E8}",
    champion: "fizzwick",
    desc: "+30 AP. +10 haste. Big Boom's new mines roll around and blast the enemy away. Unique.",
    stats: { ap: 30, haste: 10 },
    bouncingMines: { speed: 220, knock: { speed: 500, duration: 0.7 } }
  },
  {
    kind: "item",
    id: "doomsday_array",
    name: "Doomsday Array",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Magic"],
    icon: "\u{1F4E1}",
    champion: "hektor",
    desc: "+30 AP. +10 haste. Orbital Laser strikes instantly. Unique.",
    stats: { ap: 30, haste: 10 },
    instantOrbital: true
  },
  {
    kind: "item",
    id: "emberheart_crest",
    name: "Emberwing Crest",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Magic"],
    icon: "\u{1F432}",
    champion: "searra",
    desc: "+30 AP. +10 haste. When Dragonborn pins the enemy, Searra casts a free Fury Wing. Unique.",
    stats: { ap: 30, haste: 10 },
    pinCleave: true
  },
  {
    kind: "item",
    id: "followup_cadence",
    name: "Followup Cadence",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F6F9}",
    champion: "rex",
    desc: "+18 AD. +20% attack speed. After each ability, your next basic attack deals double damage. Unique.",
    stats: { ad: 18, as: 0.2 },
    pitchAmp: 2
  },
  {
    kind: "item",
    id: "golden_circlet",
    name: "Golden Circlet",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Gem", "Armor"],
    icon: "\u{1F451}",
    champion: "sage",
    desc: "+25 HP. +10 armor. Thousand Hairs clones stay until popped. Up to 5 clones. Each new clone gives its Seventy-Two Changes attack speed at once. Unique.",
    stats: { hp: 25, armor: 10 },
    circlet: { maxClones: 5 }
  },
  {
    kind: "item",
    id: "spare_parts_kit",
    name: "Spare Parts Kit",
    rarity: "Legendary",
    w: 2,
    h: 3,
    tags: ["Magic"],
    icon: "\u{1F9F0}",
    champion: "tilly",
    desc: "+40 AP. +10 haste. Overwind breaks Bolt into 5 parts. Each part Tilly picks up gives 20 mana. Overwind also gives Tilly Fetch!'s shield. Unique.",
    stats: { ap: 40, haste: 10 },
    spareParts: { parts: 5, mana: 20, shield: true }
  },
  // Big bases (2x4)
  {
    kind: "item",
    id: "ga_sword",
    name: "H.A. Sword",
    rarity: "Rare",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u2694\uFE0F",
    price: 7,
    desc: "+20 AD.",
    stats: { ad: 20 }
  },
  {
    kind: "item",
    id: "big_staff",
    name: "Unnecessarily Big Staff",
    rarity: "Rare",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic"],
    icon: "\u{1FA84}",
    price: 7,
    desc: "+50 AP.",
    stats: { ap: 50 }
  },
  // Components
  {
    kind: "item",
    id: "agility_cloak",
    name: "Nimble Cloak",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Trinket"],
    icon: "\u{1F9E5}",
    desc: "+12% crit.",
    stats: { crit: 0.12 }
  },
  {
    kind: "item",
    id: "leech_fang",
    name: "Leech Fang",
    rarity: "Common",
    w: 1,
    h: 1,
    tags: ["Trinket"],
    icon: "\u{1F9B7}",
    desc: "+3% lifesteal per adjacent Weapon. Autoattacks only.",
    adjWeaponLifesteal: 0.03,
    synergy: { needs: "weapon", max: 4 }
  },
  {
    kind: "item",
    id: "recurve_bow",
    name: "Hornbow",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Trinket"],
    icon: "\u{1F3F9}",
    desc: "+5% attack speed per adjacent Weapon.",
    adjWeaponAs: 0.05,
    synergy: { needs: "weapon", max: 4 }
  },
  {
    kind: "item",
    id: "sparkcaster_wand",
    name: "Sparkcaster Wand",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F387}",
    desc: "+15 AP.",
    stats: { ap: 15 }
  },
  {
    kind: "item",
    id: "warded_bracer",
    name: "Warded Bracer",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F9E4}",
    desc: "+13 armor.",
    stats: { armor: 13 }
  },
  {
    kind: "item",
    id: "dark_shard",
    name: "Dark Shard",
    rarity: "Common",
    w: 1,
    h: 1,
    tags: ["Gem"],
    icon: "\u{1F52E}",
    price: 6,
    desc: "+5 AP per adjacent Magic item.",
    adjMagicAp: 5,
    synergy: { needs: "magic", max: 4 }
  },
  {
    kind: "item",
    id: "primer_tome",
    name: "Primer Tome",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Magic"],
    icon: "\u{1F4D8}",
    desc: "+8 AP. +10 start mana. +2 mana regen.",
    stats: { ap: 8, mana: 10, manaRegen: 2 }
  },
  {
    kind: "item",
    id: "wailing_mask",
    name: "Wailing Mask",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Magic"],
    icon: "\u{1F3AD}",
    desc: "+18 AP. +40 HP.",
    stats: { ap: 18, hp: 40 }
  },
  {
    kind: "item",
    id: "runic_codex",
    name: "Runic Codex",
    rarity: "Rare",
    w: 4,
    h: 1,
    tags: ["Magic"],
    icon: "\u{1F4D6}",
    desc: "+33 AP. +15 start mana. +2 mana regen.",
    stats: { ap: 33, mana: 15, manaRegen: 2 }
  },
  {
    kind: "item",
    id: "leech_blade",
    name: "Leech Blade",
    rarity: "Rare",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1FA78}",
    desc: "+13 AD. +11% lifesteal, autoattacks only.",
    stats: { ad: 13, lifesteal: 0.11 }
  },
  {
    kind: "item",
    id: "hunters_recurve",
    name: "Hunter's Recurve",
    rarity: "Rare",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F3F9}",
    desc: "+5 AD. +35% attack speed.",
    stats: { ad: 5, as: 0.35 }
  },
  {
    kind: "item",
    id: "chain_hauberk",
    name: "Chain Hauberk",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Armor"],
    icon: "\u26D3\uFE0F",
    desc: "+42 armor.",
    stats: { armor: 42 }
  },
  // Finished 2x4 items
  {
    kind: "item",
    id: "boundless_edge",
    name: "Boundless Edge",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1F52A}",
    price: 12,
    desc: "+20 AD. +25% crit. +20% attack speed. Skills and Ult can crit. Unique.",
    stats: { ad: 20, crit: 0.25, as: 0.2 },
    skillCrit: true
  },
  {
    kind: "item",
    id: "crimson_drinker",
    name: "Crimson Drinker",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1FA78}",
    price: 12,
    desc: "+33 AD. +16% lifesteal, autoattacks only. Overheal becomes a shield, up to 60. Unique.",
    stats: { ad: 33, lifesteal: 0.16 },
    overhealShieldCap: 60
  },
  {
    kind: "item",
    id: "angels_bargain",
    name: "Angel's Bargain",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1F47C}",
    price: 12,
    desc: "+20 AD. +15 armor. Revive once at 30% HP. Unique.",
    stats: { ad: 20, armor: 15 },
    revive: { hpPct: 0.3 }
  },
  {
    kind: "item",
    id: "galeshot_longbow",
    name: "Leviathan Slayer",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1F3AF}",
    price: 12,
    desc: "+25 AD. +40% attack speed. Ignore 30% armor. Unique.",
    stats: { ad: 25, as: 0.4 },
    armorPen: 0.3
  },
  {
    kind: "item",
    id: "wizards_overhat",
    name: "Wizard's Overhat",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F3A9}",
    price: 12,
    desc: "+70 AP. +25% magic damage. Unique.",
    stats: { ap: 70 },
    magicAmp: 0.25,
    unique: true
  },
  {
    kind: "item",
    id: "stillstone_hourglass",
    name: "Stillstone Hourglass",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic", "Armor"],
    icon: "\u23F3",
    price: 12,
    desc: "+60 AP. +42 armor. At 35% HP: invulnerable for 2s, once. Unique.",
    stats: { ap: 60, armor: 42 },
    stasis: { threshold: 0.35, duration: 2 }
  },
  {
    kind: "item",
    id: "gloomfire_staff",
    name: "Gloomfire Staff",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F525}",
    price: 12,
    desc: "+60 AP. +40 HP. +40% magic damage to enemies below 50% HP. Unique.",
    stats: { ap: 60, hp: 40 },
    executeMagic: { threshold: 0.5, bonus: 0.4 }
  },
  {
    kind: "item",
    id: "echoing_lantern",
    name: "Echoing Lantern",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F3EE}",
    price: 12,
    desc: "+30 AP. +20 MR. +25 HP. +15 haste. +15 start mana. +2 mana regen. Skills fire an echo bolt. Unique.",
    stats: { ap: 30, manaRegen: 2, haste: 15, mana: 15, mr: 20, hp: 25 },
    skillEcho: { base: 6, ap: 0.05 }
  },
  {
    kind: "item",
    id: "sorrowveil",
    name: "Sorrowveil",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F47A}",
    price: 12,
    desc: "+25 AP. +95 HP. Skills burn 2% max HP per second for 3s. Unique.",
    stats: { ap: 25, hp: 95 },
    skillBurn: { pctMaxHp: 0.02, duration: 3 }
  },
  {
    kind: "item",
    id: "hollowvoid_rod",
    name: "Hollowvoid Rod",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F573}\uFE0F",
    price: 12,
    desc: "+55 AP. +40 HP. +15 start mana. +2 mana regen. Ignore 45% MR.",
    stats: { ap: 55, manaRegen: 2, mana: 15, hp: 40 },
    magicPen: 0.45
  },
  {
    kind: "item",
    id: "wardveil_scepter",
    name: "Wardveil Scepter",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic", "Armor"],
    icon: "\u{1FAE7}",
    price: 12,
    desc: "+50 AP. +38 MR. +16 haste. Blocks an enemy skill every 12s. Unique.",
    stats: { ap: 50, mr: 38, haste: 16 },
    spellShield: { cooldown: 12 }
  },
  {
    kind: "item",
    id: "boundless_orb",
    name: "Boundless Orb",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon", "Magic"],
    icon: "\u{1F311}",
    price: 12,
    desc: "+60 AP. +30% crit. Skills and Ult can crit. Unique.",
    stats: { ap: 60, crit: 0.3 },
    skillCrit: true
  },
  // Mage crit damage (Roger, Dec 1): the spell-side Specter Waltz. Zephyr Blade + Rimeguard Buckler (Rimeguard's second path).
  {
    kind: "item",
    id: "frostwaltz_fan",
    name: "Frostwaltz Fan",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Magic"],
    icon: "\u{1FAAD}",
    desc: "+20 AP. +30% crit. +16 haste. +30 armor. Only skills and Ult crit, for 1.5x, or 2x with a Boundless item. Unique.",
    stats: { ap: 20, crit: 0.3, haste: 16, armor: 30 },
    skillCrit: true,
    skillCritMult: 2,
    skillCritMultAlone: 1.5,
    critToSkills: true
  },
  // Magic resist
  {
    kind: "item",
    id: "glimmer_mote",
    name: "Glimmering Mote",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Trinket"],
    icon: "\u{1F4A0}",
    desc: "+12 haste.",
    stats: { haste: 12 }
  },
  {
    kind: "item",
    id: "rimeguard_buckler",
    name: "Rimeguard Buckler",
    rarity: "Rare",
    w: 2,
    h: 3,
    tags: ["Armor"],
    icon: "\u2744\uFE0F",
    desc: "+30 armor. +14 haste.",
    stats: { armor: 30, haste: 14 }
  },
  {
    kind: "item",
    id: "frostcore_aegis",
    name: "Frostcore Aegis",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F9CA}",
    desc: "+55 armor. +20 haste. +20 start mana. Thorns 2. Enemy attacks 15% slower.",
    stats: { armor: 55, haste: 20, mana: 20, thorns: 2 },
    chillAura: 0.15
  },
  {
    kind: "item",
    id: "null_mantle",
    name: "Hexward Scarf",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F9E3}",
    desc: "+25 MR.",
    stats: { mr: 25 }
  },
  {
    kind: "item",
    id: "warding_cloak",
    name: "Warding Cloak",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F9FF}",
    desc: "+45 MR.",
    stats: { mr: 45 }
  },
  {
    kind: "item",
    id: "wraith_cowl",
    name: "Wraith Cowl",
    rarity: "Rare",
    w: 2,
    h: 2,
    tags: ["Armor"],
    icon: "\u{1F47B}",
    desc: "+28 MR. +25 HP. +12 haste.",
    stats: { mr: 28, hp: 25, haste: 12 }
  },
  {
    kind: "item",
    id: "spirit_mantle",
    name: "Spirit Mantle",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F32B}\uFE0F",
    desc: "+40 MR. +65 HP. +2.5 HP regen.",
    stats: { mr: 40, hp: 65, regen: 2.5 }
  },
  {
    kind: "item",
    id: "natures_bulwark",
    name: "Nature's Bulwark",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Armor"],
    icon: "\u{1F33F}",
    desc: "+85 MR. +20 armor. +25 HP. +16 haste.",
    stats: { mr: 85, armor: 20, haste: 16, hp: 25 }
  },
  // Bruiser (HP item + hammer): HP + AD, hits harder the bigger you are
  {
    kind: "item",
    id: "colossus_maul",
    name: "Colossus Maul",
    rarity: "Epic",
    w: 2,
    h: 4,
    tags: ["Weapon"],
    icon: "\u{1FA93}",
    desc: "+10 AD. +80 HP. Every 2s an autoattack deals +2% of your max HP. Melee: also stuns 0.2s. Unique.",
    stats: { ad: 10, hp: 80 },
    crushingBlow: { maxHpPct: 0.02, stun: 0.2, cooldown: 2 }
  },
  // Pebble's items: HP that feeds Growth
  // Retired Dec 7 (Roger): Sash + Troll Hide now builds Mountainheart v2. Kept for old saves and ghosts; price pinned to its old crafted price.
  {
    kind: "item",
    id: "mountainheart",
    name: "Mountainheart",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Gem", "Armor"],
    icon: "\u{1F3D4}\uFE0F",
    price: 15,
    retired: true,
    desc: "+50 HP. +2.5 HP regen. Pebble: +2 Growth at the start, +50% HP per Growth. Others: +50 HP. Unique.",
    stats: { hp: 50, regen: 2.5 },
    startGrowth: 2,
    growthHp: 0.5,
    noGrowthHp: 50
  },
  // Mountainheart v2 (Roger, Dec 7): Sash + Troll Hide builds this now, a 3x3 heart minus a corner. The original stays (retired) so old saves and ghosts keep it.
  {
    kind: "item",
    id: "mountainheart_v2",
    name: "Mountainheart",
    // shown as plain Mountainheart (Roger); id keeps v2
    rarity: "Epic",
    w: 3,
    h: 3,
    tags: ["Gem", "Armor"],
    icon: "\u{1F3D4}\uFE0F",
    desc: "+70 HP. +2.5 HP regen. Pebble: +2 Growth at the start, +50% HP per Growth. Others: +50 HP. Unique.",
    stats: { hp: 70, regen: 2.5 },
    startGrowth: 2,
    growthHp: 0.5,
    noGrowthHp: 50
  },
  // Wren's items: attack speed / crit / on-hit tree (Quill Dagger → Zephyr Blade and Twinblades → finished bows and blades)
  {
    kind: "item",
    id: "quill_dagger",
    name: "Quill Dagger",
    rarity: "Common",
    w: 1,
    h: 2,
    tags: ["Weapon"],
    icon: "\u{1FAB6}",
    desc: "+15% attack speed.",
    stats: { as: 0.15 }
  },
  {
    kind: "item",
    id: "zephyr_charm",
    name: "Zephyr Blade",
    rarity: "Rare",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F5E1}\uFE0F",
    desc: "+20% attack speed. +18% crit.",
    stats: { as: 0.2, crit: 0.18 }
  },
  {
    kind: "item",
    id: "twinquiver",
    name: "Twinblades",
    rarity: "Rare",
    w: 1,
    h: 4,
    tags: ["Weapon"],
    icon: "\u2694\uFE0F",
    desc: "+11 AD. +25% attack speed.",
    stats: { ad: 11, as: 0.25 }
  },
  {
    kind: "item",
    id: "specter_waltz",
    name: "Specter Waltz",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F483}",
    desc: "+11 AD. +50% attack speed. +25% crit. Crits deal 2x. Unique.",
    stats: { ad: 11, as: 0.5, crit: 0.25 },
    critMult: 2
  },
  {
    kind: "item",
    id: "tempest_bow",
    name: "Tempest Bow",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F32A}\uFE0F",
    desc: "+60% attack speed. +25% crit. Autoattacks fire a second arrow for 30% damage. Unique.",
    stats: { as: 0.6, crit: 0.25 },
    splitShot: 0.3
  },
  {
    kind: "item",
    id: "leviathan_slayer",
    name: "Galeshot Longbow",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F3F9}",
    desc: "+16 AD. +70% attack speed. Each autoattack: +5% attack speed, up to 10 times. Unique.",
    stats: { ad: 16, as: 0.7 },
    rampAs: { perAttack: 0.05, max: 10 }
  },
  {
    kind: "item",
    id: "fallen_kings_edge",
    name: "Fallen King's Edge",
    rarity: "Epic",
    w: 2,
    h: 3,
    tags: ["Weapon"],
    icon: "\u{1F451}",
    desc: "+24 AD. +30% attack speed. +11% lifesteal, autoattacks only. Autoattacks deal +3% of enemy current HP. Up to +50% damage vs bigger enemies.",
    stats: { ad: 24, as: 0.3, lifesteal: 0.11 },
    currentHpOnHit: 0.03,
    giantSlayer: 0.1
  },
  // Burdock's seeds, sprouts and plants (src/data/plants.ts).
  ...PLANT_ITEMS
];
var BASE_RECIPES = [
  // Blue (Rare) parts from tier-1 items
  { a: "wooden_sword", b: "quill_dagger", result: "twinquiver" },
  { a: "quill_dagger", b: "agility_cloak", result: "zephyr_charm" },
  { a: "garnet_shard", b: "wooden_sword", result: "war_hammer" },
  { a: "iron_plate", b: "glimmer_mote", result: "rimeguard_buckler" },
  { a: "null_mantle", b: "glimmer_mote", result: "wraith_cowl" },
  { a: "wooden_sword", b: "leech_fang", result: "leech_blade" },
  { a: "recurve_bow", b: "quill_dagger", result: "hunters_recurve" },
  { a: "iron_plate", b: "warded_bracer", result: "chain_hauberk" },
  { a: "sparkcaster_wand", b: "primer_tome", result: "runic_codex" },
  { a: "sparkcaster_wand", b: "garnet_shard", result: "wailing_mask" },
  // Purple (Epic) items: always two blues (Roger, Dec 1)
  { a: "ga_sword", b: "zephyr_charm", result: "boundless_edge" },
  { a: "ga_sword", b: "leech_blade", result: "crimson_drinker" },
  { a: "ga_sword", b: "chain_hauberk", result: "angels_bargain" },
  { a: "ga_sword", b: "hunters_recurve", result: "galeshot_longbow" },
  { a: "zephyr_charm", b: "twinquiver", result: "specter_waltz" },
  { a: "zephyr_charm", b: "hunters_recurve", result: "tempest_bow" },
  { a: "twinquiver", b: "hunters_recurve", result: "leviathan_slayer" },
  { a: "twinquiver", b: "leech_blade", result: "fallen_kings_edge" },
  { a: "big_staff", b: "runic_codex", result: "wizards_overhat" },
  { a: "big_staff", b: "wailing_mask", result: "gloomfire_staff" },
  { a: "big_staff", b: "chain_hauberk", result: "stillstone_hourglass" },
  { a: "big_staff", b: "wraith_cowl", result: "wardveil_scepter" },
  { a: "big_staff", b: "zephyr_charm", result: "boundless_orb" },
  { a: "zephyr_charm", b: "rimeguard_buckler", result: "frostwaltz_fan" },
  { a: "runic_codex", b: "wraith_cowl", result: "echoing_lantern" },
  { a: "runic_codex", b: "wailing_mask", result: "hollowvoid_rod" },
  { a: "wailing_mask", b: "ogre_sash", result: "sorrowveil" },
  { a: "spiked_shield", b: "chain_hauberk", result: "bramble_mail" },
  { a: "rimeguard_buckler", b: "spiked_shield", result: "frostcore_aegis" },
  { a: "spiked_shield", b: "troll_hide", result: "titans_girdle" },
  { a: "ogre_sash", b: "troll_hide", result: "mountainheart_v2" },
  // was Mountainheart until Dec 7 (Roger)
  { a: "ogre_sash", b: "war_hammer", result: "colossus_maul" },
  { a: "warding_cloak", b: "troll_hide", result: "spirit_mantle" },
  { a: "warding_cloak", b: "wraith_cowl", result: "natures_bulwark" }
];
var partsOf = (r) => r.c ? [r.a, r.b, r.c] : [r.a, r.b];
var ITEMS = [...BASE_ITEMS, ...SEASON_ITEMS].map((i) => !i.retired && (!seasonReached(i.season) || isVaulted(i.id)) ? { ...i, retired: true } : i);
var ITEM_BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
var ALL_RECIPES = [...BASE_RECIPES, ...SEASON_RECIPES];
var WORKING = ALL_RECIPES.filter((r) => [...partsOf(r), r.result].every((id) => !ITEM_BY_ID[id]?.retired));
var RECIPES = WORKING.filter((r, i) => !WORKING.some((x, j) => j > i && x.result === r.result));

// src/data/bags.ts
var BAGS2 = [
  { kind: "bag", id: "backpack", name: "Backpack", rarity: "Common", w: 4, h: 3, icon: "\u{1F392}", desc: "Your starting backpack.", price: 0, sellable: false },
  { kind: "bag", id: "rucksack", name: "Small Rucksack", rarity: "Common", w: 4, h: 2, icon: "\u{1F392}", desc: "A smaller starting bag (no longer used; kept so old saved runs still load).", price: 0, sellable: false },
  { kind: "bag", id: "pouch", name: "Pouch", rarity: "Common", w: 1, h: 2, icon: "\u{1F45D}", desc: "Adds 2 backpack cells. Place it next to your backpack.", price: 2, sellable: true },
  { kind: "bag", id: "satchel", name: "Satchel", rarity: "Common", w: 2, h: 2, icon: "\u{1F4BC}", desc: "Adds 4 backpack cells. Place it next to your backpack.", price: 4, sellable: true }
];
var BAG_BY_ID = Object.fromEntries(BAGS2.map((b) => [b.id, b]));

// src/data/shapes.ts
var SHAPES = {
  // 8 cells (were 2x4)
  boundless_edge: ["####..", "..####"],
  // long blade: two 4-cell rows offset by two (Roger)
  crimson_drinker: [".#.", ".#.", ".#.", ".#.", "###", ".#."],
  // sword with crossguard, blade up (hilt at the bottom, so My Best Weapon swings it hilt-first; Roger)
  angels_bargain: [".##.", "####", ".##."],
  // cross
  galeshot_longbow: ["#.#.#", "#####"],
  // W: three prongs (Roger: W for bows)
  wizards_overhat: [".##.", ".##.", "####"],
  // hat
  gloomfire_staff: ["#.", "##", "##", "##", ".#"],
  // crooked staff
  boundless_orb: ["###", "#.#", "###"],
  // ring: something small can sit in the hole (Roger)
  stillstone_hourglass: ["###", ".#.", ".#.", "###"],
  // hourglass
  echoing_lantern: [".#.", "###", "###", ".#."],
  // lantern
  wardveil_scepter: ["#####", "..#..", "..#..", "..#.."],
  // T
  hollowvoid_rod: ["###.", ".##.", ".###"],
  // Z
  colossus_maul: ["###", "###", ".#.", ".#."],
  // maul: big head on a short haft
  mountainheart_v2: ["##.", "###", "###"],
  // heart tilted 45°: 3x3 minus its top-right corner (Roger Dec 7)
  // 7 cells (stronger Epics, were 2x3; stats raised ~12% for the extra cell, Roger Nov 30)
  tempest_bow: ["#...#", "#####"],
  // wide bow
  fallen_kings_edge: [".#.", "###", ".#.", ".#.", ".#."],
  // sword with crossguard
  specter_waltz: ["###", ".#.", ".#.", ".#.", ".#."],
  // T
  frostwaltz_fan: ["#.#", "###", ".#.", ".#."],
  // open fan: two rib tips, the spread, a long handle
  frostcore_aegis: [".#.", "###", "###"],
  // pointed shield
  leviathan_slayer: ["#...", "##..", ".##.", "..##"],
  // zigzag bow (Roger Dec 1: art is a bow), symmetric (Roger: 7th cell bottom right, same stats)
  // 6 cells (were 2x3)
  natures_bulwark: ["#...", "#...", "####"],
  // L
  // 5 cells (2x3 with a gap; Roger Dec 1)
  hunters_recurve: ["##", "#.", "##"],
  // C-shaped bow
  // 4-cell L blues (Roger Dec 1)
  leech_blade: ["#.", "#.", "##"],
  // blade up, hooked hilt
  zephyr_charm: ["#.", "#.", "##"],
  // sabre up, swept guard
  // 5 cells (was 2x3; Roger Nov 30: T shape, stats nerfed a little)
  war_hammer: ["###", ".#.", ".#."],
  // T: hammer head on a haft
  // Season items (data/seasonItems.ts)
  ...SEASON_SHAPES
};
var SHAPE_CELLS_CHANGED = {
  tempest_bow: 7,
  fallen_kings_edge: 7,
  specter_waltz: 7,
  frostwaltz_fan: 7,
  frostcore_aegis: 7,
  leviathan_slayer: 7,
  // grew a cell
  war_hammer: 5,
  // shrank to a 5-cell T
  mountainheart_v2: 8,
  // 3x3 heart minus a corner
  hunters_recurve: 5,
  // C shape
  leech_blade: 4,
  zephyr_charm: 4,
  // L shapes
  ...SEASON_SHAPE_CELLS
};

// src/sim/combat.ts
var ARENA = { w: 600, h: 600 };
var FIRE_CELL = 25;
var FIRE_COLS = ARENA.w / FIRE_CELL;
var FIRE_ROWS = ARENA.h / FIRE_CELL;
var START_BAN = 15 * Math.PI / 180;

// src/data/voiceLines.ts
var ULT_VOICE = {
  brakka: { lines: ["YOU NOT GOING ANYWHERE", "STEEL BITE BACK!", "YOU CHASE ME NOW!", "BRAKKA STAND!"], pitch: 0.5, rate: 0.85, color: "#fbbf24", voice: "male" },
  lyra: { lines: ["Make a wish!", "Count them as they fall!", "Your stars have burned out!", "You can't outrun the sky!"], pitch: 1.2, rate: 1, color: "#c4b5fd", voice: "female" },
  pebble: { lines: ["Feel the earth quake!", "Down you go!", "Bigger. Stronger. ROCK!", "Mountains don't move. I do."], pitch: 0.3, rate: 0.8, color: "#e7c98a", voice: "male" },
  wren: { lines: ["Bullseye!", "Arrows fly!", "All bark AND bite!", "Catch!"], pitch: 1.15, rate: 1.15, color: "#86efac", voice: "female" },
  kesh: { lines: ["Into the veil.", "Don't blink.", "From the shadows.", "Time's up."], pitch: 0.8, rate: 0.9, color: "#a78bfa", voice: "male" },
  varro: { lines: ["Return, my blades!", "Pick a favorite!", "A thousand cuts!", "No blade left behind!"], pitch: 1, rate: 0.95, color: "#e2e8f0", voice: "female" },
  hektor: { lines: ["Doom from above!", "Bow before Doom!", "Defy no longer!", "Bask in my brilliance!"], pitch: 0.6, rate: 0.9, color: "#f87171", voice: "male" },
  searra: { lines: ["Join the inferno!", "Only ashes will remain.", "Face the flames!", "Welcome to my world!"], pitch: 0.85, rate: 0.95, color: "#fb923c", voice: "female" },
  rex: {
    lines: ["Would that help, by chance?", "All strings attached!", "Try before you die!", "Limited time only!"],
    close: ["I'm just circling back.", "But wait, there was more!", "You're overdraft!", "Pleasure doing business."],
    pitch: 1.15,
    rate: 1.15,
    color: "#4ade80",
    voice: "male"
  },
  sage: { lines: ["One of me was plenty!", "Guess which! Wrong!", "Hairs to spare!", "Surrounded by greatness!"], pitch: 1.25, rate: 1.15, color: "#fbbf24", voice: "male" },
  burdock: { lines: ["The garden wakes!", "Rise and shine, little ones!", "Let it grow, let it grow!", "We bloom together!"], pitch: 0.7, rate: 0.9, color: "#86efac", voice: "male" },
  tilly: { lines: ["Bolt, play dead!", "I can fix him!", "He's meant to do that!", "Now, Bolt!"], pitch: 1.4, rate: 1.1, color: "#fcd34d", voice: "female" },
  fizzwick: { lines: ["Light it up!", "I'm gonna blow!", "Again. Again!", "Tick tick boom!"], pitch: 1.8, rate: 1.25, color: "#fb923c", voice: "male" }
};
var MOMENT_LINES = {
  brakka: { pick: ["Brakka fight now!", "Brakka ready. Give axe."], win: ["Brakka win. Easy.", "Bag full of victory!"], ko: ["Brakka... get up... later.", "Not done. Never done."] },
  lyra: { pick: ["The stars are watching.", "Let's light up the sky."], win: ["Written in the stars.", "Another star for my collection."], ko: ["The night grows dark...", "Even stars fall."] },
  pebble: { pick: ["Pebble... rolls in.", "Small rock. Big plans."], win: ["Solid.", "Rock beats everything."], ko: ["Just... a little crack.", "Back to gravel."] },
  wren: { pick: ["Eyes up. I've got this.", "Quiver's full!"], win: ["Right on target!", "Never missed a thing."], ko: ["Out of arrows...", "I didn't see that coming."] },
  kesh: { pick: ["You won't see me coming.", "The veil opens."], win: ["Clean.", "Gone without a trace."], ko: ["Back to the shadows...", "Seen... at last."] },
  varro: { pick: ["A hundred blades, at your service.", "Let's see your steel."], win: ["Not a scratch on them. Well, on me.", "Sharpest in the arena."], ko: ["My blades... scattered.", "Dulled, for now."] },
  hektor: { pick: ["Doom has chosen you.", "Kneel, and fight."], win: ["As foretold.", "Doom is inevitable."], ko: ["Doom... delayed.", "This is not the end of Doom."] },
  searra: { pick: ["The fire rises.", "The hearth is warm. For now."], win: ["Burned to a crisp.", "Nothing left but embers."], ko: ["My fire... flickers.", "The flame will return."] },
  rex: { pick: ["Rex Revenue, at your service!", "Have I got a deal for you!"], win: ["Sold!", "A very profitable quarter."], ko: ["No refunds...", "I'll circle back."] },
  sage: { pick: ["The Great Sage has arrived!", "Hold my peach."], win: ["I'd bow, but you should.", "Not even one hair out of place."], ko: ["Just a clone...", "Five hundred years... again?"] },
  burdock: { pick: ["Let's plant something.", "Every seed counts."], win: ["A fine harvest.", "Blooming lovely."], ko: ["Back to the soil...", "Pruned."] },
  tilly: { pick: ["Walkies, Bolt!", "He only bites on purpose."], win: ["Who's a good boy? Bolt is!", "And no parts left over!"], ko: ["Bolt... stay...", "Bolt, fetch... help..."] },
  fizzwick: { pick: ["Fizzwick's on the job!", "Who wants explosions?"], win: ["Kaboom! Ha!", "Science wins again!"], ko: ["Ow. Too much boom.", "Back to the workshop..."] }
};
for (const [id, m] of Object.entries(MOMENT_LINES)) Object.assign(ULT_VOICE[id], m);

// src/game/doomEvent.ts
var DOOM_ID = "hektor";
var KEY2 = "backpack-battler:doom-unlocked";
var DOOM_TEST = define_import_meta_env_default.VITE_DOOM_TEST === "1" || typeof location !== "undefined" && new URLSearchParams(location.search).has("doom");
function doomEarned() {
  try {
    return localStorage.getItem(KEY2) === "1";
  } catch {
    return false;
  }
}
var doomLocked = () => isReleased(DOOM_ID) && !doomEarned();

// src/game/searraLock.ts
var SEARRA_ID = "searra";
var KEY3 = "backpack-battler:searra-unlocked";
function searraEarned() {
  try {
    return localStorage.getItem(KEY3) === "1";
  } catch {
    return false;
  }
}
var searraLocked = () => isReleased(SEARRA_ID) && !searraEarned();

// src/game/devUnlock.ts
var eventLocked = (championId) => championId === DOOM_ID && doomLocked() || championId === SEARRA_ID && searraLocked();
var KEY4 = "backpack-battler:dev-unlocks";
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY4) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
var isPlayable = (championId) => isReleased(championId) && !eventLocked(championId) || load().includes(championId);

// src/game/wardrobe.ts
var gearPrice = (def, now = Date.now() / 1e3) => def.price ?? seasonCost(def, now);
var spend = (s, n) => {
  const dev = deviceId();
  s.spentBy[dev] = (s.spentBy[dev] ?? 0) + n;
};
var earn = (s, n) => {
  const dev = deviceId();
  s.earnedBy[dev] = (s.earnedBy[dev] ?? 0) + n;
};
function buyGear(id) {
  const def = gearById(id);
  if (!def) return "unknown";
  const s = loadCosmetics();
  if (s.owned.includes(id)) return "owned";
  const price = gearPrice(def);
  if (price === void 0) return "not-for-sale";
  if (s.stardust < price) return "too-poor";
  updateCosmetics((w) => {
    spend(w, price);
    w.owned.push(id);
    w.equipped[gearSlotKey(def)] = id;
    w.equippedAt = Date.now();
  });
  return "ok";
}
function grantPiece(id) {
  if (!gearById(id) && !cosmeticById(id)) return false;
  if (loadCosmetics().owned.includes(id)) return false;
  updateCosmetics((w) => {
    w.owned.push(id);
    w.unseen.push(id);
  });
  return true;
}
function openBag(bagId, r = Math.random(), canUse = isPlayable) {
  const res = rollBag(loadCosmetics(), bagId, canUse, r);
  if (typeof res === "string") return res;
  updateCosmetics((w) => {
    spend(w, res.paid);
    if (res.dup) earn(w, res.dust);
    else {
      w.owned.push(res.id);
      w.unseen.push(res.id);
    }
  });
  return res;
}

// src/game/seasonPass.ts
var SEASON_KEY = "backpack-battler:season";
var KEY5 = SEASON_KEY;
var MAX_RUN_KEYS = 40;
var offset = 0;
var seasonNow = () => Math.floor(Date.now() / 1e3) + offset;
var fresh = (n) => ({ n, pts: 0, ptsBy: {}, free: [], prem: [], m: {}, done: {}, champs: {}, runs: 0, bonus: 0, seen: false });
var whole = (v) => typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
function parsePass(data) {
  const d = data;
  if (!d || typeof d !== "object" || typeof d.n !== "number" || !seasonByN(d.n)) return null;
  const st = fresh(d.n);
  for (const [dev, v] of Object.entries(d.ptsBy && typeof d.ptsBy === "object" ? d.ptsBy : {})) if (whole(v) > 0) st.ptsBy[dev] = whole(v);
  st.runs = whole(d.runs);
  st.bonus = whole(d.bonus);
  st.seen = d.seen === true;
  for (const key of ["free", "prem"]) {
    for (const tier of Array.isArray(d[key]) ? d[key] : []) {
      const t = whole(tier);
      if (t >= 1 && t <= TIERS && !st[key].includes(t)) st[key].push(t);
    }
  }
  for (const [id, v] of Object.entries(d.m && typeof d.m === "object" ? d.m : {})) if (whole(v) > 0) st.m[id] = whole(v);
  for (const key of ["done", "champs"]) {
    for (const [id, v] of Object.entries(d[key] && typeof d[key] === "object" ? d[key] : {})) if (v === true) st[key][id] = true;
  }
  if (!d.ptsBy && whole(d.pts) > missionPts(st)) st.ptsBy[deviceId()] = whole(d.pts) - missionPts(st);
  st.pts = total(st);
  return st;
}
function missionPts(st) {
  let pts = 0;
  for (const m of seasonByN(st.n)?.missions ?? []) if (st.done[m.id]) pts += m.pts;
  return pts;
}
var total = (st) => Object.values(st.ptsBy).reduce((a, b) => a + b, 0) + missionPts(st);
var numbers = (v) => Array.isArray(v) ? v.filter((n) => typeof n === "number" && !!seasonByN(n)) : [];
var strings = (v) => Array.isArray(v) ? v.filter((k) => typeof k === "string") : [];
function parseSeasonSave(data) {
  const d = data;
  if (!d || typeof d !== "object" || d.v !== 1) return null;
  const closed = whole(d.closed), season2 = parsePass(d.season);
  return { v: 1, season: season2 && season2.n > closed ? season2 : null, passes: numbers(d.passes), runKeys: strings(d.runKeys), closed };
}
var emptySeason = () => ({ v: 1, season: null, passes: [], runKeys: [], closed: 0 });
function mergeSeason(local, remote) {
  const closed = Math.max(local.closed, remote.closed);
  const a = local.season && local.season.n > closed ? local.season : null;
  const b = remote.season && remote.season.n > closed ? remote.season : null;
  let season2;
  if (!a || !b || a.n !== b.n) season2 = !b || a && a.n > b.n ? a : { ...b, seen: false };
  else {
    season2 = fresh(a.n);
    for (const side of [a, b]) {
      for (const [dev, v] of Object.entries(side.ptsBy)) season2.ptsBy[dev] = Math.max(season2.ptsBy[dev] ?? 0, v);
      for (const key of ["free", "prem"]) for (const t of side[key]) if (!season2[key].includes(t)) season2[key].push(t);
      Object.assign(season2.done, side.done);
      Object.assign(season2.champs, side.champs);
      season2.runs = Math.max(season2.runs, side.runs);
      season2.bonus = Math.max(season2.bonus, side.bonus);
    }
    for (const side of [a, b]) for (const [id, v] of Object.entries(side.m)) if (!season2.done[id]) season2.m[id] = Math.max(season2.m[id] ?? 0, v);
    season2.seen = a.seen;
    season2.pts = total(season2);
  }
  return {
    v: 1,
    season: season2,
    closed,
    passes: [.../* @__PURE__ */ new Set([...local.passes, ...remote.passes])],
    runKeys: [.../* @__PURE__ */ new Set([...remote.runKeys, ...local.runKeys])].slice(-MAX_RUN_KEYS)
  };
}
var listeners2 = /* @__PURE__ */ new Set();
function loadSeasonSave() {
  const { season: season2, passes, runKeys, closed } = load2();
  return { v: 1, season: season2 && { ...season2, seen: false }, passes, runKeys, closed };
}
function storeSeasonSave(s, keepPopup = true, ended) {
  const old = load2();
  const seen = !!s.season && old.season?.n === s.season.n && old.season.seen;
  const store = { ...s, season: s.season && { ...s.season, seen }, ended: ended ?? (keepPopup ? old.ended : null) };
  if (store.season) payBonus(store.season);
  save2(store);
  settle2();
}
function load2() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY5) ?? "null");
    if (raw && raw.v === 1) {
      const parsed = parseSeasonSave(raw);
      if (parsed) {
        if (parsed.season) parsed.season.seen = raw.season?.seen === true;
        return { ...parsed, ended: raw.ended && typeof raw.ended === "object" ? raw.ended : null };
      }
    }
  } catch {
  }
  return { ...emptySeason(), ended: null };
}
function save2(s) {
  s.runKeys = s.runKeys.slice(-MAX_RUN_KEYS);
  try {
    localStorage.setItem(KEY5, JSON.stringify(s));
  } catch {
  }
  for (const fn of listeners2) fn();
}
var premium = (s, n) => s.passes.includes(n);
function grant(reward, got, key) {
  if (reward.dust) {
    addStardust(reward.dust, "season pass", key);
    got.push({ dust: reward.dust });
  } else if (reward.id && grantPiece(reward.id)) got.push({ id: reward.id });
}
function claimRewards(store, s, st, onlyTier, onlyTrack) {
  const got = [];
  const reached = tierOf(st.pts);
  for (let tier = 1; tier <= reached; tier++) {
    if (onlyTier && tier !== onlyTier) continue;
    if (s.free[tier] && onlyTrack !== "prem" && !st.free.includes(tier)) {
      st.free.push(tier);
      grant(s.free[tier], got, `season:${s.n}:free:${tier}`);
    }
    if (s.premium[tier] && premium(store, s.n) && onlyTrack !== "free" && !st.prem.includes(tier)) {
      st.prem.push(tier);
      grant(s.premium[tier], got, `season:${s.n}:prem:${tier}`);
    }
  }
  return got;
}
function settle2() {
  const store = load2();
  const now = seasonNow();
  const s = seasonAt(now);
  let st = store.season;
  let changed = false;
  if (st && (!s || s.n !== st.n)) {
    const old = seasonByN(st.n);
    if (old && now >= old.ends) {
      const got = claimRewards(store, old, st);
      if (old.endReward && st.runs > 0) grant({ id: old.endReward }, got, `season:${old.n}:end`);
      store.ended = { n: old.n, name: old.name, tier: tierOf(st.pts), got };
      store.season = st = null;
      store.closed = Math.max(store.closed, old.n);
      changed = true;
    } else if (old) return store;
  }
  if (s && !st) {
    store.season = fresh(s.n);
    changed = true;
  }
  if (changed) save2(store);
  return store;
}
function payBonus(st) {
  const steps = bonusSteps(st.pts);
  while (st.bonus < steps) {
    st.bonus++;
    addStardust(BONUS_DUST, "season bonus", `season:${st.n}:bonus:${st.bonus}`);
  }
}
function addPoints(st, play) {
  if (play > 0) {
    const dev = deviceId();
    st.ptsBy[dev] = (st.ptsBy[dev] ?? 0) + play;
  }
  st.pts = total(st);
  payBonus(st);
}
function event(s, st, kind, amount, wins, log) {
  const { week } = seasonWeek(s, seasonNow());
  let paid = 0;
  for (const m of s.missions) {
    if (m.kind !== kind || m.week > week || st.done[m.id]) continue;
    let have;
    if (kind === "champs") have = Object.keys(st.champs).length;
    else {
      if (kind === "bigrun" && wins < (m.min ?? 0)) continue;
      have = (st.m[m.id] ?? 0) + amount;
      st.m[m.id] = have;
    }
    if (have >= m.goal) {
      st.done[m.id] = true;
      delete st.m[m.id];
      paid += m.pts;
      log.push(m.text);
    }
  }
  return paid;
}
var seasonHook = null;
var slim = (run) => ({ runId: run.runId, championId: run.championId, wins: run.wins, daily: !!run.daily });
function live(run) {
  if (run.tutorial) return null;
  const store = settle2();
  const s = seasonAt(seasonNow()), st = store.season;
  return s && st && st.n === s.n ? { store, s, st } : null;
}
function seasonFought(run, won) {
  const l = live(run);
  if (!l) return [];
  const done = [];
  let paid = event(l.s, l.st, "fights", 1, 0, done);
  if (won) {
    paid += event(l.s, l.st, "wins", 1, 0, done);
    if (run.daily) paid += event(l.s, l.st, "dailywins", 1, 0, done);
  }
  if (paid > 0) addPoints(l.st, 0);
  save2(l.store);
  seasonHook?.({ t: "fought", run: slim(run), won });
  return done;
}
function seasonFinished(run) {
  const l = live(run);
  if (!l || l.store.runKeys.includes(run.runId)) return null;
  const { store, s, st } = l;
  store.runKeys.push(run.runId);
  const missions = [];
  const from = st.pts;
  const play = POINTS.run + POINTS.win * run.wins + (run.daily ? POINTS.daily : 0);
  let pts = play;
  st.runs++;
  st.champs[run.championId] = true;
  pts += event(s, st, "runs", 1, 0, missions);
  pts += event(s, st, "champs", 1, 0, missions);
  pts += event(s, st, "bigrun", 1, run.wins, missions);
  if (run.daily) pts += event(s, st, "daily", 1, 0, missions);
  addPoints(st, play);
  save2(store);
  seasonHook?.({ t: "finished", run: slim(run) });
  return { pts, missions, from, tier: tierOf(st.pts), season: s.n };
}
function claimSeason(tier, track) {
  const store = settle2();
  const s = seasonAt(seasonNow()), st = store.season;
  if (!s || !st || st.n !== s.n) return "no-season";
  if (tier !== void 0) {
    if (tier > tierOf(st.pts)) return "not-reached";
    if (track === "prem" && !premium(store, s.n)) return "premium";
  }
  const got = claimRewards(store, s, st, tier, track);
  save2(store);
  return got.length ? got : "nothing";
}
var seasonEnded = () => settle2().ended;
function seasonView() {
  const store = settle2();
  const now = seasonNow();
  const s = seasonAt(now), st = store.season;
  const none = { now, pts: 0, tier: 0, premium: false, free: [], prem: [], waiting: 0, week: 0, missions: [], seen: true, runs: 0 };
  if (!s || !st || st.n !== s.n) {
    const up = upcomingSeason(now);
    return { ...none, next: up && { n: up.n, name: up.name, starts: up.starts } };
  }
  const { week, nextAt } = seasonWeek(s, now);
  const missions = s.missions.filter((m) => m.week <= week).map((m) => {
    const done = st.done[m.id] === true;
    const have = done ? m.goal : m.kind === "champs" ? Math.min(m.goal, Object.keys(st.champs).length) : st.m[m.id] ?? 0;
    return { id: m.id, week: m.week, text: m.text, goal: m.goal, pts: m.pts, have, done };
  });
  const tier = tierOf(st.pts), prem = premium(store, s.n);
  let waiting = 0;
  for (let t = 1; t <= tier; t++) {
    if (s.free[t] && !st.free.includes(t)) waiting++;
    if (prem && !st.prem.includes(t)) waiting++;
  }
  return { now, season: s, pts: st.pts, tier, premium: prem, free: st.free, prem: st.prem, waiting, week, nextWeek: nextAt, missions, seen: st.seen, runs: st.runs };
}

// src/server/walletRules.ts
var SERVER = "server";
var MAX_ACTIONS = 300;
var MAX_APPLIED = 400;
var MAX_EARN = 500;
var MAX_WINS = 10;
var text = (v, max = 80) => typeof v === "string" && v.length > 0 && v.length <= max;
var whole2 = (v) => typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
var exists = (id) => !!cosmeticById(id) || !!gearById(id);
function withStorage(items, fn) {
  const g = globalThis;
  const before = Object.getOwnPropertyDescriptor(g, "localStorage");
  const storage = {
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, String(v)),
    removeItem: (k) => void items.delete(k)
  };
  Object.defineProperty(g, "localStorage", { value: storage, configurable: true, writable: true });
  try {
    return fn();
  } finally {
    if (before) Object.defineProperty(g, "localStorage", before);
    else delete g.localStorage;
  }
}
function runFacts(v) {
  const r = v;
  if (!r || typeof r !== "object" || !text(r.runId) || !text(r.championId) || !(r.championId in CHAMPIONS)) return null;
  return { runId: r.runId, championId: r.championId, wins: Math.min(MAX_WINS, whole2(r.wins)), daily: r.daily === true };
}
function importDevice(doc, a) {
  const theirs = parseCosmetics(a.cosmetics), pass = parseSeasonSave(a.season);
  if (!text(a.device) || !theirs) return "refused";
  const known = /* @__PURE__ */ new Set([...doc.devices, SERVER]);
  const fresh2 = (m) => Object.fromEntries(Object.entries(m).filter(([dev]) => text(dev) && !known.has(dev)));
  const mine = loadCosmetics();
  const earnedBy = { ...mine.earnedBy, ...fresh2(theirs.earnedBy) }, spentBy = { ...mine.spentBy, ...fresh2(theirs.spentBy) };
  storeCosmetics({
    ...mine,
    earnedBy,
    spentBy,
    owned: [.../* @__PURE__ */ new Set([...mine.owned, ...theirs.owned.filter(exists)])],
    keys: [.../* @__PURE__ */ new Set([...mine.keys, ...theirs.keys.filter((k) => text(k, 120))])]
  });
  const seen = [a.device, ...Object.keys(theirs.earnedBy), ...Object.keys(theirs.spentBy)];
  if (pass) {
    const st = pass.season && { ...pass.season, ptsBy: fresh2(pass.season.ptsBy), prem: [] };
    seen.push(...Object.keys(pass.season?.ptsBy ?? {}));
    storeSeasonSave(mergeSeason(loadSeasonSave(), { ...pass, season: st, passes: [] }));
  }
  for (const dev of seen) if (text(dev) && !doc.devices.includes(dev)) doc.devices.push(dev);
  return null;
}
function apply(doc, a, dice) {
  switch (a.t) {
    case "import":
      return importDevice(doc, a);
    case "earn": {
      if (!text(a.key, 120) || a.key.startsWith("season:")) return "refused";
      const cap = a.key.startsWith("run:") ? runStardust(MAX_WINS) : MAX_EARN;
      const n = Math.min(cap, whole2(a.n));
      if (!n) return "refused";
      addStardust(n, text(a.reason) ? a.reason : "earn", a.key);
      return null;
    }
    case "grant":
      if (!text(a.item) || !text(a.key, 120) || !cosmeticById(a.item)) return "refused";
      grantCosmetic(a.item, a.key);
      return null;
    case "fought": {
      const run = runFacts(a.run);
      if (!run) return "refused";
      seasonFought(run, a.won === true);
      return null;
    }
    case "finished": {
      const run = runFacts(a.run);
      if (!run) return "refused";
      seasonFinished(run);
      return null;
    }
    case "buy":
      if (!text(a.item)) return "unknown";
      return gearById(a.item) ? buyGear(a.item) : buy(a.item);
    case "bag": {
      if (!text(a.bag)) return "unknown";
      const champs = new Set(Array.isArray(a.champs) ? a.champs.filter((c) => text(c) && isReleased(c)) : []);
      return openBag(a.bag, dice(), (c) => champs.has(c));
    }
    case "claim": {
      const tier = a.tier === void 0 ? void 0 : whole2(a.tier);
      const track = a.track === "free" || a.track === "prem" ? a.track : void 0;
      return claimSeason(tier, track);
    }
    default:
      return "refused";
  }
}
var emptyDoc = () => ({ v: 1, cosmetics: emptyCosmetics(), season: null, devices: [], applied: [] });
function parseDoc(raw) {
  const d = raw;
  const cosmetics = d && typeof d === "object" && d.v === 1 ? parseCosmetics(d.cosmetics) : null;
  if (!d || !cosmetics) return null;
  const list = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  return { v: 1, cosmetics, season: d.season ?? null, devices: list(d.devices), applied: list(d.applied) };
}
function applyActions(before, actions, dice = Math.random) {
  const doc = before ? { ...before, devices: [...before.devices], applied: [...before.applied] } : emptyDoc();
  const items = /* @__PURE__ */ new Map([[DEVICE_KEY, SERVER], [COSMETICS_KEY, JSON.stringify(doc.cosmetics)]]);
  if (doc.season) items.set(SEASON_KEY, JSON.stringify(doc.season));
  const list = Array.isArray(actions) ? actions.slice(0, MAX_ACTIONS) : [];
  return withStorage(items, () => {
    seasonView();
    const results = list.map((raw) => {
      if (!raw || typeof raw !== "object" || !text(raw.id)) return "refused";
      if (doc.applied.includes(raw.id)) return null;
      doc.applied.push(raw.id);
      try {
        return apply(doc, raw, dice) ?? null;
      } catch {
        return "refused";
      }
    });
    doc.applied = doc.applied.slice(-MAX_APPLIED);
    const c = loadCosmetics();
    doc.cosmetics = { ...c, equipped: {}, floorPool: [], unseen: [], equippedAt: 0 };
    const ended = seasonEnded();
    doc.season = JSON.parse(items.get(SEASON_KEY) ?? "null");
    return { doc, reply: { earnedBy: c.earnedBy, spentBy: c.spentBy, owned: c.owned, keys: c.keys, season: loadSeasonSave(), ended, results } };
  });
}

// src/server/walletFunction.ts
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
var json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
var MAX_BODY = 4e5;
var TRIES = 4;
var admin = (env) => ({
  apikey: env.secret,
  ...env.secret.startsWith("sb_") ? {} : { Authorization: `Bearer ${env.secret}` },
  "Content-Type": "application/json"
});
async function accountOf(req, env, f) {
  const auth = req.headers.get("Authorization"), apikey = req.headers.get("apikey");
  if (!auth || !apikey) return null;
  const res = await f(`${env.url}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
  if (!res.ok) return null;
  const id = (await res.json())?.id;
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const profile = await f(`${env.url}/rest/v1/profiles?select=id&id=eq.${id}`, { headers: admin(env) });
  if (!profile.ok) throw new Error(`profiles: ${profile.status}`);
  return (await profile.json()).length ? id : null;
}
async function handle(req, env, f = fetch, dice = roll) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { error: "method" });
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json(413, { error: "too-large" });
    let actions;
    try {
      actions = JSON.parse(raw)?.actions;
    } catch {
      return json(400, { error: "json" });
    }
    if (!Array.isArray(actions) || actions.length > MAX_ACTIONS) return json(400, { error: "actions" });
    const account = await accountOf(req, env, f);
    if (!account) return json(401, { error: "sign-in" });
    const table = `${env.url}/rest/v1/player_wallets`;
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const got = await f(`${table}?select=data,version&owner_id=eq.${account}`, { headers: admin(env) });
      if (!got.ok) throw new Error(`load: ${got.status}`);
      const row = (await got.json())[0];
      const before = row ? parseDoc(row.data) : null;
      if (row && !before) throw new Error("stored wallet is unreadable");
      const { doc, reply } = applyActions(before, actions, dice);
      const saved = row ? await f(`${table}?owner_id=eq.${account}&version=eq.${row.version}`, {
        method: "PATCH",
        headers: { ...admin(env), Prefer: "return=representation" },
        body: JSON.stringify({ data: doc, version: row.version + 1 })
      }) : await f(table, {
        method: "POST",
        headers: { ...admin(env), Prefer: "return=representation,resolution=ignore-duplicates" },
        body: JSON.stringify({ owner_id: account, data: doc, version: 1 })
      });
      if (!saved.ok) throw new Error(`save: ${saved.status}`);
      if ((await saved.json()).length) return json(200, reply);
    }
    return json(409, { error: "busy" });
  } catch (e) {
    console.error("[wallet]", e);
    return json(500, { error: "server" });
  }
}
function roll() {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return n[0] / 2 ** 32;
}
function secretKey(get) {
  const keys = get("SUPABASE_SECRET_KEYS");
  if (keys) {
    try {
      const all = JSON.parse(keys);
      const key = all.default ?? Object.values(all)[0];
      if (typeof key === "string" && key) return key;
    } catch {
    }
  }
  return get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}
var deno = globalThis.Deno;
if (deno?.serve && deno.env.get("SUPABASE_URL")) {
  const env = { url: deno.env.get("SUPABASE_URL").replace(/\/+$/, ""), secret: secretKey((n) => deno.env.get(n)) };
  deno.serve((req) => handle(req, env));
}
export {
  handle
};
