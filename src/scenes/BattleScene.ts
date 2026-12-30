import { CachedGraphics } from '../ui/cachedGraphics';
import Phaser from 'phaser';
import { CHAMPIONS, ITEM_BY_ID, getDef, isConsumable, type ChampionDef } from '../data';
import { BOARD_H, BOARD_W, size, type Board } from '../game/grid';
import { drawItem } from '../ui/itemView';
import { artKey } from '../ui/artTextures';
import { SKILL_ICON, scalingTag, showSkillInfo, ultTrigger, upgradedLabel } from '../ui/skillInfo';
import { applyResult, isOver, runWon, saveRun, winStreak, type BattleSetup } from '../game/run';
import type { Replay } from '../game/replay';
import { sendReplay } from '../ui/replayShare';
import { isSaved, replayId, saveReplay } from '../game/savedReplays';
import { getPlayerName } from '../game/playerName';
import { BOSS_LOSS_LIVES, BOSS_ROUNDS, GAUNTLET_ROUNDS, isGauntlet } from '../game/gauntlet';
import { duoKind, isDuo, recordDuoFight, turnChampion } from '../game/duo';
import { FIGHT_TIPS, tutorialOver } from '../game/tutorial';
import { bigItemCount, markDoomEarned } from '../game/doomEvent';
import { markSearraEarned } from '../game/searraEvent';
import { streakBadge } from '../ui/streakBadge';
import { session } from '../game/session';
import { reviewStats } from '../game/matchLog';
import * as fx2d from '../ui/abilityFx';
import { RUNE_SPAN, RUNE_SPIN, STAR_SPIN, ringOpen, runeRing } from '../ui/runeRing';
import { ARENA, FATIGUE_START, FIRE_CELL, PART_REACH, FIRE_COLS, FIRE_ROWS, TICK, computeStats, hasteMult, plantSpot, type BattleEvent, type Side, type Snapshot } from '../sim/combat';
import { C, H, W, button, fitText, floatText, hex, text } from '../ui/theme';
import { CRIT_GLOW, DMG_COLOR, damageKind } from '../ui/damageColors';
import { sfx, voice } from '../audio/sfx';
import { OLD_SOUNDS, hitSound } from '../audio/hitSounds';
import { bagMood, fatigueMood, fightMood, music, nextFromResult } from '../audio/music';
import { soundButton } from '../ui/soundButton';
import { ULT_VOICE, randomVoiceLine } from '../data/voiceLines';
import { champIcon, type ChampIcon } from '../ui/championView';
import { DAMAGE_TEXT, damageBadge, damageTip } from '../ui/damageBadge';
import { damageProfile } from '../sim/damageProfile';
import { arena3dFor, arenaFor, arenaKey } from '../ui/arenaView';
import { seasonFought } from '../game/seasonPass';
import { looksFrom, myLooks, type Looks } from '../game/ghostLooks';
import { ghosts } from '../game/ghosts';
import { frameImage, makeTrail, sizeFrame, type Trail } from '../ui/cosmeticFx';
import { hitstopMs, hitstopRate } from '../ui/hitstop';
import { champKey } from '../ui/championView';
import { arena3dEnabled } from '../arena3d/settings';
import type { Arena3D } from '../arena3d/arena3d';

// Arena on screen
const AX = 40;
const AY = 262;
const AS = 640 / ARENA.w; // arena units -> pixels
const ARENA_TEX = 'arena-floor';
const SIDE_COLOR = [0x3b82f6, 0xef4444] as const; // you, enemy
/** Gauntlet bosses' area skills are drawn as a wave in their own colour (frost, steam, fire, grave magic). */
const BOSS_TINT: Record<string, number> = { morwen: 0x7ff0ff, colossus: 0xe5e7eb, vyraxis: 0xff7a1a, hollowking: 0x8b5cf6 };
/** The part of the screen the 3D arena fills (between the HP bars and the ability tiles), and how long its knockout plays. */
const A3_TOP = 220;
const A3_BOT = 922;
const A3_DEATH_MS = 900;
const HUD_BG = 0x0e0c16;

interface Bars {
  g: CachedGraphics;
  hpText: Phaser.GameObjects.Text;
  statText: Phaser.GameObjects.Text;
  /** Fizzwick's Tar Pot on this fighter: a chip at the right end of the stat line with unlit oil stacks and the burn, hidden when neither. */
  oilText: Phaser.GameObjects.Text;
  oilKey: string;
  oil: number;
  y: number;
}

interface SkillTiles {
  g: CachedGraphics;
  cdText: [Phaser.GameObjects.Text, Phaser.GameObjects.Text, Phaser.GameObjects.Text];
  /** A1 and A2 icons (Searra swaps them for her dragon skills in Dragonborn), and whether they show the dragon ones. */
  icons: [Phaser.GameObjects.Text, Phaser.GameObjects.Text];
  dragon: boolean;
  y: number;
}

/** Ability tiles under the arena: slot 0 A1, 1 A2, 2 Ult, 3 basic attack (first in the row). */
const ATTACK = 3;
const tileX = (slot: number) => (slot === ATTACK ? 150 : 250 + slot * 100);
const TILE_W = 80;
/** Left edge of the HP and mana bars. */
const BAR_X = 104;
/** Finishing blow: the last SLOWMO_SIM seconds of fight time play at SLOWMO_RATE (whatever the speed setting), then the loser's death animation. */
const SLOWMO_SIM = 0.45;
const SLOWMO_RATE = 0.4;
const DEATH_MS = 650;
/**
 * How My Best Weapon holds a weapon's art: the grip point (0-1 across and down the picture) and the direction the blade
 * points from it, in degrees (0 = right, 90 = down). Weapons not listed: upright art is held at the bottom middle pointing
 * up, lying art at the left end pointing right.
 */
const WEAPON_GRIP: Record<string, { x: number; y: number; deg: number }> = {
  fallen_kings_edge: { x: 0.5, y: 0, deg: 90 }, // point-down, crown pommel on top
  war_hammer: { x: 0.5, y: 1, deg: -90 }, // square art: handle at the bottom
  angels_bargain: { x: 0.47, y: 0.12, deg: 90 }, // point-down under the halo
  leech_blade: { x: 0.25, y: 0, deg: 90 }, // scythe: shaft on the left, blade at the bottom
  wardveil_scepter: { x: 0.5, y: 1, deg: -90 }, // upright scepter in wide art
  wizards_overhat: { x: 0.5, y: 1, deg: -90 }, // hat: brim down
  hollowvoid_rod: { x: 0.06, y: 0.1, deg: 36 }, // rod from top-left to bottom-right
  nightfall_kris: { x: 0.75, y: 0.9, deg: -115 }, // kris from bottom-right up to the top-left
};

/** Stands in for the 2D skill effects where the 3D arena shows its own: every effect does nothing. */
const NO_FX = new Proxy({}, { get: () => () => undefined }) as typeof fx2d;

export class BattleScene extends Phaser.Scene {
  private elapsed = 0;
  private speed = 1;
  private nextEvent = 0;
  private done = false;
  /** In slow motion toward the killing blow, then playing the loser's death animation. */
  private slowmo = false;
  /** Fatigue has started, and its music with it. */
  private fatigued = false;
  /** The knockout and win lines were started (endLines). */
  private endLinesSaid = false;
  private dying = false;
  private paused = false;
  /** Real ms of hitstop left: playback holds still while it runs down (ui/hitstop.ts). */
  private stopMs = 0;
  /** Length of the current hitstop, for its ease-out. */
  private stopLen = 0;
  private peek?: Phaser.GameObjects.Container;
  private bars: Bars[] = [];
  private tiles: SkillTiles[] = [];
  private balls: Phaser.GameObjects.Container[] = [];
  private shieldRing: Phaser.GameObjects.Graphics[] = [];
  /** Ball parts per side, redrawn when the body radius changes (Pebble's Growth). */
  private ballParts: { aura: Phaser.GameObjects.Graphics; body: Phaser.GameObjects.Graphics; icon: ChampIcon; flash: Phaser.GameObjects.Graphics; flashTw?: Phaser.Tweens.Tween; frame: Phaser.GameObjects.Image | null; r: number }[] = [];
  /** Each side's equipped trail (2D arena). */
  private trails: [Trail | null, Trail | null] = [null, null];
  /**
   * What each side wears in a live fight: you (Roger, Dec 12), and a ghost what its owner has equipped now (Roger,
   * Dec 23). Bots wear nothing, and replays show none.
   */
  private looks: [Looks, Looks] = [{ gear: [] }, { gear: [] }];
  private ultCount: [number, number] = [0, 0];
  /** Taunt (Brakka's ultimate): when each side's taunt on the enemy ends, and the chain drawn between them. */
  private tauntEnd: [number, number] = [-1, -1];
  private chain?: Phaser.GameObjects.Graphics;
  private clock!: Phaser.GameObjects.Text;
  private frame!: Phaser.GameObjects.Graphics;
  private speedBtn!: ReturnType<typeof button>;
  /** Champion per side: [you, enemy]. */
  private champs: [ChampionDef, ChampionDef] = [CHAMPIONS.brakka, CHAMPIONS.brakka];
  /** Projectiles in flight (star bolts, Arcane Lance, Starfall). */
  private projG!: Phaser.GameObjects.Graphics;
  /** Tilly's clockwork dog Bolt and his scattered parts. */
  private petG?: Phaser.GameObjects.Graphics;
  private rebuildText: (Phaser.GameObjects.Text | undefined)[] = [];
  /** Burdock: plant markers on the floor by side and item uid, the vine drawn while Leechvine holds, and until when. */
  private plantMarks: [Map<number, Phaser.GameObjects.Container>, Map<number, Phaser.GameObjects.Container>] = [new Map(), new Map()];
  private vineG!: Phaser.GameObjects.Graphics;
  private vineUntil: [number, number] = [-1, -1];
  /** Stonewall boulders (Pebble), drawn from the snapshots under the balls. */
  private rockG!: Phaser.GameObjects.Graphics;
  private galaxyStarR?: number;
  /** Orbiting weapons (Brakka's sword, Pebble's boulder), drawn just under the balls. */
  private wpnG!: Phaser.GameObjects.Graphics;
  /** Last snapshot checked for wall and ball-to-ball bounces (sound only). */
  private bounceSnap = 0;
  /** The one ability whose range is shown on the arena (tap its tile; tap it again or anywhere else to hide). */
  private rangeSel?: { side: Side; slot: number };
  private rangeG!: Phaser.GameObjects.Graphics;
  private rangeLabel!: Phaser.GameObjects.Text;
  private infoBtn!: Phaser.GameObjects.Container;
  /** Watching a fight again (Roger, Dec 5): nothing is applied to any run when it ends. */
  private replay?: Replay;
  /** The fight's round (the run's, or the replayed fight's). */
  private round = 1;
  /** Names shown for each side: [you, enemy]. */
  private names: [string, string] = ['You', ''];
  /**
   * The 3D arena (src/arena3d), when fights are shown in 3D: it draws the floor, the fighters and what the Roblox
   * version's arena draws, under this scene's canvas. This scene keeps the HUD, the numbers, the sounds and the
   * 2D effects that have no 3D version yet, placed where the 3D camera sees them.
   */
  private a3?: Arena3D;
  /** The 3D arena is loading: the fight waits for it. */
  private a3wait = false;
  private a3token?: object;
  private a3frames = 0;
  /** The 2D arena's own layers, hidden while the 3D arena is shown. */
  private flat: { setVisible(v: boolean): unknown }[] = [];
  private loadingText?: Phaser.GameObjects.Text;
  /** True when the 3D arena draws this (for `side`: when that fighter has a 3D model, not a stand-in). */
  private in3d(side?: Side) { return !!this.a3 && (side === undefined || !!this.a3.fighters[side].rig); }
  /** 2D skill effects, or nothing where the 3D arena has its own. */
  private fx2(side?: Side): typeof fx2d { return this.in3d(side) ? NO_FX : fx2d; }

  constructor() {
    super('battle');
  }

  /** Always started with data (Phaser reuses a scene's last data otherwise): `{}` for a run's fight, `{ replay }` to watch one again. */
  init(data?: { replay?: Replay }) {
    this.replay = data?.replay;
  }

  create() {
    this.fire = [null, null]; // a restarted scene gets new flames
    this.cameras.main.setBackgroundColor(HUD_BG);
    this.a3?.dispose();
    this.a3 = undefined;
    this.a3wait = false;
    this.a3token = undefined;
    this.flat = [];
    this.runes = [];
    this.loadingText = undefined;
    const replay = this.replay;
    if (replay) session.battle = replay.setup;
    const run = session.run;
    const battle = session.battle!;
    this.round = replay ? replay.round : run!.round;
    this.names = [replay?.names?.[0] || 'You', replay?.names?.[1] || battle.enemyName];
    this.speed = Math.max(1, this.speed);
    this.elapsed = 0;
    this.nextEvent = 0;
    this.done = false;
    this.slowmo = false;
    this.fatigued = false;
    this.endLinesSaid = false;
    this.dying = false;
    this.tweens.timeScale = 1;
    this.paused = false;
    this.stopMs = 0;
    this.stopLen = 0;
    this.peek = undefined;
    this.ultCount = [0, 0];
    this.tauntEnd = [-1, -1];
    this.chain = undefined;
    this.bounceSnap = 0;
    this.rangeSel = undefined;
    this.events.once('shutdown', () => {
      voice.stop();
      this.a3token = undefined;
      this.a3?.dispose();
      this.a3 = undefined;
    });
    const ids = battle.champions ?? [run!.championId, 'brakka'];
    this.champs = [CHAMPIONS[ids[0]] ?? CHAMPIONS.brakka, CHAMPIONS[ids[1]] ?? CHAMPIONS.brakka];
    const live = !replay, foe = live ? battle.ghost?.ownerId : undefined;
    this.looks = [live ? myLooks(this.champs[0].id) : { gear: [] }, looksFrom(ghosts.wornBy(foe), this.champs[1].id)];
    voice.preload(this.champs.flatMap((c) => ULT_VOICE[c.id]?.lines ?? []));
    voice.preloadMoments(this.champs.map((c) => c.id), ['win', 'ko']);
    music.sting(fightMood(this.round));
    music.next({
      ready: [battle.result.winner === 0 ? 'roundWon' : 'roundLost', ...(battle.result.duration > FATIGUE_START ? [fatigueMood(this.round)] : [])],
      later: [replay ? 'menu' : bagMood(this.round + 1)],
    });

    if (replay) {
      // Replay: clearly marked, so it never reads as a live fight.
      text(this, W / 2, 26, `🔁 Replay · Round ${this.round}`, 24, '#fde68a', { fontStyle: 'bold', backgroundColor: '#3a2d0a', padding: { x: 12, y: 4 } }).setOrigin(0.5);
      text(this, AX + 12, AY + 10, 'REPLAY', 22, '#fde68a', { fontStyle: 'bold' }).setAlpha(0.55).setDepth(20);
    } else if (battle.doom) {
      // Doom's arrival (game/doomEvent.ts): outside the run, so no round or streak.
      text(this, W / 2, 26, `${battle.doom.boss ? '🔥 SEARRA' : '☄️ DOOM'} · ${battle.doom.tier} Epic/Legendary items`, 24, battle.doom.boss ? '#fb923c' : '#f87171', { fontStyle: 'bold' }).setOrigin(0.5);
    } else {
      const roundT = text(this, W / 2, 26, run && isGauntlet(run) ? `Round ${this.round}/${GAUNTLET_ROUNDS}` + (!replay && isDuo(run) && duoKind(run) === 'split' ? ` · Fight ${(run.duo.turn ?? 0) + 1} of 2` : '') : `Round ${this.round}`, 24, '#a59fc0', { fontStyle: 'bold' }).setOrigin(0.5);
      // Win streak going into this fight (Roger: fights won in a row this run).
      streakBadge(this, W / 2 + roundT.width / 2 + 12, 26, winStreak(run!), { size: 18 });
    }
    // Who the opponent is: another player's recorded board (async PvP) or a generated bot.
    text(this, 30, 26, replay ? (battle.enemySource === 'ghost' ? '👻 Player ghost' : '🤖 Bot opponent') : opponentTag(battle), 18, battle.doom ? '#fca5a5' : battle.enemySource === 'boss' ? '#fde68a' : battle.enemySource === 'ghost' ? '#c4b5fd' : '#6b6585', { fontStyle: 'bold' }).setOrigin(0, 0.5);
    this.clock = text(this, W - 30, 26, '0.0s', 22, '#a59fc0').setOrigin(1, 0.5);
    // Enemy on top, you below (same order as the skill rows under the arena).
    this.bars = [this.makeBars(this.names[0], 150, 0), this.makeBars(this.names[1], 64, 1)];
    this.drawArena();
    this.makeFireLayer();
    this.makePlants();
    this.vineG = this.add.graphics().setDepth(8);
    this.vineUntil = [-1, -1];
    this.rockG = this.add.graphics().setDepth(3);
    this.rangeG = this.add.graphics().setDepth(4);
    this.rangeLabel = text(this, 0, 0, '', 18, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5, align: 'center' }).setOrigin(0.5).setDepth(16).setVisible(false);
    this.wpnG = this.add.graphics().setDepth(9);
    this.balls = [0, 1].map((s) => this.makeBall(s as Side));
    this.projG = this.add.graphics().setDepth(15);
    this.petG = this.champs.some((c) => c.pet) ? this.add.graphics().setDepth(11) : undefined;
    this.rebuildText = [0, 1].map((sd) => (this.champs[sd].pet ? text(this, 0, 0, '', 16, '#fcd34d', { fontStyle: 'bold', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(16).setVisible(false) : undefined));
    // Keep the range circles inside the arena. Only the range layer is masked, and it is hidden while no
    // range is shown: every masked object costs extra stencil passes and draw calls each frame, even empty.
    const clip = this.make.graphics({}, false).fillStyle(0xffffff).fillRect(AX, AY, ARENA.w * AS, ARENA.h * AS);
    this.rangeG.setMask(clip.createGeometryMask()).setVisible(false);
    this.tiles = [this.makeTiles(this.names[0], 930, 0), this.makeTiles(this.names[1], 1032, 1)];

    this.speedBtn = button(this, 150, H - 56, 200, 70, `Speed ${this.speed}x`, () => {
      // Replays can also slow down to half speed.
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : this.speed === 4 && replay ? 0.5 : 1;
      this.speedBtn.label.setText(`Speed ${this.speed}x`);
    }, { size: 24 });
    button(this, W - 150, H - 56, 200, 70, 'Skip ⏭', () => this.finish(), { size: 24 });
    soundButton(this, W / 2, H - 56, 80, 70);
    // Tutorial: one line about what to watch.
    const tip = !replay && run!.tutorial ? FIGHT_TIPS[this.round] : undefined;
    if (replay?.outdated) text(this, W / 2, H - 128, 'Items changed since this fight, so it may play out differently.', 17, '#fbbf24', { backgroundColor: '#14121c', padding: { x: 12, y: 6 } }).setOrigin(0.5).setDepth(20);
    if (tip) text(this, W / 2, H - 128, `🎓 ${tip}`, 19, '#fde68a', { fontStyle: 'bold', backgroundColor: '#3a2d0a', padding: { x: 14, y: 7 } }).setOrigin(0.5).setDepth(20);
    this.infoBtn = this.makeInfoButton();
    this.flat.push(this.rockG, this.wpnG, ...this.balls);
    if (this.fireLayer) this.flat.push(this.fireLayer.image);
    if (arena3dEnabled()) this.start3d();
    // Tapping anywhere other than an ability tile (or the Details button) hides the range.
    this.input.on('pointerup', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      // The tap on "Next round" also lands here after the fight is cleared: nothing left to redraw.
      if (!session.battle) return;
      if (!over.some((o) => o.getData('keepRange'))) this.selectRange(undefined);
    });
    this.drawState();
  }

  // ---------- layout ----------

  /** The HUD portraits, kept to swap in Searra's dragon portrait during Dragonborn. */
  private hudIcon: (ChampIcon | null)[] = [null, null];
  private dragonArt: [boolean, boolean] = [false, false];

  private makeBars(name: string, y: number, side: Side): Bars {
    new CachedGraphics(this, `hud-portrait-${side}`, 20, y - 14, 72, 72).draw('static', (g) => {
      g.fillStyle(SIDE_COLOR[side], 1).fillCircle(56, y + 22, 34);
      g.lineStyle(3, 0xffffff, 0.8).strokeCircle(56, y + 22, 34);
    });
    this.hudIcon[side] = champIcon(this, 56, y + 22, this.champs[side].id, 64);
    frameImage(this, 56, y + 22, 68, this.looks[side].frame);
    // Tap the portrait (or the bag badge) to look inside this fighter's backpack.
    new CachedGraphics(this, `hud-bag-badge-${side}`, 67, y + 29, 34, 34).draw('static', (g) => {
      g.fillStyle(0x2a2440, 1).fillCircle(84, y + 46, 15).lineStyle(2, 0xc8a24a, 1).strokeCircle(84, y + 46, 15);
    });
    text(this, 84, y + 46, '🎒', 17).setOrigin(0.5);
    this.add.zone(14, y - 16, 90, 80).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerup', () => this.showBackpack(side));
    const nameT = text(this, 104, y - 14, this.champs[side].boss ? name : `${name} · ${this.champs[side].name}`, 18, '#f3efe0', { fontStyle: 'bold' });
    // Opponent only: mostly physical or magic damage (Roger, Dec 2). Tap for the split.
    if (side === 1 && session.battle?.enemyBoard) this.damageIcon(nameT.x + nameT.width + 16, nameT.y + nameT.height / 2);
    const hpText = text(this, W - 30, y - 14, '', 18, '#f3efe0', { fontStyle: 'bold' }).setOrigin(1, 0);
    const statText = text(this, 104, y + 46, '', 15, '#a59fc0');
    const oilText = text(this, W - 30, y + 57, '', 15, '#ffd9a0', { fontStyle: 'bold', backgroundColor: '#4a2f14', padding: { x: 8, y: 2 } })
      .setOrigin(1, 0.5)
      .setVisible(false);
    // Repainted only when HP, shield or mana change (see drawState).
    const g = new CachedGraphics(this, `hud-bars-${side}`, BAR_X - 2, y + 8, W - 30 - BAR_X + 4, 40);
    return { g, hpText, statText, oilText, oilKey: '', oil: 0, y };
  }

  private damageIcon(x: number, y: number) {
    const p = damageProfile(this.champs[1].id, session.battle!.enemyBoard, this.round);
    damageBadge(this, x, y, p, 11);
    let tip: Phaser.GameObjects.Text | undefined;
    this.add.zone(x - 20, y - 20, 40, 40).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      tip?.destroy();
      const t = text(this, x - 12, y + 18, damageTip(p), 16, DAMAGE_TEXT[p.kind], { backgroundColor: '#14121c', padding: { x: 10, y: 6 } }).setDepth(60);
      if (t.x + t.width > W - 12) t.setX(W - 12 - t.width);
      tip = t;
      this.time.delayedCall(2500, () => t.destroy());
    });
  }

  private drawArena() {
    // Static, so it is painted once into a texture and drawn as one image. As a live Graphics it was
    // re-tessellated every frame and its 11 stacked layers (3 rims + 8 vignette rings) filled the arena
    // 11 times per frame: the single most expensive thing on the fight screen.
    const w = ARENA.w * AS, h = ARENA.h * AS, c = 34, pad = 12;
    if (!this.textures.exists(ARENA_TEX)) {
      const g = this.make.graphics({}, false);
      const oct = (inset: number) => [
        new Phaser.Math.Vector2(pad + c + inset * 0.4, pad + inset), new Phaser.Math.Vector2(pad + w - c - inset * 0.4, pad + inset),
        new Phaser.Math.Vector2(pad + w - inset, pad + c + inset * 0.4), new Phaser.Math.Vector2(pad + w - inset, pad + h - c - inset * 0.4),
        new Phaser.Math.Vector2(pad + w - c - inset * 0.4, pad + h - inset), new Phaser.Math.Vector2(pad + c + inset * 0.4, pad + h - inset),
        new Phaser.Math.Vector2(pad + inset, pad + h - c - inset * 0.4), new Phaser.Math.Vector2(pad + inset, pad + c + inset * 0.4),
      ];
      g.fillStyle(0xc8a24a, 1).fillPoints(oct(-12), true);
      g.fillStyle(0x6b5320, 1).fillPoints(oct(-6), true);
      g.fillStyle(0x1d4a6e, 1).fillPoints(oct(0), true);
      // dark vignette toward the middle
      for (let i = 0; i < 8; i++) g.fillStyle(0x0b1220, 0.12).fillCircle(pad + w / 2, pad + h / 2, (w / 2) * (1 - i * 0.09));
      g.generateTexture(ARENA_TEX, w + pad * 2, h + pad * 2);
      g.destroy();
    }
    // Each fight gets the plain floor or one of the painted ones (src/art/arenaArt.ts) at random; a painted
    // one is used once its texture is ready. Either way the floor is one image.
    const floor = arenaFor(session.battle!.seed);
    this.flat.push(this.add.image(AX - pad, AY - pad, floor && this.textures.exists(arenaKey(floor)) ? arenaKey(floor) : ARENA_TEX).setOrigin(0));
    this.frame = this.add.graphics();
  }

  private makeBall(side: Side): Phaser.GameObjects.Container {
    const champ = this.champs[side];
    const c = this.add.container(0, 0).setDepth(10);
    const aura = this.add.graphics();
    const body = this.add.graphics();
    const icon = champIcon(this, 0, 0, champ.id, 20);
    // Hit flash: a white disc over the portrait, invisible (alpha 0, so not drawn) until a hit lands (hitFlash).
    const flash = this.add.graphics().setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    // Equipped frame: just outside the team-coloured rim, so the side colour still reads.
    const frame = frameImage(this, 0, 0, 20, this.looks[side].frame, true);
    c.add([aura, body, icon.root, flash, ...(frame ? [frame] : [])]);
    this.ballParts[side] = { aura, body, icon, flash, frame, r: 0 };
    this.trails[side] = makeTrail(this, this.looks[side].trail);
    this.sizeBall(side, champ.body.radius);
    const ring = this.add.graphics().setDepth(11);
    this.shieldRing[side] = ring;
    return c;
  }

  /** Tar burn: flames that flicker up off a burning fighter, looping while any lit tar is burning (Roger, Dec 6). */
  private fire: (Phaser.GameObjects.Particles.ParticleEmitter | null)[] = [null, null];
  /** Demo and Close (Rex): the thrown item flying at the enemy (art of the item, per thrower), and the $ over a marked fighter. */
  private thrown: (Phaser.GameObjects.Image | Phaser.GameObjects.Text | null)[] = [null, null];
  private markIcon: (Phaser.GameObjects.Text | null)[] = [null, null];
  private fireZone: Phaser.Geom.Circle[] = [new Phaser.Geom.Circle(0, 0, 1), new Phaser.Geom.Circle(0, 0, 1)];
  /** Demo and Close's dollar mark: a gold $ bobbing over the marked fighter. */
  private drawMark(side: Side, x: number, y: number, thr: number) {
    let m = this.markIcon[side];
    if (!m) {
      if (thr <= 0) return;
      m = text(this, 0, 0, '$', 34, '#facc15', { fontStyle: 'bold', stroke: '#14532d', strokeThickness: 6 }).setOrigin(0.5).setDepth(14);
      this.markIcon[side] = m;
    }
    m.setVisible(thr > 0).setPosition(x, y - this.rad(side) * AS - 26 + Math.sin(this.elapsed * 6) * 4);
  }

  /** Rex's envelope: a white letter with a red wax seal; gold and bigger for Followup Cadence's empowered one. */
  private drawEnvelope(g: Phaser.GameObjects.Graphics, x: number, y: number, ang: number, gold: boolean) {
    const k = gold ? 1.5 : 1;
    const w = 22 * k, h = 15 * k;
    const c = Math.cos(ang), sn = Math.sin(ang);
    const at = (u: number, v: number) => ({ x: x + c * u - sn * v, y: y + sn * u + c * v });
    const pts = [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)];
    if (gold) g.fillStyle(0xfacc15, 0.3).fillCircle(x, y, w);
    g.fillStyle(gold ? 0xfde68a : 0xf8fafc, 1).fillPoints(pts, true);
    g.lineStyle(2, 0x64748b, 1).strokePoints(pts, true);
    const mid = at(0, 2 * k);
    g.lineStyle(2, 0x64748b, 1).lineBetween(pts[0].x, pts[0].y, mid.x, mid.y).lineBetween(pts[1].x, pts[1].y, mid.x, mid.y);
    g.fillStyle(0xdc2626, 1).fillCircle(mid.x, mid.y, 3 * k);
  }

  /** Cold Call's telephone: a red handset tumbling through the air. */
  private drawPhone(g: Phaser.GameObjects.Graphics, x: number, y: number, ang: number) {
    const c = Math.cos(ang), sn = Math.sin(ang);
    const at = (u: number, v: number) => ({ x: x + c * u - sn * v, y: y + sn * u + c * v });
    g.fillStyle(0xef4444, 0.25).fillCircle(x, y, 22);
    const a = at(-14, 0), b = at(14, 0);
    g.lineStyle(8, 0xb91c1c, 1).lineBetween(a.x, a.y, b.x, b.y);
    for (const e of [at(-14, 5), at(14, 5)]) g.fillStyle(0xdc2626, 1).fillCircle(e.x, e.y, 7);
    // the curly cord
    const cord = at(0, -10);
    g.lineStyle(2, 0x111827, 1).strokeCircle(cord.x, cord.y, 4);
  }

  /** Slide Deck's skateboard: a deck with grip tape and four wheels, spinning. */
  private drawBoard(g: Phaser.GameObjects.Graphics, x: number, y: number, ang: number) {
    const c = Math.cos(ang), sn = Math.sin(ang);
    const at = (u: number, v: number) => ({ x: x + c * u - sn * v, y: y + sn * u + c * v });
    g.fillStyle(0x22d3ee, 0.2).fillCircle(x, y, 30);
    const deck = [at(-26, -7), at(26, -7), at(30, 0), at(26, 7), at(-26, 7), at(-30, 0)];
    g.fillStyle(0xf97316, 1).fillPoints(deck, true);
    g.fillStyle(0x1f2937, 1).fillPoints([at(-20, -4), at(20, -4), at(20, 4), at(-20, 4)], true);
    for (const [u, v] of [[-17, -9], [17, -9], [-17, 9], [17, 9]]) {
      const w = at(u, v);
      g.fillStyle(0xfef08a, 1).fillCircle(w.x, w.y, 4);
    }
  }

  private drawFire(side: Side, x: number, y: number, pct: number) {
    let em = this.fire[side];
    if (!em) {
      if (pct <= 0) return;
      if (!this.textures.exists('tar-flame')) {
        // A soft teardrop flame, white so the emitter can tint it from yellow to red.
        const g = this.make.graphics({}, false);
        g.fillStyle(0xffffff, 0.35).fillCircle(16, 26, 14);
        g.fillStyle(0xffffff, 1).fillCircle(16, 28, 10).fillTriangle(6, 26, 26, 26, 16, 2);
        g.generateTexture('tar-flame', 32, 40);
        g.destroy();
      }
      em = this.add.particles(0, 0, 'tar-flame', {
        lifespan: { min: 450, max: 750 },
        speedY: { min: -150, max: -80 },
        speedX: { min: -22, max: 22 },
        scale: { start: 1.2, end: 0.2 },
        alpha: { start: 0.95, end: 0 },
        tint: [0xfde047, 0xfb923c, 0xff4a1c, 0xdc2626],
        frequency: 40,
        emitting: false,
      }).setDepth(9.5); // behind the ball, so the champion stays readable and flames lick up around it
      em.addEmitZone({ type: 'random', source: this.fireZone[side], quantity: 1 } as never);
      this.fire[side] = em;
    }
    const r = this.rad(side) * AS;
    em.setPosition(x, y);
    this.fireZone[side].setTo(0, 0, r * 0.95);
    if (pct > 0) {
      // More stacks burning, hotter flames.
      em.frequency = Math.max(10, 32 - pct * 4);
      if (!em.emitting) em.start();
    } else if (em.emitting) em.stop();
  }

  /** Current body radius in arena units (grows for Pebble). */
  private rad(side: Side) {
    return this.ballParts[side]?.r || this.champs[side].body.radius;
  }

  /** Draw a ball at body radius `radius` (arena units): body and icon. */
  private sizeBall(side: Side, radius: number) {
    const parts = this.ballParts[side];
    if (Math.abs(parts.r - radius) < 0.05) return;
    parts.r = radius;
    const r = radius * AS;
    // No always-on reach ring: tap an ability tile to see its range (drawRange).
    parts.aura.clear();
    parts.body.clear();
    parts.body.fillStyle(0x15121f, 1).fillCircle(0, 0, r);
    parts.body.lineStyle(5, SIDE_COLOR[side], 1).strokeCircle(0, 0, r);
    // Gauntlet bosses: a gold rim, so they read as bosses at a glance.
    if (this.champs[side].boss) parts.body.lineStyle(3, 0xfde68a, 1).strokeCircle(0, 0, r + 4);
    parts.icon.setSize(r * 2 - 4);
    parts.flash.clear().fillStyle(0xffffff, 1).fillCircle(0, 0, r);
    if (parts.frame) sizeFrame(parts.frame, r * 2 + 6);
  }

  /**
   * A champion was hit: the token brightens for a moment and fades back (Roger, Dec 12). Kept light so a fast
   * attacker doesn't strobe; a new hit restarts the fade instead of stacking. Skills and crits flash a bit brighter.
   */
  private hitFlash(side: Side, strong: boolean) {
    if (this.a3) return;
    const parts = this.ballParts[side];
    parts.flashTw?.stop();
    parts.flash.setAlpha(strong ? 0.32 : 0.22);
    parts.flashTw = this.tweens.add({ targets: parts.flash, alpha: 0, duration: 160, ease: 'Quad.easeOut' });
  }

  private makeTiles(name: string, y: number, side: Side): SkillTiles {
    if (side === 0) text(this, 40, y + 58, 'tap to see\nits range', 12, '#6b6585');
    fitText(text(this, 40, y + 30, name, 18, hex(SIDE_COLOR[side]), { fontStyle: 'bold' }).setOrigin(0, 0.5), tileX(ATTACK) - 48);
    const labels = ['A1', 'A2', 'Ult'];
    const champ = this.champs[side];
    const icons = [SKILL_ICON[champ.skills[0].fx], SKILL_ICON[champ.skills[1].fx], champ.ult.icon];
    // Repainted only when a cooldown, the ult charge or the selected range changes (see drawState).
    const g = new CachedGraphics(this, `hud-tiles-${side}`, tileX(ATTACK) - 8, y - 8, tileX(2) + TILE_W + 16 - tileX(ATTACK), 76);
    const tap = (slot: number) => () => {
      const cur = this.rangeSel;
      this.selectRange(cur && cur.side === side && cur.slot === slot ? undefined : { side, slot });
    };
    // Basic attack tile, first in the row.
    const ax = tileX(ATTACK);
    text(this, ax + 40, y + 30, champ.auto?.orbit ? ({ boulder: '🪨', gears: '⚙️', tail: '🐉', staff: '🥢', sword: '🗡️' } as const)[champ.auto.orbit.look ?? 'sword'] : champ.auto?.projectile ? '🎯' : champ.auto?.look === 'dagger' ? '🔪' : '⚔️', 30).setOrigin(0.5);
    text(this, ax + 40, y + 74, 'Attack', 13, '#a59fc0').setOrigin(0.5);
    this.add.zone(ax - 8, y - 6, 96, 96).setOrigin(0).setData('keepRange', true).setInteractive({ useHandCursor: true }).on('pointerup', tap(ATTACK));
    const iconT: Phaser.GameObjects.Text[] = [];
    const cdText = [0, 1, 2].map((i) => {
      const x = tileX(i);
      iconT.push(text(this, x + 40, y + 30, icons[i], 34).setOrigin(0.5));
      const ups = (side === 0 ? session.battle!.playerBoard : session.battle!.enemyBoard).upgrades;
      text(this, x + 40, y + 74, i < 2 ? `${upgradedLabel(labels[i], ups, i)} · ${champ.skills[i].cost}💧` : upgradedLabel(ultTrigger(champ), ups, 2), 13, '#a59fc0').setOrigin(0.5);
      text(this, x + 40, y + 90, scalingTag(champ, i), 12, '#fde68a').setOrigin(0.5);
      this.add.zone(x - 8, y - 6, 96, 96).setOrigin(0).setData('keepRange', true).setInteractive({ useHandCursor: true }).on('pointerup', tap(i));
      return text(this, x + 40, y + 30, '', 30, '#ffffff', { fontStyle: 'bold', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(5);
    }) as SkillTiles['cdText'];
    return { g, cdText, icons: [iconT[0], iconT[1]], dragon: false, y };
  }

  // ---------- per-frame drawing ----------

  /** Snapshot interpolated at the current time. */
  private stateAt(): { s: Snapshot; pos: [number, number][]; wpn: (number | null)[] } {
    const snaps = session.battle!.result.snapshots;
    const f = this.elapsed / TICK;
    const i = Math.min(snaps.length - 1, Math.floor(f + 1e-6));
    const j = Math.min(snaps.length - 1, i + 1);
    const k = Math.min(1, Math.max(0, f - i));
    const a = snaps[i], b = snaps[j];
    const pos = [0, 1].map((sd) => [a.pos[sd][0] + (b.pos[sd][0] - a.pos[sd][0]) * k, a.pos[sd][1] + (b.pos[sd][1] - a.pos[sd][1]) * k]) as [number, number][];
    const wpn = [0, 1].map((sd) => {
      const w0 = a.wpn?.[sd], w1 = b.wpn?.[sd];
      return w0 == null ? null : w0 + ((w1 ?? w0) - w0) * k;
    });
    return { s: a, pos, wpn };
  }

  private screen(p: [number, number]) {
    if (this.a3) return this.a3.screen(p[0], p[1]);
    return { x: AX + p[0] * AS, y: AY + p[1] * AS };
  }

  // ---------- 3D arena ----------

  /** Loads the 3D arena for this fight. The fight holds until it is there; if it cannot be shown, the 2D arena plays. */
  private start3d() {
    const battle = session.battle!;
    const token = (this.a3token = {});
    this.a3wait = true;
    for (const o of this.flat) o.setVisible(false);
    this.loadingText = text(this, W / 2, (A3_TOP + A3_BOT) / 2, 'Entering the arena…', 22, '#a59fc0').setOrigin(0.5);
    const portrait = (id: string) => (this.textures.exists(champKey(id)) ? (this.textures.get(champKey(id)).getSourceImage() as TexImageSource) : undefined);
    const mine = () => this.a3token === token;
    void import('../arena3d/start')
      .then((m) => m.startArena3D({
        canvas: this.game.canvas, size: { w: W, h: H }, rect: { x: 0, y: A3_TOP, w: W, h: A3_BOT - A3_TOP },
        champions: [this.champs[0].id, this.champs[1].id], result: battle.result, seed: battle.seed,
        arena: arena3dFor(battle.seed), looks: this.looks, portraits: [portrait(this.champs[0].id), portrait(this.champs[1].id)],
      }))
      .then((a3) => {
        if (!mine()) return a3.dispose();
        this.a3 = a3;
        // The arena shows through this scene: only the HUD above and below it keeps a background.
        this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
        this.add.rectangle(0, 0, W, A3_TOP, HUD_BG).setOrigin(0).setDepth(-10);
        this.add.rectangle(0, A3_BOT, W, H - A3_BOT, HUD_BG).setOrigin(0).setDepth(-10);
        this.drawState();
      })
      .catch((err) => {
        if (!mine()) return;
        console.warn('3D arena unavailable, showing the 2D one', err);
        for (const o of this.flat) o.setVisible(true);
      })
      .finally(() => {
        if (!mine()) return;
        this.a3wait = false;
        this.loadingText?.destroy();
      });
  }

  /** Draws the 3D arena at the current moment. dt: real ms for its effects (0 holds them still). */
  private draw3d(dt: number) {
    this.a3frames++;
    this.a3?.frame(this.elapsed, dt);
  }

  /**
   * Burdock's grown plants (Roger, Dec 8): small, see-through markers on the floor where each plant sits in the bag.
   * They sit under the fighters and block nothing; a ring in the owner's colour tells the two gardens apart.
   */
  private makePlants() {
    this.plantMarks = [new Map(), new Map()];
    const battle = session.battle!;
    for (const side of [0, 1] as Side[]) {
      const board = side === 0 ? battle.playerBoard : battle.enemyBoard;
      for (const it of board?.items ?? []) {
        const def = ITEM_BY_ID[it.defId];
        if (!def?.plant) continue;
        const p = this.screen(plantSpot(it, side));
        const c = this.add.container(p.x, p.y).setDepth(2).setAlpha(0.62);
        const ring = this.add.graphics();
        ring.fillStyle(0x14301c, 0.55).fillCircle(0, 0, 21);
        ring.lineStyle(2, SIDE_COLOR[side], 0.7).strokeCircle(0, 0, 21);
        c.add(ring);
        c.add(this.textures.exists(artKey(def.id)) ? this.add.image(0, 0, artKey(def.id)).setDisplaySize(36, 36) : text(this, 0, 0, def.icon, 24).setOrigin(0.5));
        this.plantMarks[side].set(it.uid, c);
      }
    }
  }

  /** A plant fires its active: its marker swells and a green ring spreads from it; a beam plant draws its beam to the enemy. */
  private plantBloom(e: Extract<BattleEvent, { kind: 'bloom' }>) {
    const c = this.plantMarks[e.side].get(e.uid);
    const p = this.screen([e.x, e.y]);
    if (c) {
      this.tweens.killTweensOf(c);
      c.setScale(1).setAlpha(1);
      this.tweens.add({ targets: c, scale: 1.5, duration: 160, yoyo: true, ease: 'Sine.easeOut', onComplete: () => c.setScale(1) });
      this.tweens.add({ targets: c, alpha: 0.62, duration: 700, delay: 250 });
    }
    const g = this.add.graphics().setDepth(9).setPosition(p.x, p.y);
    const o = { r: 18, a: 0.9 };
    this.tweens.add({
      targets: o, r: 54, a: 0, duration: 420, ease: 'Cubic.easeOut',
      onUpdate: () => g.clear().lineStyle(4, 0x86efac, o.a).strokeCircle(0, 0, o.r),
      onComplete: () => g.destroy(),
    });
    if (ITEM_BY_ID[e.plant]?.plant?.active.kind === 'beam') {
      const f = this.ballPos((1 - e.side) as Side);
      const l = this.add.graphics().setDepth(14);
      l.lineStyle(12, 0xfb7185, 0.45).lineBetween(p.x, p.y, f.x, f.y);
      l.lineStyle(5, 0xffe4e6, 0.95).lineBetween(p.x, p.y, f.x, f.y);
      this.tweens.add({ targets: l, alpha: 0, duration: 380, onComplete: () => l.destroy() });
    }
  }

  /** Leechvine: a thorny vine sags between Burdock and the enemy while it is held. */
  private drawVines() {
    const g = this.vineG;
    g.clear();
    for (const side of [0, 1] as Side[]) {
      if (this.elapsed > this.vineUntil[side]) continue;
      const a = this.ballPos(side), b = this.ballPos((1 - side) as Side);
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d;
      const pts: Phaser.Math.Vector2[] = [];
      const N = 14;
      for (let i = 0; i <= N; i++) {
        const u = i / N, wob = Math.sin(u * Math.PI * 3 + this.elapsed * 14) * 7 * Math.sin(u * Math.PI);
        pts.push(new Phaser.Math.Vector2(a.x + dx * u + nx * wob, a.y + dy * u + ny * wob));
      }
      g.lineStyle(9, 0x14532d, 0.9).strokePoints(pts);
      g.lineStyle(5, 0x4ade80, 1).strokePoints(pts);
      // Thorns along the vine.
      g.fillStyle(0xbbf7d0, 1);
      for (let i = 2; i < N; i += 3) g.fillTriangle(pts[i].x + nx * 9, pts[i].y + ny * 9, pts[i].x - dx / d * 4, pts[i].y - dy / d * 4, pts[i].x + dx / d * 4, pts[i].y + dy / d * 4);
    }
  }

  /** Flytrap: two rows of teeth snap shut on the enemy. */
  private chomp(side: Side) {
    const foe = (1 - side) as Side;
    const g = this.add.graphics().setDepth(14);
    const o = { t: 0 };
    const draw = () => {
      const p = this.ballPos(foe), R = this.rad(foe) * AS + 22;
      const open = Math.max(0, 1 - o.t / 0.45), fade = 1 - Math.max(0, o.t - 0.6) / 0.4;
      g.clear();
      for (const sgn of [-1, 1]) {
        const y = p.y + sgn * (R * 0.15 + R * 0.95 * open);
        // Jaw: a green half disc with white teeth pointing at the enemy.
        g.fillStyle(0x15803d, 0.55 * fade).slice(p.x, y, R, sgn < 0 ? Math.PI : 0, sgn < 0 ? 2 * Math.PI : Math.PI, false).fillPath();
        g.fillStyle(0xf8fafc, fade);
        for (let k = -3; k <= 3; k++) {
          const x = p.x + (k * R) / 3.6;
          g.fillTriangle(x - R / 9, y, x + R / 9, y, x, y - sgn * R * 0.3);
        }
      }
    };
    this.tweens.add({ targets: o, t: 1, duration: 420, onUpdate: draw, onComplete: () => g.destroy() });
  }

  private drawState() {
    const { s, pos, wpn } = this.stateAt();
    for (const side of [0, 1] as Side[]) {
      const b = this.bars[side];
      const x0 = BAR_X, bw = W - 30 - x0, y = b.y + 10;
      const hpNow = Math.max(0, s.hp[side]), shield = Math.max(0, s.shield[side]);
      // The bar holds max HP, or HP + shield when that is more, so a shield always shows at its true size.
      const barMax = Math.max(s.maxHp[side], hpNow + shield);
      const manaMax = this.champs[side].mana.max;
      const markThr = s.mark?.[side] ?? 0;
      b.g.draw(`${s.hp[side]}|${s.maxHp[side]}|${s.shield[side]}|${s.mana[side]}|${markThr}`, (g) => {
        g.fillStyle(0x3b1a1a, 1).fillRoundedRect(x0, y, bw, 24, 8);
        // The shield is a full-height pale block that carries on from the end of the HP (Roger, Dec 22).
        if (shield > 0) g.fillStyle(C.shieldBar, 1).fillRoundedRect(x0, y, (bw * (hpNow + shield)) / barMax, 24, 8);
        g.fillStyle(C.hp, 1).fillRoundedRect(x0, y, Math.max(0.001, (bw * hpNow) / barMax), 24, shield > 0 ? { tl: 8, bl: 8, tr: 0, br: 0 } : 8);
        // tick marks every 50 HP, like hearts
        g.fillStyle(0x0e0c16, 0.6);
        for (let hp = 50; hp < barMax; hp += 50) g.fillRect(x0 + (bw * hp) / barMax - 1, y, 2, 24);
        // Demo and Close's mark: a gold line where the execute kicks in.
        if (markThr > 0) g.fillStyle(0xfacc15, 1).fillRect(x0 + (bw * markThr * s.maxHp[side]) / barMax - 2, y - 3, 4, 30);
        g.fillStyle(0x1e2a4a, 1).fillRoundedRect(x0, y + 28, bw, 8, 4);
        g.fillStyle(0x60a5fa, 1).fillRoundedRect(x0, y + 28, Math.max(0.001, (bw * s.mana[side]) / manaMax), 8, 4);
      });
      b.hpText.setText(`${s.hp[side]} / ${s.maxHp[side]}`);
      b.statText.setText(`🛡️ ${s.armor[side]}   🧿 ${s.mr[side]}   🔷 ${s.shield[side]}   💧 ${s.mana[side]}`);
      // Tar Pot (Roger, Dec 6): unlit oil stacks wait for a mine hit; lit ones burn, and the fighter is on fire meanwhile.
      const oil = s.oil?.[side] ?? 0;
      const fire = s.tarFire?.[side] ?? 0;
      const key = `${oil}|${fire}|${markThr}`;
      if (key !== b.oilKey) {
        const parts = [oil > 0 ? `🛢️ Oil ×${oil}` : '', fire > 0 ? `🔥 ${fire}%/s` : '', markThr > 0 ? `💲 Executes at ${Math.round(markThr * 100)}%` : ''].filter(Boolean);
        b.oilText.setText(parts.join('  ')).setVisible(parts.length > 0).setBackgroundColor(fire > 0 ? '#5a1d0c' : '#4a2f14');
        if (oil > b.oil) this.tweens.add({ targets: b.oilText, scale: { from: 1.35, to: 1 }, duration: 220, ease: 'Back.Out' });
        b.oilKey = key;
        b.oil = oil;
      }

      // In 3D the (hidden) ball marks the middle of the champion's body on screen: numbers and 2D effects pop there.
      const p = this.a3 ? this.a3.bodyScreen(side) : this.screen(pos[side]);
      this.balls[side].setPosition(p.x, p.y);
      this.sizeBall(side, s.size?.[side] ?? this.champs[side].body.radius);
      if (!this.a3) this.trails[side]?.update(p.x, p.y, this.rad(side) * AS);
      // Burning from Searra's fire shows the same flames as tar burn.
      if (!this.a3) this.drawFire(side, p.x, p.y, (s.tarFire?.[side] ?? 0) + 3 * (s.scorch?.burn[side] ?? 0));
      this.drawMark(side, p.x, p.y, markThr);
      const ring = this.shieldRing[side];
      ring.clear();
      const dragon = !!s.scorch?.dragon[side];
      if (dragon && !this.in3d(side)) this.drawDragonForm(ring, side, p.x, p.y);
      // Dragonborn (Roger): her token and HUD portrait become a red dragon while it lasts.
      if (dragon !== this.dragonArt[side]) {
        this.dragonArt[side] = dragon;
        const art = dragon ? `${this.champs[side].id}_dragon` : undefined;
        this.ballParts[side].icon.setArt(art);
        this.hudIcon[side]?.setArt(art);
      }
      if (s.shield[side] > 0) ring.lineStyle(4, C.shield, 0.9).strokeCircle(p.x, p.y, this.rad(side) * AS + 6);

      const t = this.tiles[side];
      // Dragonborn (Searra): A1 and A2 show the dragon skills while it lasts.
      const ds = this.champs[side].dragonSkills;
      if (ds && dragon !== t.dragon) {
        t.dragon = dragon;
        const sks = dragon ? ds : this.champs[side].skills;
        t.icons[0].setText(SKILL_ICON[sks[0].fx]);
        t.icons[1].setText(SKILL_ICON[sks[1].fx]);
      }
      const cds = [0, 1].map((i) => s.cd[side][i]);
      const ch = s.ult?.[side] ?? 0;
      const sel = this.rangeSel?.side === side ? this.rangeSel : undefined;
      [0, 1, 2].forEach((i) => {
        t.cdText[i].setText(i < 2 ? (cds[i] > 0 ? String(Math.ceil(cds[i])) : '') : this.ultCount[side] ? `×${this.ultCount[side]}` : '');
      });
      // The ult charge only needs repainting when it moves by about a pixel.
      t.g.draw(`${cds[0] > 0}|${cds[1] > 0}|${Math.round(ch * 136)}|${sel?.slot ?? ''}|${dragon}`, (g) => {
        g.fillStyle(0x2a2440, 1).fillRoundedRect(tileX(ATTACK), t.y, TILE_W, 60, 10);
        g.lineStyle(2, SIDE_COLOR[side], 1).strokeRoundedRect(tileX(ATTACK), t.y, TILE_W, 60, 10);
        [0, 1, 2].forEach((i) => {
          const x = tileX(i);
          // In Dragonborn the ultimate is greyed out: it can't charge or fire until the form ends (Roger).
          const off = (i < 2 && cds[i] > 0) || (i === 2 && dragon);
          g.fillStyle(off ? 0x1b1828 : 0x2a2440, 1).fillRoundedRect(x, t.y, 80, 60, 10);
          if (i === 2 && !dragon) {
            // Ultimate charge fills the tile from the bottom as mana is spent on skills.
            if (ch > 0) g.fillStyle(0xc8a24a, 0.55).fillRect(x + 2, t.y + 58 - 56 * ch, 76, 56 * ch);
            g.fillStyle(0x0e0c16, 0.9).fillRect(x + 6, t.y + 52, 68, 4);
            g.fillStyle(0xfde68a, 1).fillRect(x + 6, t.y + 52, 68 * ch, 4);
          }
          g.lineStyle(2, off ? 0x3d3560 : i === 2 ? 0xc8a24a : SIDE_COLOR[side], 1).strokeRoundedRect(x, t.y, 80, 60, 10);
          if (i === 2 && dragon) g.fillStyle(0x0e0c16, 0.55).fillRoundedRect(x, t.y, 80, 60, 10);
        });
        if (sel) g.lineStyle(4, 0xffffff, 1).strokeRoundedRect(tileX(sel.slot) - 4, t.y - 4, TILE_W + 8, 68, 12);
      });
    }
    this.drawRange(pos);
    this.clock.setText(`${s.t.toFixed(1)}s`);
    this.drawProjectiles();
    this.drawVines();
    this.drawPets(s);
    // The 3D arena draws the rest itself.
    if (this.a3) return;
    this.drawChain(pos);
    this.drawWeapons(pos, wpn);
    this.drawClones(s);
    this.drawRocks();
    this.drawTraps();
    this.drawMines();
    this.drawBossStuff();
    this.drawDoom();
    this.drawScorch(s);
    this.drawBlades();
  }

  // ---------- Tilly's clockwork dog, Bolt ----------

  /**
   * Bolt: a small brass dog facing where he runs (or the enemy, when he sits still), with a wind-up key turning on his
   * back. His parts after Overwind lie on the floor glinting, and a
   * countdown floats under Tilly until he is rebuilt. The 3D arena has its own Bolt and parts: only the countdown shows there.
   */
  private drawPets(s: Snapshot) {
    const g = this.petG;
    if (!g) return;
    g.clear();
    const snaps = session.battle!.result.snapshots;
    const f = this.elapsed / TICK;
    const i = Math.min(snaps.length - 1, Math.floor(f + 1e-6));
    const j = Math.min(snaps.length - 1, i + 1);
    const k = Math.min(1, Math.max(0, f - i));
    const tt = this.elapsed;
    for (const [px, py, side] of snaps[i].parts ?? []) {
      if (this.in3d(side)) continue;
      const p = this.screen([px, py]);
      const n = (px * 7 + py * 3) % 3;
      const glint = 0.5 + 0.5 * Math.sin(tt * 5 + px);
      // The ring is the grab area: Tilly picks the part up once her body reaches it (Roger, Dec 22: bigger, easier to grab).
      const R = PART_REACH * AS, Z = 1.6;
      g.fillStyle(0xfcd34d, 0.18 + 0.12 * glint).fillCircle(p.x, p.y, R);
      g.lineStyle(3, SIDE_COLOR[side as Side], 0.75).strokeCircle(p.x, p.y, R);
      if (n === 0) fx2d.gear(g, p.x, p.y, 12 * Z, tt * 0.6 + px, 0xd4a64a, 0x7c5a1e);
      else if (n === 1) {
        // a coil spring
        g.lineStyle(4 * Z, 0xb8862e, 1);
        for (let c = 0; c < 4; c++) g.strokeEllipse(p.x + (-9 + c * 6) * Z, p.y, 6 * Z, 16 * Z);
      } else {
        // his head: a brass dome with an ear and an eye
        g.fillStyle(0x7c5a1e, 1).fillTriangle(p.x - 10 * Z, p.y - 4 * Z, p.x - 4 * Z, p.y - 16 * Z, p.x + 1 * Z, p.y - 5 * Z);
        g.fillStyle(0xd4a64a, 1).fillCircle(p.x, p.y, 10 * Z);
        g.fillStyle(0x1f1408, 1).fillCircle(p.x + 4 * Z, p.y - 2 * Z, 2.2 * Z);
      }
    }
    const next = snaps[j].pets ?? [];
    for (const q of snaps[i].pets ?? []) {
      const [bx, by, side, state] = q;
      if (this.in3d(side)) continue;
      const nb = next.find((r) => r[2] === side);
      const x = nb && Math.hypot(nb[0] - bx, nb[1] - by) < 80 ? bx + (nb[0] - bx) * k : bx;
      const y = nb && Math.hypot(nb[0] - bx, nb[1] - by) < 80 ? by + (nb[1] - by) * k : by;
      const p = this.screen([x, y]);
      const foe = this.ballPos((1 - side) as Side);
      const moving = nb && Math.hypot(nb[0] - bx, nb[1] - by) > 3;
      const ang = state >= 1 && moving ? Math.atan2(nb![1] - by, nb![0] - bx) : Math.atan2(foe.y - p.y, foe.x - p.x);
      this.drawDog(g, p.x, p.y, ang, side as Side, state, tt);
    }
    for (const sd of [0, 1] as Side[]) {
      const t = this.rebuildText[sd];
      if (!t) continue;
      const left = s.rebuild?.[sd] ?? 0;
      t.setVisible(left > 0);
      if (left > 0) {
        const b = this.ballPos(sd);
        t.setPosition(b.x, b.y + this.rad(sd) * AS + 18).setText(`🔧 ${left.toFixed(1)}s`);
      }
    }
  }

  private drawDog(g: Phaser.GameObjects.Graphics, x: number, y: number, ang: number, side: Side, state: number, tt: number) {
    const S = 1.25;
    const c = Math.cos(ang), sn = Math.sin(ang);
    const P = (fx: number, fy: number) => [x + (c * fx - sn * fy) * S, y + (sn * fx + c * fy) * S] as const;
    // Parked, he runs circles round his spot (Roger, Dec 22), so he trots then too.
    const run = state >= 1;
    // Running out or home: a speed streak behind him.
    if (state >= 2) {
      const [tx, ty] = P(-30, 0);
      g.lineStyle(10, 0xfcd34d, 0.25).lineBetween(tx, ty, x, y);
    }
    g.fillStyle(0x000000, 0.25).fillEllipse(x, y + 10 * S, 30 * S, 9 * S);
    // legs (trot while running)
    const step = run ? Math.sin(tt * 30) * 4 : 0;
    g.lineStyle(3.5 * S, 0x7c5a1e, 1);
    for (const [lx, sgn] of [[7, 1], [-7, -1]] as const) {
      for (const side2 of [-1, 1]) {
        const [ax, ay] = P(lx, side2 * 5);
        const [bx2, by2] = P(lx + step * sgn, side2 * 11);
        g.lineBetween(ax, ay, bx2, by2);
      }
    }
    // tail, wagging
    const wag = Math.sin(tt * (run ? 18 : 8)) * 5;
    const [t0x, t0y] = P(-12, 0), [t1x, t1y] = P(-20, wag);
    g.lineStyle(3 * S, 0xb8862e, 1).lineBetween(t0x, t0y, t1x, t1y);
    // body: a brass barrel with rivets
    const [bcx, bcy] = P(0, 0);
    g.fillStyle(0xb8862e, 1).fillCircle(bcx, bcy, 11 * S);
    g.fillStyle(0xd4a64a, 1).fillCircle(bcx - 2, bcy - 2, 8 * S);
    // head and snout
    const [hx, hy] = P(13, 0), [nx, ny] = P(19, 0);
    g.fillStyle(0xd4a64a, 1).fillCircle(hx, hy, 7.5 * S);
    g.fillStyle(0xb8862e, 1).fillCircle(nx, ny, 4 * S);
    g.fillStyle(0x1f1408, 1).fillCircle(...P(22, 0), 1.8 * S);
    // ears (one up, one floppy)
    const [e1x, e1y] = P(10, -6), [e2x, e2y] = P(14, -11), [e3x, e3y] = P(16, -5);
    g.fillStyle(0x7c5a1e, 1).fillTriangle(e1x, e1y, e2x, e2y, e3x, e3y);
    // eye: glows in the owner's colour
    g.fillStyle(SIDE_COLOR[side], 1).fillCircle(...P(15, 3), 2 * S);
    // collar
    g.lineStyle(2, SIDE_COLOR[side], 1).lineBetween(...P(8, -6), ...P(8, 6));
    // wind-up key on his back
    const [kx, ky] = P(-3, 0);
    const spin = tt * 6;
    const kc = Math.cos(spin) * 7 * S, ks = Math.sin(spin) * 3 * S;
    g.lineStyle(2.5, 0x5b4214, 1).lineBetween(kx - kc, ky - ks - 6, kx + kc, ky + ks - 6);
    g.fillStyle(0xfcd34d, 1).fillCircle(kx - kc, ky - ks - 6, 3).fillCircle(kx + kc, ky + ks - 6, 3);
  }

  // ---------- Searra's fire ----------

  /** Lit cells per side (from the sim's 'fire' events), and their indices for embers. */
  private fireCells: [Uint8Array, Uint8Array] = [new Uint8Array(0), new Uint8Array(0)];
  private fireList: number[] = [];
  /** The whole fire layer: one image, repainted only when more cells have caught fire (at most a few times a second). */
  private fireLayer?: CachedGraphics;
  private firePainted = -1;
  private firePaintAt = -Infinity;
  private embers?: Phaser.GameObjects.Particles.ParticleEmitter;

  private makeFireLayer() {
    this.fireCells = [new Uint8Array(FIRE_COLS * FIRE_ROWS), new Uint8Array(FIRE_COLS * FIRE_ROWS)];
    this.fireList = [];
    this.firePainted = -1;
    this.firePaintAt = -Infinity;
    this.fireLayer = undefined;
    this.embers = undefined;
    if (!this.champs.some((c) => c.scorch)) return;
    this.fireLayer = new CachedGraphics(this, 'fire-layer', AX, AY, ARENA.w * AS, ARENA.h * AS);
    this.fireLayer.image.setDepth(2);
    this.fireLayer.draw('0', () => {});
  }

  private addFire(side: Side, cells: number[]) {
    const grid = this.fireCells[side];
    for (const k of cells) {
      if (!this.fireCells[0][k] && !this.fireCells[1][k]) this.fireList.push(k);
      grid[k] = 1;
    }
  }

  /** Small per-cell variation so the fire looks ragged, not like a grid. */
  private static cellJitter(k: number) {
    let h = Math.imul(k ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    return (h % 1000) / 1000;
  }

  /**
   * The burning floor: one cached image (repainted when more cells catch fire, at most 5 times a second), a cheap flicker
   * on the whole image, a few embers drifting up from random burning cells, and any Flame Waves rolling out.
   */
  private drawScorch(s: Snapshot) {
    const layer = this.fireLayer;
    if (!layer) return;
    const n = this.fireList.length;
    if (n !== this.firePainted && (this.elapsed - this.firePaintAt >= 0.2 || this.elapsed >= session.battle!.result.duration)) {
      this.firePainted = n;
      this.firePaintAt = this.elapsed;
      const cs = FIRE_CELL * AS;
      layer.draw(String(n), (g) => {
        // Glow, flame and hot core passes on top, jittered so neighbouring cells blend into one ragged patch.
        // Searra against Searra: the opponent's fire is violet, so the two floors can be told apart. Where both
        // burn, cells go to one or the other.
        const mirror = !!this.champs[0].scorch && !!this.champs[1].scorch;
        const theirs = (k: number) => mirror && !!this.fireCells[1][k] && (!this.fireCells[0][k] || BattleScene.cellJitter(k + 977) < 0.5);
        const pass = (color: number, violet: number, alpha: number, size: number, vary: number, skip = 0) => {
          for (const k of this.fireList) {
            const j = BattleScene.cellJitter(k);
            if (j < skip) continue; // flames on some cells only, so it doesn't read as a grid
            const x = AX + ((k % FIRE_COLS) + 0.5) * cs + (j - 0.5) * cs * 0.3, y = AY + (Math.floor(k / FIRE_COLS) + 0.5) * cs + (0.5 - j) * cs * 0.3;
            g.fillStyle(theirs(k) ? violet : color, alpha);
            g.fillCircle(x, y, cs * (size + vary * j));
          }
        };
        // A solid smouldering floor under every burning cell (no overlaps, so it stays even), softened at the edges by the glow.
        for (const k of this.fireList) {
          g.fillStyle(theirs(k) ? 0x3b1a7f : 0x7f1d1d, 0.42);
          g.fillRect(AX + (k % FIRE_COLS) * cs, AY + Math.floor(k / FIRE_COLS) * cs, cs + 0.5, cs + 0.5);
        }
        pass(0xb91c1c, 0x6d28d9, 0.2, 0.85, 0.15);
        pass(0xea580c, 0xa855f7, 0.3, 0.34, 0.22);
        pass(0xfbbf24, 0xe9d5ff, 0.32, 0.12, 0.14, 0.65);
      });
    }
    // One cheap flicker on the whole layer instead of animating each flame.
    layer.image.setAlpha(0.82 + 0.1 * Math.sin(this.elapsed * 9) + 0.06 * Math.sin(this.elapsed * 23));
    if (n > 0 && !this.embers) {
      this.flameTexture();
      const list = this.fireList, cs = FIRE_CELL * AS;
      const source = {
        getRandomPoint: (pt: Phaser.Types.Math.Vector2Like) => {
          const k = list[Math.floor(Math.random() * list.length)];
          pt.x = AX + ((k % FIRE_COLS) + Math.random()) * cs;
          pt.y = AY + (Math.floor(k / FIRE_COLS) + Math.random()) * cs;
          return pt;
        },
      };
      this.embers = this.add.particles(0, 0, 'tar-flame', {
        lifespan: { min: 500, max: 800 },
        speedY: { min: -70, max: -35 },
        speedX: { min: -12, max: 12 },
        scale: { start: 0.45, end: 0.05 },
        alpha: { start: 0.85, end: 0 },
        tint: [0xfde047, 0xfb923c, 0xff4a1c],
        frequency: 90,
      }).setDepth(2.5);
      this.embers.addEmitZone({ type: 'random', source } as never);
    }
    // More of the floor burning, a few more embers (still only a handful on screen).
    if (this.embers) this.embers.frequency = Math.max(35, 90 - n / 8);
    // Flame Waves: a rolling wall of fire.
    const g = this.rockG;
    for (const [x0, y0, x1, y1] of s.scorch?.waves ?? []) {
      const a = this.screen([x0, y0]), b = this.screen([x1, y1]);
      const fl = 0.8 + 0.2 * Math.sin(this.elapsed * 21);
      g.lineStyle(34 * AS, 0xb91c1c, 0.4 * fl).lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(20 * AS, 0xff7a1a, 0.7 * fl).lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(7 * AS, 0xffd84d, 0.9).lineBetween(a.x, a.y, b.x, b.y);
      for (let k = 0; k <= 8; k++) {
        const f = k / 8;
        const fx = a.x + (b.x - a.x) * f, fy = a.y + (b.y - a.y) * f;
        const h = (14 + 10 * Math.sin(this.elapsed * 17 + k * 1.9)) * AS * 1.5;
        g.fillStyle(0xff9a3d, 0.6).fillTriangle(fx - 8, fy, fx + 8, fy, fx, fy - h);
      }
    }
  }

  /** Dragonborn: leathery wings out to either side of the ball and a hot glow around it. */
  private drawDragonForm(g: Phaser.GameObjects.Graphics, side: Side, x: number, y: number) {
    const r = this.rad(side) * AS;
    const flap = Math.sin(this.elapsed * 8) * 0.25;
    g.fillStyle(0xff7a1a, 0.18).fillCircle(x, y, r + 14);
    g.lineStyle(4, 0xff7a1a, 0.9).strokeCircle(x, y, r + 5);
    for (const dir of [-1, 1]) {
      const bx = x + dir * r * 0.8, by = y - r * 0.2;
      const tx = x + dir * r * 2.1, ty = y - r * (0.9 + flap);
      g.fillStyle(0x8f1d1d, 0.95).fillTriangle(bx, by, tx, ty, x + dir * r * 1.6, y + r * (0.4 - flap * 0.5));
      g.lineStyle(3, 0x3b0a0a, 1).strokeTriangle(bx, by, tx, ty, x + dir * r * 1.6, y + r * (0.4 - flap * 0.5));
    }
  }

  /** Fury Wing: a half-circle claw sweep, then a cone of fire rolling out past it. */
  private cleaveArc(side: Side) {
    const foe = (1 - side) as Side;
    const a0 = this.ballPos(side), b0 = this.ballPos(foe);
    const ang = Math.atan2(b0.y - a0.y, b0.x - a0.x);
    const sk = this.champs[side].dragonSkills?.find((k) => k.cleave);
    const R = (this.rad(side) + (sk?.cleave?.breath ?? 190)) * AS;
    const g = this.add.graphics().setDepth(8);
    const o = { k: 0 };
    this.tweens.add({
      targets: o, k: 1, duration: 450 / this.speed, ease: 'Cubic.easeOut',
      onUpdate: () => {
        const p = this.ballPos(side);
        g.clear();
        const fade = 1 - Math.max(0, o.k - 0.5) * 2;
        g.fillStyle(0xff7a1a, 0.35 * fade).slice(p.x, p.y, R * o.k, ang - Math.PI / 2, ang + Math.PI / 2).fillPath();
        g.fillStyle(0xffd84d, 0.45 * fade).slice(p.x, p.y, R * o.k * 0.55, ang - Math.PI / 2, ang + Math.PI / 2).fillPath();
        g.lineStyle(6, 0xfff1b0, 0.9 * fade).beginPath().arc(p.x, p.y, (this.rad(side) * AS + 40) * Math.min(1, o.k * 2), ang - Math.PI / 2, ang + Math.PI / 2).strokePath();
      },
      onComplete: () => g.destroy(),
    });
  }

  /** The soft teardrop flame used by burning fighters and embers (white, tinted by the emitters). */
  private flameTexture() {
    if (this.textures.exists('tar-flame')) return;
    const g = this.make.graphics({}, false);
    g.fillStyle(0xffffff, 0.35).fillCircle(16, 26, 14);
    g.fillStyle(0xffffff, 1).fillCircle(16, 28, 10).fillTriangle(6, 26, 26, 26, 16, 2);
    g.generateTexture('tar-flame', 32, 40);
    g.destroy();
  }

  /** Each side's Runic Snare (at most one at a time): the band of runes and the star turning against it. */
  private runes: { band: Phaser.GameObjects.Image; star: Phaser.GameObjects.Image; key: string; since: number }[] = [];

  private makeRunes() {
    const art = runeRing();
    const image = (key: string, c: HTMLCanvasElement) => {
      if (!this.textures.exists(key)) this.textures.addCanvas(key, c);
      return this.add.image(0, 0, key).setDepth(2.9);
    };
    return { band: image('rune-band', art.band), star: image('rune-star', art.star), key: '', since: 0 };
  }

  /**
   * Hektor's zones. Runic Snares: a turning ring of runes (ui/runeRing.ts). Fire walls and pools: flickering orange flame.
   * Doom Laser: a thin pulsing red warning line, then a thick red beam with a white-hot core. Orbital Laser: a red target
   * circle with crosshairs whose inner ring closes in as the countdown runs out.
   */
  private drawDoom() {
    const snaps = session.battle!.result.snapshots;
    const i = Math.min(snaps.length - 1, Math.floor(this.elapsed / TICK + 1e-6));
    const d = snaps[i].doom;
    this.runes.forEach((ring, side) => {
      if (d?.fields?.some((z) => z[3] === side)) return;
      ring.band.setVisible(false);
      ring.star.setVisible(false);
      ring.key = '';
    });
    if (!d) return;
    const g = this.rockG;
    const tt = this.elapsed;
    for (const [x, y, r, side] of d.fields ?? []) {
      const p = this.screen([x, y]);
      const ring = (this.runes[side] ??= this.makeRunes());
      if (ring.key !== `${x}:${y}`) {
        ring.key = `${x}:${y}`;
        ring.since = tt;
      }
      const span = r * AS * RUNE_SPAN * ringOpen(tt - ring.since);
      ring.band.setVisible(true).setPosition(p.x, p.y).setDisplaySize(span, span).setRotation(tt * RUNE_SPIN);
      ring.star.setVisible(true).setPosition(p.x, p.y).setDisplaySize(span, span).setRotation(tt * STAR_SPIN);
      // whose snare it is
      g.lineStyle(2, SIDE_COLOR[side], 0.5).strokeCircle(p.x, p.y, r * AS + 3);
    }
    const flick = 0.75 + 0.25 * Math.sin(tt * 23);
    for (const [x0, y0, x1, y1] of d.walls ?? []) {
      const a = this.screen([x0, y0]), b = this.screen([x1, y1]);
      g.lineStyle(30 * AS, 0xb91c1c, 0.35 * flick).lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(18 * AS, 0xff7a1a, 0.6 * flick).lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(6 * AS, 0xffd84d, 0.8 * flick).lineBetween(a.x, a.y, b.x, b.y);
      // a few flame tongues along the wall
      const n = 6;
      for (let k = 0; k <= n; k++) {
        const f = k / n;
        const fx = a.x + (b.x - a.x) * f, fy = a.y + (b.y - a.y) * f;
        const h = (10 + 8 * Math.sin(tt * 17 + k * 1.7)) * AS * 1.4;
        g.fillStyle(0xff9a3d, 0.55).fillTriangle(fx - 6, fy, fx + 6, fy, fx, fy - h);
      }
    }
    for (const [x, y, r] of d.pools ?? []) {
      const p = this.screen([x, y]);
      g.fillStyle(0xb91c1c, 0.3 * flick).fillCircle(p.x, p.y, r * AS);
      g.fillStyle(0xff7a1a, 0.35 * flick).fillCircle(p.x, p.y, r * AS * 0.7);
      g.fillStyle(0xffd84d, 0.4 * flick).fillCircle(p.x, p.y, r * AS * 0.35);
    }
    for (const [x0, y0, x1, y1, , firing] of d.beams ?? []) {
      const a = this.screen([x0, y0]), b = this.screen([x1, y1]);
      if (firing) {
        g.lineStyle(34 * AS, 0xef4444, 0.45).lineBetween(a.x, a.y, b.x, b.y);
        g.lineStyle(18 * AS, 0xf87171, 0.85).lineBetween(a.x, a.y, b.x, b.y);
        g.lineStyle(7 * AS, 0xfff1f0, 1).lineBetween(a.x, a.y, b.x, b.y);
      } else {
        const pulse = 0.4 + 0.4 * Math.abs(Math.sin(tt * 20));
        g.lineStyle(4, 0xef4444, pulse).lineBetween(a.x, a.y, b.x, b.y);
        g.fillStyle(0xef4444, pulse).fillCircle(b.x, b.y, 6);
      }
    }
    for (const [x, y, r, , prog] of d.reticles ?? []) {
      const p = this.screen([x, y]);
      const R = r * AS;
      const blink = Math.sin(tt * (10 + prog * 20)) > 0 ? 1 : 0.55;
      g.fillStyle(0xef4444, 0.1 + 0.15 * prog).fillCircle(p.x, p.y, R);
      g.lineStyle(4, 0xef4444, blink).strokeCircle(p.x, p.y, R);
      g.lineStyle(3, 0xfca5a5, 0.9).strokeCircle(p.x, p.y, Math.max(6, R * (1 - prog)));
      g.lineStyle(2, 0xef4444, 0.9);
      g.lineBetween(p.x - R - 10, p.y, p.x - R * 0.4, p.y);
      g.lineBetween(p.x + R * 0.4, p.y, p.x + R + 10, p.y);
      g.lineBetween(p.x, p.y - R - 10, p.x, p.y - R * 0.4);
      g.lineBetween(p.x, p.y + R * 0.4, p.x, p.y + R + 10);
    }
  }

  /** Orbital Laser landing: a beam from the top of the arena onto the circle, then a red blast. */
  private orbitalBeam(x: number, y: number, r: number, hit: boolean) {
    if (this.a3) return;
    const p = this.screen([x, y]);
    const R = r * AS;
    const g = this.add.graphics().setDepth(17);
    const o = { w: 1, a: 1 };
    this.tweens.add({
      targets: o, w: 0, a: 0, duration: 420, ease: 'Cubic.easeIn',
      onUpdate: () => {
        g.clear();
        g.fillStyle(0xef4444, 0.5 * o.a).fillRect(p.x - R * 0.7 * o.w, AY, R * 1.4 * o.w, p.y - AY);
        g.fillStyle(0xfff1f0, 0.9 * o.a).fillRect(p.x - R * 0.22 * o.w, AY, R * 0.44 * o.w, p.y - AY);
        g.fillStyle(0xef4444, 0.45 * o.a).fillCircle(p.x, p.y, R * (1.3 - 0.3 * o.w));
        g.lineStyle(6, 0xfff1f0, o.a).strokeCircle(p.x, p.y, R * (1.3 - 0.3 * o.w));
      },
      onComplete: () => g.destroy(),
    });
    this.burst(p.x, p.y, 0xef4444, hit ? 14 : 6);
    this.cameras.main.shake(hit ? 200 : 100, hit ? 0.008 : 0.003);
  }

  /**
   * Varrie's blades: small swords stuck point-down in the floor (tilted a little, a shadow at the base), in the owner's colour at
   * the hilt. During Blade Recall they fly back to him point first, with a bright streak behind them.
   */
  private drawBlades() {
    const snaps = session.battle!.result.snapshots;
    const f = this.elapsed / TICK;
    const i = Math.min(snaps.length - 1, Math.floor(f + 1e-6));
    const j = Math.min(snaps.length - 1, i + 1);
    const k = Math.min(1, Math.max(0, f - i));
    const bs = snaps[i].blades;
    if (!bs) return;
    const next = new Map((snaps[j].blades ?? []).map((b) => [b[4], b]));
    const g = this.rockG;
    for (const [bx, by, side, flying, id] of bs) {
      const nb = next.get(id);
      const x = nb ? bx + (nb[0] - bx) * k : bx, y = nb ? by + (nb[1] - by) * k : by;
      const p = this.screen([x, y]);
      const col = SIDE_COLOR[side as Side];
      if (flying) {
        const o = this.ballPos(side as Side);
        const ang = Math.atan2(o.y - p.y, o.x - p.x);
        const c = Math.cos(ang), sn = Math.sin(ang);
        g.lineStyle(10, 0xe2e8f0, 0.18).lineBetween(p.x - c * 70, p.y - sn * 70, p.x, p.y);
        g.lineStyle(3, 0xffffff, 0.5).lineBetween(p.x - c * 46, p.y - sn * 46, p.x, p.y);
        this.drawBlade(g, p.x, p.y, ang, 48, col, 1);
      } else {
        // Stuck in the ground: tip down, tilted by its id so a cluster doesn't look stamped.
        const tilt = ((id * 37) % 40 - 20) * (Math.PI / 180);
        g.fillStyle(0x000000, 0.28).fillEllipse(p.x, p.y + 2, 28, 9);
        this.drawBlade(g, p.x, p.y + 2, Math.PI / 2 + tilt, 46, col, 0.95, 0.55);
      }
    }
  }

  /** A short sword with its tip at (x, y) pointing along `ang`; `show` is how much of it is above ground (stuck blades). */
  private drawBlade(g: Phaser.GameObjects.Graphics, x: number, y: number, ang: number, len: number, hilt: number, alpha: number, show = 1) {
    const c = Math.cos(ang), s = Math.sin(ang);
    const at = (along: number, side: number) => ({ x: x + c * along - s * side, y: y + s * along + c * side });
    const blade = len * 0.72, w = len * 0.09;
    const b0 = at(-blade * (1 - (1 - show)), 0);
    // blade: a long thin diamond from the guard to the tip
    const g1 = at(-blade, w), g2 = at(-blade, -w), m1 = at(-blade * 0.25, w * 0.9), m2 = at(-blade * 0.25, -w * 0.9);
    const visTip = show < 1 ? at(-blade * (1 - show), 0) : { x, y };
    g.fillStyle(0xcbd5e1, alpha).fillTriangle(g1.x, g1.y, g2.x, g2.y, m1.x, m1.y).fillTriangle(g2.x, g2.y, m1.x, m1.y, m2.x, m2.y);
    g.fillTriangle(m1.x, m1.y, m2.x, m2.y, visTip.x, visTip.y);
    g.lineStyle(1.5, 0x64748b, alpha).lineBetween(g1.x, g1.y, m1.x, m1.y).lineBetween(g2.x, g2.y, m2.x, m2.y);
    g.lineStyle(1.5, 0xffffff, 0.6 * alpha).lineBetween(at(-blade, 0).x, at(-blade, 0).y, b0.x, b0.y);
    // guard and grip in the owner's colour, pommel at the end
    const q1 = at(-blade, w * 3), q2 = at(-blade, -w * 3);
    g.lineStyle(4, 0x8b6b3d, alpha).lineBetween(q1.x, q1.y, q2.x, q2.y);
    const h0 = at(-blade, 0), h1 = at(-len, 0);
    g.lineStyle(5, hilt, alpha).lineBetween(h0.x, h0.y, h1.x, h1.y);
    g.fillStyle(0xfbbf24, alpha).fillCircle(h1.x, h1.y, w * 1.4);
  }

  /**
   * My Best Weapon: the weapon from the bag (its item art) whips once around Varrie, handle at her edge, with a pale arc trailing
   * behind it out to the swing's reach. No weapon (or art not loaded yet): a steel arc and a fist.
   */
  private weaponSwing(side: Side, weapon: string | null, reach: number, counter: boolean) {
    if (this.in3d(side)) return;
    const foe = (1 - side) as Side;
    const start = Math.atan2(this.ballPos(foe).y - this.ballPos(side).y, this.ballPos(foe).x - this.ballPos(side).x) - Math.PI * (counter ? 0.5 : 1);
    const sweep = counter ? Math.PI : Math.PI * 2;
    const R0 = this.rad(side) * AS;
    const R1 = (this.rad(side) + reach) * AS;
    const trail = this.add.graphics().setDepth(11);
    let img: Phaser.GameObjects.Image | null = null;
    let turn = 0;
    if (weapon && this.textures.exists(artKey(weapon))) {
      img = this.add.image(0, 0, artKey(weapon)).setDepth(12);
      // Grip at Varrie's edge, blade pointing out along the swing (see WEAPON_GRIP).
      const vertical = img.height > img.width;
      const grip = WEAPON_GRIP[weapon] ?? (vertical ? { x: 0.5, y: 1, deg: -90 } : { x: 0, y: 0.5, deg: 0 });
      img.setOrigin(grip.x, grip.y);
      turn = -grip.deg * Math.PI / 180;
      // Scale so the weapon's length along the blade spans the swing.
      const dx = Math.abs(Math.cos(turn)), dy = Math.abs(Math.sin(turn));
      const along = Math.min(dx > 1e-3 ? img.width / dx : Infinity, dy > 1e-3 ? img.height / dy : Infinity);
      img.setScale((R1 - R0 + 10) / along);
    }
    const fist = !img ? text(this, 0, 0, weapon ? ITEM_BY_ID[weapon]?.icon ?? '⚔️' : '👊', 34).setOrigin(0.5).setDepth(12) : null;
    const o = { t: 0 };
    this.tweens.add({
      targets: o, t: 1, duration: counter ? 220 : 340, ease: 'Cubic.easeOut',
      onUpdate: () => {
        const c = this.ballPos(side);
        const a = start + sweep * o.t;
        trail.clear();
        const fade = 1 - Math.max(0, o.t - 0.7) / 0.3;
        const from = Math.max(start, a - Math.PI * 0.9);
        trail.fillStyle(counter ? 0x93c5fd : 0xe2e8f0, 0.22 * fade);
        trail.beginPath();
        trail.arc(c.x, c.y, R1, from, a, false);
        trail.arc(c.x, c.y, R0, a, from, true);
        trail.closePath().fillPath();
        trail.lineStyle(4, 0xffffff, 0.75 * fade);
        trail.beginPath().arc(c.x, c.y, R1, from, a, false).strokePath();
        if (img) img.setPosition(c.x + Math.cos(a) * R0, c.y + Math.sin(a) * R0).setRotation(a + turn).setAlpha(fade);
        if (fist) fist.setPosition(c.x + Math.cos(a) * (R1 - 14), c.y + Math.sin(a) * (R1 - 14)).setAlpha(fade);
      },
      onComplete: () => { trail.destroy(); img?.destroy(); fist?.destroy(); },
    });
  }

  /** Blade Recall's finishing slash: a big white crescent cut across the enemy. */
  private recallSlash(side: Side) {
    if (this.in3d(side)) return;
    const foe = (1 - side) as Side;
    const g = this.add.graphics().setDepth(13);
    const o = { t: 0 };
    const a0 = Math.random() * Math.PI;
    this.cameras.main.shake(120, 0.005);
    this.tweens.add({
      targets: o, t: 1, duration: 260, ease: 'Cubic.easeOut',
      onUpdate: () => {
        const p = this.ballPos(foe);
        const L = this.rad(foe) * AS + 60;
        const c = Math.cos(a0), s = Math.sin(a0);
        const k = Math.min(1, o.t * 1.6), fade = 1 - Math.max(0, o.t - 0.5) / 0.5;
        g.clear();
        g.lineStyle(16, 0xe2e8f0, 0.3 * fade).lineBetween(p.x - c * L, p.y - s * L, p.x - c * L + c * 2 * L * k, p.y - s * L + s * 2 * L * k);
        g.lineStyle(5, 0xffffff, fade).lineBetween(p.x - c * L, p.y - s * L, p.x - c * L + c * 2 * L * k, p.y - s * L + s * 2 * L * k);
      },
      onComplete: () => g.destroy(),
    });
  }


  /**
   * Fizzwick's traps. Mines: a small dark disc with a fuse cap; once armed a red light blinks and a faint ring shows how close
   * the enemy must come. Tar Pot puddles: a glossy dark-brown blob. Drawn half see-through, since they are hidden traps.
   */
  private drawMines() {
    const snaps = session.battle!.result.snapshots;
    const i = Math.min(snaps.length - 1, Math.floor(this.elapsed / TICK + 1e-6));
    const g = this.rockG;
    const ms = snaps[i].mines ?? [];
    for (const [x, y, r, side, armed, look] of ms) {
      if (look !== 1) continue;
      const p = this.screen([x, y]);
      const R = r * AS * 0.85;
      g.fillStyle(0x2b1a0e, armed ? 0.6 : 0.35).fillEllipse(p.x, p.y, R * 2.1, R * 1.6);
      g.fillStyle(0x4a2d16, armed ? 0.55 : 0.3).fillEllipse(p.x - R * 0.25, p.y - R * 0.1, R * 1.1, R * 0.7);
      g.fillStyle(0xffffff, 0.25).fillEllipse(p.x - R * 0.35, p.y - R * 0.3, R * 0.5, R * 0.2);
      g.lineStyle(2, SIDE_COLOR[side as Side], 0.4).strokeEllipse(p.x, p.y, R * 2.1, R * 1.6);
    }
    const blink = Math.sin(this.elapsed * 12) > 0;
    for (const [x, y, r, side, armed, look] of ms) {
      if (look === 1) continue;
      const p = this.screen([x, y]);
      // Blast Powder Barrel: bouncing mines glow orange and pulse as they roll.
      if (look === 2) {
        g.fillStyle(0xff7a1a, 0.4 + 0.2 * Math.sin(this.elapsed * 14)).fillCircle(p.x, p.y, r * AS * 0.65);
        g.lineStyle(4, 0xffb347, 0.9).strokeCircle(p.x, p.y, r * AS * 0.65);
      }
      // Body is about 40% of the trigger reach (Roger: bigger mines); the faint ring shows the full reach once armed.
      const B = Math.round(r * AS * 0.4);
      if (armed) {
        g.fillStyle(SIDE_COLOR[side as Side], 0.06).fillCircle(p.x, p.y, r * AS);
        g.lineStyle(2, SIDE_COLOR[side as Side], 0.3).strokeCircle(p.x, p.y, r * AS);
      }
      g.fillStyle(0x000000, 0.3).fillEllipse(p.x + 3, p.y + B * 0.65, B * 2.3, B * 0.75);
      g.fillStyle(0x2a2a36, armed ? 0.95 : 0.55).fillCircle(p.x, p.y, B);
      g.lineStyle(3, 0x8796a8, armed ? 1 : 0.5).strokeCircle(p.x, p.y, B);
      g.fillStyle(0xffffff, armed ? 0.25 : 0.12).fillCircle(p.x - B * 0.35, p.y - B * 0.35, B * 0.28);
      g.fillStyle(0x8796a8, 1).fillRect(p.x - B * 0.3, p.y - B - 7, B * 0.6, 9);
      g.fillStyle(armed ? (blink ? 0xff3b30 : 0x7f1d1d) : 0x6b7280, 1).fillCircle(p.x, p.y, B * 0.3);
    }
  }

  /** A mine blowing up: flash, fireball, debris and smoke (ui/abilityFx.ts), with sparks and a small shake. */
  private explosion(x: number, y: number, radius: number, big: boolean) {
    if (this.a3) return;
    fx2d.blast(this, x, y, radius, big);
    this.burst(x, y, 0xff9a3d, big ? 12 : 8);
    this.cameras.main.shake(big ? 160 : 90, big ? 0.006 : 0.003);
  }

  /** Trapper's Snarebow snare traps: a toothed ring in the owner's colour. */
  private drawTraps() {
    const snaps = session.battle!.result.snapshots;
    const i = Math.min(snaps.length - 1, Math.floor(this.elapsed / TICK + 1e-6));
    const g = this.rockG;
    for (const [x, y, r, side] of snaps[i].traps ?? []) {
      const p = this.screen([x, y]);
      const R = r * AS;
      g.fillStyle(0x000000, 0.25).fillCircle(p.x, p.y + 3, R);
      g.lineStyle(6, 0x6b7280, 1).strokeCircle(p.x, p.y, R * 0.8);
      g.lineStyle(3, SIDE_COLOR[side as Side], 0.9).strokeCircle(p.x, p.y, R);
      g.fillStyle(0xd1d5db, 1);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const cx = p.x + Math.cos(a) * R * 0.8, cy = p.y + Math.sin(a) * R * 0.8;
        g.fillTriangle(cx + Math.cos(a + 1.6) * 5, cy + Math.sin(a + 1.6) * 5, cx - Math.cos(a + 1.6) * 5, cy - Math.sin(a + 1.6) * 5, p.x + Math.cos(a) * R * 0.45, p.y + Math.sin(a) * R * 0.45);
      }
    }
    // Starcaller's Galaxy: spinning 5-point stars (Roger), each with a glow in the owner's colour; they turn as they orbit.
    const R = (this.galaxyStarR ??= Math.max(0, ...Object.values(ITEM_BY_ID).map((d) => d.starTrap?.starR ?? 0))) * AS * 1.25;
    for (const [x, y, side] of snaps[i].stars ?? []) {
      const p = this.screen([x, y]);
      g.fillStyle(SIDE_COLOR[side as Side], 0.3).fillCircle(p.x, p.y, R + 4);
      this.drawStar(g, p.x, p.y, R, snaps[i].t * 4 + x * 0.01);
    }
  }

  /** A gold 5-point star (Lyra's Starfall stars and Starcaller's Galaxy), turned `turn` radians. */
  private drawStar(g: Phaser.GameObjects.Graphics, x: number, y: number, R: number, turn: number) {
    const pts: Phaser.Math.Vector2[] = [];
    for (let k = 0; k < 10; k++) {
      const a = turn - Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? R * 0.45 : R;
      pts.push(new Phaser.Math.Vector2(x + Math.cos(a) * rr, y + Math.sin(a) * rr));
    }
    g.fillStyle(0xfde047, 1).fillPoints(pts, true);
    g.lineStyle(2, 0x92400e, 1).strokePoints(pts, true, true);
    g.fillStyle(0xfffbeb, 1).fillCircle(x, y, R * 0.22);
  }

  /** Stonewall boulders: a lumpy stone with a ring in the owner's colour; cracks show as it takes hits. */
  private drawRocks() {
    const snaps = session.battle!.result.snapshots;
    const i = Math.min(snaps.length - 1, Math.floor(this.elapsed / TICK + 1e-6));
    const g = this.rockG;
    g.clear();
    const maxHits = this.champs.map((c) => c.skills.find((k) => k.rock)?.rock?.hits ?? 1);
    for (const [x, y, r, side, left] of snaps[i].rocks ?? []) {
      const p = this.screen([x, y]);
      const R = r * AS;
      // Same lumpy outline every frame for the same boulder.
      const seed = x * 7 + y * 13;
      const pts: Phaser.Math.Vector2[] = [];
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2;
        const wob = 0.86 + 0.14 * Math.abs(Math.sin(seed + k * 2.3));
        pts.push(new Phaser.Math.Vector2(p.x + Math.cos(a) * R * wob, p.y + Math.sin(a) * R * wob));
      }
      g.fillStyle(0x000000, 0.3).fillEllipse(p.x + 4, p.y + R * 0.75, R * 2, R * 0.7);
      g.lineStyle(5, SIDE_COLOR[side as Side], 0.55).strokeCircle(p.x, p.y, R + 4);
      g.fillStyle(0x6b5d4f, 1).fillPoints(pts, true);
      g.fillStyle(0x8a7a66, 1).fillCircle(p.x - R * 0.2, p.y - R * 0.22, R * 0.55);
      g.fillStyle(0xb3a58f, 0.8).fillCircle(p.x - R * 0.35, p.y - R * 0.38, R * 0.2);
      g.lineStyle(3, 0x3b3128, 1).strokePoints(pts, true, true);
      // Cracks: one per hit taken.
      const hits = maxHits[side] - left;
      g.lineStyle(3, 0x2a221b, 0.9);
      for (let c = 0; c < hits; c++) {
        const a = seed * 0.37 + c * 2.1;
        const x1 = p.x + Math.cos(a) * R * 0.85, y1 = p.y + Math.sin(a) * R * 0.85;
        const xm = p.x + Math.cos(a + 0.4) * R * 0.4, ym = p.y + Math.sin(a + 0.4) * R * 0.4;
        g.lineBetween(x1, y1, xm, ym).lineBetween(xm, ym, p.x + Math.cos(a - 0.3) * R * 0.1, p.y + Math.sin(a - 0.3) * R * 0.1);
      }
    }
  }

  /**
   * Kesh's basic attack: a dagger thrusts out of his side of the ball, stabs into the enemy and snaps back,
   * leaving a thin violet streak and a sharp spark where it lands. Follows both balls while they move.
   */
  private daggerJab(side: Side, crit: boolean) {
    if (this.in3d(side)) return;
    const foe = (1 - side) as Side;
    const g = this.add.graphics().setDepth(12);
    const o = { t: 0 };
    const len = crit ? 84 : 70;
    let sparked = false;
    const draw = () => {
      const a = this.ballPos(side), b = this.ballPos(foe);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const start = this.rad(side) * AS - len * 0.55; // grip tucked just inside Kesh's edge
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const reach = Math.max(start, dist - this.rad(foe) * AS + len * 0.25 - len); // tip sinks a little into the enemy
      // 0..0.45 thrust out, 0.45..0.6 hold, 0.6..1 pull back
      const t = o.t;
      const k = t < 0.45 ? 1 - Math.pow(1 - t / 0.45, 3) : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      const base = start + (reach - start) * k;
      const at = (along: number, side2: number) => ({ x: a.x + ux * (base + along) - uy * side2, y: a.y + uy * (base + along) + ux * side2 });
      const fade = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      g.clear();
      // motion streak behind the blade while it travels
      // lunge streak from Kesh's edge to the blade, so the jab reads as his reach rather than a thrown knife
      if (t < 0.75) {
        const sf = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.15;
        const s0x = a.x + ux * this.rad(side) * AS, s0y = a.y + uy * this.rad(side) * AS, s1 = at(len * 0.6, 0);
        if ((s1.x - s0x) * ux + (s1.y - s0y) * uy > 0) {
          g.lineStyle(14, 0x7c3aed, 0.22 * sf).lineBetween(s0x, s0y, s1.x, s1.y);
          g.lineStyle(4, 0xe9d5ff, 0.5 * sf).lineBetween(s0x, s0y, s1.x, s1.y);
        }
      }
      const bw = len * 0.11; // blade half-width
      // hilt + pommel
      const h0 = at(0, 0), h1 = at(len * 0.3, 0);
      g.lineStyle(bw * 1.3, 0x3b2a1e, fade).lineBetween(h0.x, h0.y, h1.x, h1.y);
      g.fillStyle(0x7c3aed, fade).fillCircle(h0.x, h0.y, bw * 0.95);
      // crossguard
      const c0 = at(len * 0.3, bw * 2.4), c1 = at(len * 0.3, -bw * 2.4);
      g.lineStyle(bw * 0.9, 0xa78bfa, fade).lineBetween(c0.x, c0.y, c1.x, c1.y);
      // blade: steel with a bright edge, coming to a point
      const p0 = at(len * 0.32, bw), p1 = at(len * 0.32, -bw), tip = at(len, 0);
      g.fillStyle(crit ? 0xfde68a : 0xe2e8f0, fade).fillTriangle(p0.x, p0.y, p1.x, p1.y, tip.x, tip.y);
      const m0 = at(len * 0.32, 0);
      g.lineStyle(1.5, 0x64748b, fade).lineBetween(m0.x, m0.y, tip.x, tip.y);
      g.lineStyle(2, 0x1e1b2e, 0.8 * fade).strokeTriangle(p0.x, p0.y, p1.x, p1.y, tip.x, tip.y);
      if (!sparked && t >= 0.45) {
        sparked = true;
        this.stabSpark(tip.x, tip.y, ang, crit);
      }
    };
    draw();
    this.tweens.add({ targets: o, t: 1, duration: 260, onUpdate: draw, onComplete: () => g.destroy() });
  }

  /** Alternates Varrie's slash direction (forehand, backhand) per side. */
  private slashFlip: [number, number] = [0, 0];

  /**
   * Varrie's basic attack: a curved sword slash cuts across the enemy. A tapered crescent (white edge, steel glow) sweeps through
   * the target, curving around it from Varrie's side, alternating forehand and backhand; a crit is gold, wider and adds a cross cut.
   * Follows the enemy while it moves.
   */
  private swordSlash(side: Side, crit: boolean) {
    if (this.in3d(side)) return;
    const foe = (1 - side) as Side;
    const dir = this.slashFlip[side]++ % 2 ? 1 : -1;
    const cuts = crit ? [dir, -dir] : [dir];
    cuts.forEach((d, n) => {
      const g = this.add.graphics().setDepth(13);
      const o = { t: 0 };
      let sparked = false;
      const draw = () => {
        const a = this.ballPos(side), b = this.ballPos(foe);
        const ang = Math.atan2(b.y - a.y, b.x - a.x) + d * 0.35 + (n ? d * 0.5 : 0);
        const fr = this.rad(foe) * AS;
        // Arc centre sits on Varrie's side so the cut bows through the target.
        const R = fr + (crit ? 70 : 58);
        const cx = b.x - Math.cos(ang) * R * 0.9, cy = b.y - Math.sin(ang) * R * 0.9;
        const span = 1; // radians either side
        const head = Math.min(1, o.t / 0.35), tail = Math.max(0, (o.t - 0.2) / 0.6);
        if (head <= tail) { g.clear(); return; }
        const W = (crit ? 26 : 20) * (1 - Math.max(0, o.t - 0.55) / 0.45);
        const N = 22;
        const outer: Phaser.Math.Vector2[] = [], inner: Phaser.Math.Vector2[] = [], edge: Phaser.Math.Vector2[] = [];
        for (let k = 0; k <= N; k++) {
          const u = tail + ((head - tail) * k) / N;
          const th = ang + d * span * (2 * u - 1);
          const w = W * Math.sin(Math.PI * ((k / N) * 0.85 + 0.15)) * (0.35 + 0.65 * (k / N)); // thin tail, fat just behind the pointed tip
          const ox = Math.cos(th), oy = Math.sin(th);
          outer.push(new Phaser.Math.Vector2(cx + ox * (R + w * 0.3), cy + oy * (R + w * 0.3)));
          inner.push(new Phaser.Math.Vector2(cx + ox * (R - w), cy + oy * (R - w)));
          edge.push(new Phaser.Math.Vector2(cx + ox * R, cy + oy * R));
        }
        const fade = 1 - Math.max(0, o.t - 0.6) / 0.4;
        g.clear();
        const glow = crit ? 0xfbbf24 : 0x94a3b8;
        g.lineStyle(W * 1.4, glow, 0.15 * fade).strokePoints(edge, false, false);
        g.fillStyle(crit ? 0xfde68a : 0xe2e8f0, 0.85 * fade).fillPoints([...outer, ...inner.reverse()], true);
        g.lineStyle(2.5, 0xffffff, fade).strokePoints(outer, false, false);
        if (!sparked && head >= 0.5) {
          sparked = true;
          this.stabSpark(b.x, b.y, ang + d * Math.PI / 2, crit);
        }
      };
      draw();
      this.tweens.add({ targets: o, t: 1, delay: n * 70, duration: crit ? 300 : 250, ease: 'Sine.easeOut', onUpdate: draw, onComplete: () => g.destroy() });
    });
  }

  /**
   * Searra's basic attack: three red claw marks rake across the enemy, side by side, drawn in from one end and fading.
   * Alternates direction per swipe; a crit is gold-tipped and longer. Follows the enemy while it moves.
   */
  private clawSwipe(side: Side, crit: boolean) {
    if (this.in3d(side)) return;
    const foe = (1 - side) as Side;
    const dir = this.slashFlip[side]++ % 2 ? 1 : -1;
    const g = this.add.graphics().setDepth(13);
    const o = { t: 0 };
    const draw = () => {
      const a = this.ballPos(side), b = this.ballPos(foe);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      // Marks run across the attack line, tilted a little so they read as a swipe.
      const across = ang + Math.PI / 2 + dir * 0.45;
      const ux = Math.cos(across), uy = Math.sin(across);
      const nx = Math.cos(ang), ny = Math.sin(ang);
      const L = this.rad(foe) * AS + (crit ? 34 : 24);
      const head = Math.min(1, o.t / 0.4), fade = 1 - Math.max(0, o.t - 0.45) / 0.55;
      g.clear();
      for (let k = -1; k <= 1; k++) {
        const off = k * 13, len = L * (k === 0 ? 1 : 0.85);
        const W = (crit ? 12 : 10) * (k === 0 ? 1 : 0.8);
        // A tapered, slightly curved gash: pointed at both ends, fattest in the middle, bowing away from Searra.
        const N = 14, edgeA: Phaser.Math.Vector2[] = [], edgeB: Phaser.Math.Vector2[] = [], mid: Phaser.Math.Vector2[] = [];
        for (let i = 0; i <= N; i++) {
          const u = (i / N) * head;
          const along = (2 * u - 1) * len * dir;
          const bow = (1 - (2 * u - 1) ** 2) * 10;
          const px = b.x + nx * (off + bow) + ux * along, py = b.y + ny * (off + bow) + uy * along;
          const w = W * 0.5 * Math.sin(Math.PI * (i / N)) + 0.4;
          edgeA.push(new Phaser.Math.Vector2(px + nx * w, py + ny * w));
          edgeB.push(new Phaser.Math.Vector2(px - nx * w, py - ny * w));
          mid.push(new Phaser.Math.Vector2(px, py));
        }
        g.lineStyle(W * 2, 0xff4a1c, 0.22 * fade).strokePoints(mid, false, false);
        g.fillStyle(crit ? 0xfbbf24 : 0xdc2626, 0.95 * fade).fillPoints([...edgeA, ...edgeB.reverse()], true);
        g.lineStyle(1.5, 0xffd7a8, 0.9 * fade).strokePoints(mid, false, false);
      }
    };
    draw();
    this.tweens.add({ targets: o, t: 1, duration: crit ? 300 : 240, ease: 'Sine.easeOut', onUpdate: draw, onComplete: () => g.destroy() });
  }

  /** A four-point flash where a blade lands, stretched along the stab direction. */
  private stabSpark(x: number, y: number, ang: number, crit: boolean) {
    const g = this.add.graphics().setDepth(13).setPosition(x, y).setRotation(ang);
    const color = crit ? 0xfde047 : 0xe9d5ff;
    const o = { s: 0.4, a: 1 };
    this.tweens.add({
      targets: o, s: 1, a: 0, duration: 220, ease: 'Cubic.easeOut',
      onUpdate: () => {
        const L = (crit ? 34 : 24) * o.s, w = (crit ? 7 : 5) * o.s;
        g.clear().fillStyle(color, o.a);
        g.fillTriangle(-L * 0.4, 0, 0, -w, L, 0).fillTriangle(-L * 0.4, 0, 0, w, L, 0);
        g.fillTriangle(0, -L * 0.7, -w, 0, w, 0).fillTriangle(0, L * 0.7, -w, 0, w, 0);
        g.fillStyle(0xffffff, o.a).fillCircle(0, 0, w * 0.8);
      },
      onComplete: () => g.destroy(),
    });
  }

  /**
   * Pebble's Rockfist: a big punch icon drops onto the enemy and lands with a shockwave, ground cracks,
   * rubble and a short screen shake. Follows the enemy while it moves; scales with Pebble's size.
   */
  private rockfist(side: Side) {
    if (this.in3d(side)) return;
    const foe = (1 - side) as Side;
    const F = Math.max(16, this.rad(side) * AS * 0.62);
    const size = Math.round(Math.max(56, this.rad(foe) * AS * 1.5));
    const fist = text(this, 0, 0, '👊', size).setOrigin(0.5).setDepth(13);
    const o = { t: 0 };
    let landed = false;
    const place = () => {
      const a = this.ballPos(side), b = this.ballPos(foe);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      // 0..0.3 drop in from above the enemy (big and faint -> full size), 0.3..0.65 sit on them, 0.65..1 fade
      const t = o.t;
      const k = Math.min(1, t / 0.3);
      const ease = k * k;
      const bump = t >= 0.3 && t < 0.42 ? Math.sin(((t - 0.3) / 0.12) * Math.PI) * 0.12 : 0; // squash on landing
      fist.setPosition(b.x, b.y - (1 - ease) * 90);
      fist.setScale((2.1 - 1.1 * ease) * (1 + bump), (2.1 - 1.1 * ease) * (1 - bump));
      fist.setAlpha(t < 0.65 ? 0.35 + 0.65 * ease : 1 - (t - 0.65) / 0.35);
      if (!landed && t >= 0.3) {
        landed = true;
        this.fistImpact(b.x, b.y, ang, F);
      }
    };
    place();
    this.tweens.add({ targets: o, t: 1, duration: 560, onUpdate: place, onComplete: () => fist.destroy() });
  }

  /** Rockfist landing: an orange shockwave, ground cracks fanning out past the enemy, rubble and a screen shake. */
  private fistImpact(x: number, y: number, ang: number, F: number) {
    const ring = this.add.graphics().setDepth(11).setPosition(x, y);
    const o = { r: F * 0.6, a: 1 };
    this.tweens.add({
      targets: o, r: F * 3.2, a: 0, duration: 380, ease: 'Cubic.easeOut',
      onUpdate: () => {
        ring.clear();
        ring.fillStyle(0xf59e0b, o.a * 0.3).fillCircle(0, 0, o.r);
        ring.lineStyle(7, 0xfdba74, o.a).strokeCircle(0, 0, o.r);
        ring.lineStyle(3, 0xffffff, o.a * 0.8).strokeCircle(0, 0, o.r * 0.7);
      },
      onComplete: () => ring.destroy(),
    });
    // cracks: jagged lines fanning forward from the impact
    const cracks = this.add.graphics().setDepth(9);
    for (let i = 0; i < 5; i++) {
      const a0 = ang + (i - 2) * 0.42 + (Math.random() - 0.5) * 0.2;
      let px = x, py = y;
      const segs = 3, seg = F * (0.7 + Math.random() * 0.5);
      for (let j = 0; j < segs; j++) {
        const aj = a0 + (Math.random() - 0.5) * 0.7;
        const nx = px + Math.cos(aj) * seg, ny = py + Math.sin(aj) * seg;
        cracks.lineStyle(4 - j, 0x1c1712, 0.85).lineBetween(px, py, nx, ny);
        px = nx; py = ny;
      }
    }
    this.tweens.add({ targets: cracks, alpha: 0, delay: 250, duration: 450, onComplete: () => cracks.destroy() });
    this.rubble(x, y, 12, F * 2.2);
    this.cameras.main.shake(140, 0.007);
  }

  /**
   * Brakka's Shield Bash: a steel shield thrusts out from Brakka toward the enemy (up to the skill's reach),
   * slams with a flat impact flash and kicks the enemy's outline. Stun stars come from the 'stun' event.
   */
  private shieldBash(side: Side, reach: number) {
    if (this.in3d(side)) return;
    const foe = (1 - side) as Side;
    const g = this.add.graphics().setDepth(12);
    const S = Math.max(26, this.rad(side) * AS * 0.95); // shield half-height
    const o = { t: 0 };
    let hit = false;
    const draw = () => {
      const a = this.ballPos(side), b = this.ballPos(foe);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const start = this.rad(side) * AS * 0.6;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const end = Math.max(start, Math.min(reach, dist - this.rad(foe) * AS - S * 0.25));
      // 0..0.35 thrust, 0.35..0.6 hold against the enemy, 0.6..1 pull back and fade
      const t = o.t;
      const k = t < 0.35 ? 1 - Math.pow(1 - t / 0.35, 3) : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      const fade = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
      const d = start + (end - start) * k;
      const cx = a.x + ux * d, cy = a.y + uy * d;
      const at = (fwd: number, lat: number) => ({ x: cx + ux * fwd - uy * lat, y: cy + uy * fwd + ux * lat });
      g.clear();
      // speed lines behind the shield while it travels
      if (t < 0.6 && d > start + 8) {
        for (const lat of [-0.6, 0, 0.6]) {
          const p0 = at(-(d - start) * 0.9, lat * S), p1 = at(-S * 0.3, lat * S);
          g.lineStyle(lat === 0 ? 5 : 3, 0xcbd5e1, 0.55 * fade).lineBetween(p0.x, p0.y, p1.x, p1.y);
        }
      }
      // steel heater shield seen edge-on toward the enemy: flat top at the back, point facing forward
      const w = S * 0.55; // depth along the thrust
      const pts = [at(-w, -S), at(-w, S), at(w * 0.2, S * 0.9), at(w, 0), at(w * 0.2, -S * 0.9)];
      g.fillStyle(0x374151, fade).fillPoints(pts, true);
      const inner = [at(-w * 0.7, -S * 0.75), at(-w * 0.7, S * 0.75), at(w * 0.1, S * 0.66), at(w * 0.65, 0), at(w * 0.1, -S * 0.66)];
      g.fillStyle(0x9ca3af, fade).fillPoints(inner, true);
      const r0 = at(-w * 0.55, 0), r1 = at(w * 0.55, 0), c0 = at(-w * 0.1, -S * 0.55), c1 = at(-w * 0.1, S * 0.55);
      g.lineStyle(4, 0xf1f5f9, 0.9 * fade).lineBetween(r0.x, r0.y, r1.x, r1.y).lineBetween(c0.x, c0.y, c1.x, c1.y);
      g.lineStyle(3, 0x1c1917, fade).strokePoints(pts, true);
      const boss = at(-w * 0.1, 0);
      g.fillStyle(0xe5e7eb, fade).fillCircle(boss.x, boss.y, S * 0.16).lineStyle(2, 0x1c1917, fade).strokeCircle(boss.x, boss.y, S * 0.16);
      if (!hit && t >= 0.35) {
        hit = true;
        const tip = at(w, 0);
        if (dist - this.rad(foe) * AS <= reach + S) this.bashImpact(tip.x, tip.y, ang, S);
      }
    };
    draw();
    this.tweens.add({ targets: o, t: 1, duration: 420, onUpdate: draw, onComplete: () => g.destroy() });
  }

  /** Shield Bash landing: a flat orange-white burst, a crescent shock in the thrust direction and a little shake. */
  private bashImpact(x: number, y: number, ang: number, S: number) {
    const g = this.add.graphics().setDepth(13).setPosition(x, y).setRotation(ang);
    const o = { s: 0.4, a: 1 };
    this.tweens.add({
      targets: o, s: 1, a: 0, duration: 300, ease: 'Cubic.easeOut',
      onUpdate: () => {
        const R = S * 1.9 * o.s;
        g.clear();
        // jagged comic-book burst
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i < 16; i++) {
          const r = i % 2 ? R * 0.5 : R;
          const a2 = (i / 16) * Math.PI * 2;
          pts.push({ x: Math.cos(a2) * r, y: Math.sin(a2) * r });
        }
        g.fillStyle(0xf59e0b, o.a * 0.85).fillPoints(pts, true);
        g.fillStyle(0xfffbeb, o.a).fillCircle(0, 0, R * 0.35);
        // forward shock arc
        g.lineStyle(6, 0xfdba74, o.a).beginPath().arc(R * 0.4, 0, R * 1.1, -0.9, 0.9).strokePath();
      },
      onComplete: () => g.destroy(),
    });
    this.cameras.main.shake(100, 0.005);
  }

  /** Stun stars: little yellow stars circling over the stunned champion for the stun's duration. */
  private stunStars(side: Side, duration: number) {
    const g = this.add.graphics().setDepth(14);
    const o = { t: 0 };
    const ms = Math.max(450, duration * 1000);
    const star = (cx: number, cy: number, r: number, a: number) => {
      const pts: { x: number; y: number }[] = [];
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? r * 0.45 : r, aa = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        pts.push({ x: cx + Math.cos(aa) * rr, y: cy + Math.sin(aa) * rr });
      }
      g.fillStyle(0xfde047, a).fillPoints(pts, true).lineStyle(2, 0x713f12, a).strokePoints(pts, true);
    };
    const draw = () => {
      const p = this.ballPos(side);
      const R = this.rad(side) * AS;
      const a = o.t < 0.8 ? 1 : 1 - (o.t - 0.8) / 0.2;
      g.clear();
      for (let i = 0; i < 3; i++) {
        const ang = o.t * Math.PI * 2.5 + (i * Math.PI * 2) / 3;
        star(p.x + Math.cos(ang) * R * 0.8, p.y - R - 10 + Math.sin(ang) * R * 0.25, 9, a);
      }
    };
    draw();
    this.tweens.add({ targets: o, t: 1, duration: ms, onUpdate: draw, onComplete: () => g.destroy() });
  }

  /**
   * Brakka's Seismic Slam: the ground caves in around Brakka. A brown quake ring rolls out to the skill's
   * full range (so the reach stays readable), radial cracks split the floor, dust puffs rise along the ring
   * and rock chips are flung out, with a heavy screen shake.
   */
  private seismicSlam(side: Side, reach: number) {
    if (this.in3d(side)) return;
    const { x, y } = this.ballPos(side);
    const R0 = this.rad(side) * AS;
    // cracks: jagged lines in every direction, out to about 2/3 of the range
    const cracks = this.add.graphics().setDepth(7).setPosition(x, y);
    const n = 9;
    for (let i = 0; i < n; i++) {
      let a0 = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      let r = R0 * 0.8;
      const end = reach * (0.5 + Math.random() * 0.25);
      let px = Math.cos(a0) * r, py = Math.sin(a0) * r;
      let wdt = 6;
      while (r < end) {
        a0 += (Math.random() - 0.5) * 0.5;
        r += 18 + Math.random() * 14;
        const nx = Math.cos(a0) * r, ny = Math.sin(a0) * r;
        cracks.lineStyle(wdt + 4, 0xb45309, 0.35).lineBetween(px, py, nx, ny); // warm glow in the crack
        cracks.lineStyle(wdt, 0x1c1712, 0.9).lineBetween(px, py, nx, ny);
        px = nx; py = ny;
        wdt = Math.max(2, wdt - 1);
      }
    }
    cracks.setScale(0.2);
    this.tweens.add({ targets: cracks, scale: 1, duration: 220, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: cracks, alpha: 0, delay: 500, duration: 500, onComplete: () => cracks.destroy() });
    // crater flash under Brakka
    const crater = this.add.graphics().setDepth(7).setPosition(x, y);
    crater.fillStyle(0x3f2a14, 0.55).fillCircle(0, 0, R0 * 1.25).lineStyle(4, 0x1c1712, 0.7).strokeCircle(0, 0, R0 * 1.25);
    this.tweens.add({ targets: crater, alpha: 0, delay: 350, duration: 450, onComplete: () => crater.destroy() });
    // quake ring rolling out to the full range, a second ripple just behind it
    for (const [delay, w] of [[0, 9], [110, 4]] as const) {
      const ring = this.add.graphics().setDepth(9).setPosition(x, y);
      const o = { r: R0, a: 0.95 };
      this.tweens.add({
        targets: o, r: reach, a: 0, delay, duration: 520, ease: 'Quad.easeOut',
        onUpdate: () => {
          ring.clear();
          if (w > 5) ring.fillStyle(0x92400e, o.a * 0.22).fillCircle(0, 0, o.r);
          ring.lineStyle(w, 0xd6a76c, o.a).strokeCircle(0, 0, o.r);
          ring.lineStyle(Math.max(2, w - 5), 0x5c3a1a, o.a).strokeCircle(0, 0, o.r - w);
        },
        onComplete: () => ring.destroy(),
      });
    }
    // dust puffs that pop up along the ring as it passes
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      const d = R0 + (reach - R0) * (0.45 + Math.random() * 0.5);
      const puff = this.add.circle(x + Math.cos(a) * d, y + Math.sin(a) * d, 10 + Math.random() * 8, 0xb8a58c, 0.75).setDepth(10).setScale(0.3);
      this.tweens.add({
        targets: puff, scale: 1.6, alpha: 0, y: puff.y - 14, delay: 120 + ((d - R0) / (reach - R0)) * 380, duration: 420,
        ease: 'Cubic.easeOut', onComplete: () => puff.destroy(),
      });
    }
    this.rubble(x, y, 14, reach * 0.55);
    this.cameras.main.shake(200, 0.009);
  }

  /** Stone chips flying out of a point (boulder landing, blocking or crumbling). */
  private rubble(x: number, y: number, n: number, spread: number) {
    if (this.a3) return;
    for (let i = 0; i < n; i++) {
      const sq = this.add.rectangle(x, y, 6 + Math.random() * 8, 6 + Math.random() * 6, i % 3 ? 0x6b5d4f : 0xb3a58f).setDepth(20).setAngle(Math.random() * 90);
      const a = Math.random() * Math.PI * 2, d = spread * (0.5 + Math.random());
      this.tweens.add({ targets: sq, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, angle: sq.angle + 160, duration: 450 + Math.random() * 300, ease: 'Cubic.easeOut', onComplete: () => sq.destroy() });
    }
  }

  /** Orbiting weapons: Brakka's long sword (with a faint trail behind the blade) or Pebble's boulder on a chain. */
  private drawWeapons(pos: [number, number][], wpn: (number | null)[]) {
    const g = this.wpnG;
    g.clear();
    for (const side of [0, 1] as Side[]) {
      const ang = wpn[side];
      const orbit = this.champs[side].auto?.orbit;
      if (ang == null || !orbit) continue;
      const c = this.screen(pos[side]);
      const r = this.rad(side) * AS;
      const tip = r + orbit.length * AS;
      if (orbit.look === 'boulder') {
        this.drawBoulderFlail(g, side, c, r, tip, ang);
        continue;
      }
      if (orbit.look === 'staff') {
        this.drawStaff(g, side, c.x, c.y, r, orbit.length * AS, ang, 1, orbit.tangent);
      } else if (orbit.look === 'gears' || orbit.look === 'tail') {
        this.drawBossOrbit(g, side, c, r, tip, ang, orbit.look);
        continue;
      }
      const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
      const ux = Math.cos(ang), uy = Math.sin(ang), px = -uy, py = ux;
      const at = (d: number, w = 0) => V(c.x + ux * d + px * w, c.y + uy * d + py * w);
      // Trail: a fading wedge over the arc the blade just swept.
      for (let i = 1; i <= 5; i++) {
        const a0 = ang - i * 0.09, a1 = ang - (i - 1) * 0.09;
        g.fillStyle(SIDE_COLOR[side], 0.16 * (1 - i / 6));
        g.slice(c.x, c.y, tip, a0, a1, false).fillPath();
      }
      // Grip from under the ball, crossguard just past the edge, then the blade out to the point.
      const guard = r + 6, w = 7;
      g.lineStyle(8, 0x3b2414, 1).lineBetween(c.x + ux * r * 0.5, c.y + uy * r * 0.5, c.x + ux * guard, c.y + uy * guard);
      const blade = [at(guard, w), at(tip - 16, w), at(tip, 0), at(tip - 16, -w), at(guard, -w)];
      g.fillStyle(0xd1d5db, 1).fillPoints(blade, true);
      g.lineStyle(2, 0x374151, 1).strokePoints(blade, true, true);
      // Fuller: a darker groove down the middle of the blade.
      const f0 = at(guard + 6), f1 = at(tip - 22);
      g.lineStyle(2, 0x9ca3af, 1).lineBetween(f0.x, f0.y, f1.x, f1.y);
      // Crossguard in the owner's colour.
      const g0 = at(guard, 16), g1 = at(guard, -16);
      g.lineStyle(7, 0x1f2937, 1).lineBetween(g0.x, g0.y, g1.x, g1.y);
      g.lineStyle(4, SIDE_COLOR[side], 1).lineBetween(g0.x, g0.y, g1.x, g1.y);
    }
  }

  /**
   * The Great Sage's staff: red and gold-capped. Tangent (Roger, Dec 22): a rod lying against the body's edge at `ang`,
   * `half` px to the front and back of that point. Otherwise straight through the body, both ends out to r + half.
   */
  private drawStaff(g: Phaser.GameObjects.Graphics, side: Side, x: number, y: number, r: number, half: number, ang: number, alpha: number, tangent = false) {
    const ux = Math.cos(ang), uy = Math.sin(ang);
    // Rod direction and the point it is held at.
    const dx = tangent ? -uy : ux, dy = tangent ? ux : uy;
    const cx = tangent ? x + ux * r : x, cy = tangent ? y + uy * r : y;
    const L = tangent ? half : r + half;
    const x0 = cx - dx * L, y0 = cy - dy * L, x1 = cx + dx * L, y1 = cy + dy * L;
    // Faint trail: where the rod was a moment ago.
    for (let i = 1; i <= 3; i++) {
      const a = ang - i * 0.12, vx = Math.cos(a), vy = Math.sin(a);
      const ex = tangent ? -vy : vx, ey = tangent ? vx : vy;
      const bx = tangent ? x + vx * r : x, by = tangent ? y + vy * r : y;
      g.lineStyle(8, SIDE_COLOR[side], 0.12 * alpha * (1 - i / 4)).lineBetween(bx - ex * L, by - ey * L, bx + ex * L, by + ey * L);
    }
    g.lineStyle(9, 0x450a0a, alpha).lineBetween(x0, y0, x1, y1);
    g.lineStyle(6, 0xdc2626, alpha).lineBetween(x0, y0, x1, y1);
    g.lineStyle(2, 0xfca5a5, 0.6 * alpha).lineBetween(x0, y0, x1, y1);
    for (const k of [1, -1]) g.lineStyle(10, 0xfbbf24, alpha).lineBetween(cx + dx * k * (L - 14), cy + dy * k * (L - 14), cx + dx * k * L, cy + dy * k * L);
    // His grip where the rod meets the body.
    if (tangent) g.fillStyle(0xc98a3c, alpha).fillCircle(cx, cy, 6);
  }

  /** The Great Sage's clones: see-through copies of his token, each spinning its own staff, with an HP ring. Ultimate clones are golden. */
  private cloneViews = new Map<number, { c: Phaser.GameObjects.Container; icon: ChampIcon; ring: Phaser.GameObjects.Graphics }>();
  private cloneG?: Phaser.GameObjects.Graphics;
  private drawClones(s: Snapshot) {
    if (!this.cloneG || !this.cloneG.scene) {
      this.cloneViews.clear();
      this.cloneG = this.add.graphics().setDepth(9);
    }
    const g = this.cloneG;
    g.clear();
    const seen = new Set<number>();
    for (const [x, y, r, side, left, ang, id, temp] of s.clones ?? []) {
      seen.add(id);
      const p = this.screen([x, y]);
      const R = r * AS;
      let v = this.cloneViews.get(id);
      if (!v) {
        const c = this.add.container(p.x, p.y).setDepth(8).setAlpha(temp ? 0.75 : 0.6);
        const body = this.add.graphics();
        body.fillStyle(0x15121f, 1).fillCircle(0, 0, R);
        const icon = champIcon(this, 0, 0, this.champs[side as Side].id, R * 2 - 4);
        const ring = this.add.graphics();
        c.add([body, icon.root, ring]);
        v = { c, icon, ring };
        this.cloneViews.set(id, v);
      }
      v.c.setPosition(p.x, p.y);
      v.ring.clear();
      v.ring.lineStyle(4, temp ? 0xfbbf24 : SIDE_COLOR[side as Side], 0.35).strokeCircle(0, 0, R);
      v.ring.lineStyle(4, temp ? 0xfde68a : SIDE_COLOR[side as Side], 1).beginPath().arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * left).strokePath();
      const orbit = this.champs[side as Side].auto?.orbit;
      if (orbit) this.drawStaff(g, side as Side, p.x, p.y, R, orbit.length * AS, ang, 0.7, orbit.tangent);
    }
    for (const [id, v] of this.cloneViews) {
      if (seen.has(id)) continue;
      v.c.destroy();
      this.cloneViews.delete(id);
    }
  }

  /** Ruyi Thrust: a staff shoots out from (x0, y0) to the enemy and snaps back. */
  private staffThrust(side: Side, x0: number, y0: number, x1: number, y1: number) {
    const a = this.screen([x0, y0]), b = this.screen([x1, y1]);
    const g = this.add.graphics().setDepth(14);
    const o = { u: 0 };
    this.tweens.add({
      targets: o, u: 1, duration: 110, yoyo: true, hold: 60, ease: 'Cubic.easeOut',
      onUpdate: () => {
        const ex = a.x + (b.x - a.x) * o.u, ey = a.y + (b.y - a.y) * o.u;
        g.clear();
        g.lineStyle(12, SIDE_COLOR[side], 0.25).lineBetween(a.x, a.y, ex, ey);
        g.lineStyle(7, 0xdc2626, 1).lineBetween(a.x, a.y, ex, ey);
        g.fillStyle(0xfbbf24, 1).fillCircle(ex, ey, 7);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** A clone pops (dropped) or bursts into golden hairs (destroyed or faded). */
  private hairPuff(x: number, y: number, n: number) {
    const p = this.screen([x, y]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const l = this.add.graphics().setDepth(14).setPosition(p.x, p.y);
      l.lineStyle(3, 0xfbbf24, 1).lineBetween(0, 0, Math.cos(a) * 10, Math.sin(a) * 10);
      this.tweens.add({ targets: l, x: p.x + Math.cos(a) * 46, y: p.y + Math.sin(a) * 46, alpha: 0, angle: 90, duration: 420, ease: 'Quad.easeOut', onComplete: () => l.destroy() });
    }
  }

  /**
   * Pebble's basic attack: a boulder on a chain, its far edge at the reach `tip`. The boulder scales with the body,
   * so it grows with Growth like the Stonewall boulders do. It rolls as it swings and leaves a dusty trail.
   */
  private drawBoulderFlail(g: Phaser.GameObjects.Graphics, side: Side, c: { x: number; y: number }, r: number, tip: number, ang: number) {
    const R = Math.max(9, r * 0.55);
    const d = tip - R;
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const bx = c.x + ux * d, by = c.y + uy * d;
    // Trail: fading dust puffs over the arc the boulder just swept.
    for (let i = 1; i <= 5; i++) {
      const a = ang - i * 0.11;
      g.fillStyle(SIDE_COLOR[side], 0.18 * (1 - i / 6)).fillCircle(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, R * (1 - i * 0.1));
    }
    // Chain: dark links from the body's edge to the boulder.
    g.lineStyle(4, 0x2a221b, 1).lineBetween(c.x + ux * r, c.y + uy * r, bx - ux * R * 0.8, by - uy * R * 0.8);
    for (let s = r + 4; s < d - R * 0.8; s += 12) {
      g.fillStyle(s % 24 < 12 ? 0x8a7a66 : 0x5b4e42, 1).fillCircle(c.x + ux * s, c.y + uy * s, 3.5);
    }
    // Lumpy boulder that turns with the swing, outlined in the owner's colour.
    const pts: Phaser.Math.Vector2[] = [];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + ang * 1.6;
      const wob = 0.84 + 0.16 * Math.abs(Math.sin(k * 2.3 + 1));
      pts.push(new Phaser.Math.Vector2(bx + Math.cos(a) * R * wob, by + Math.sin(a) * R * wob));
    }
    g.lineStyle(4, SIDE_COLOR[side], 0.7).strokeCircle(bx, by, R + 3);
    g.fillStyle(0x6b5d4f, 1).fillPoints(pts, true);
    g.fillStyle(0x8a7a66, 1).fillCircle(bx - R * 0.2, by - R * 0.22, R * 0.55);
    g.fillStyle(0xb3a58f, 0.8).fillCircle(bx - R * 0.35, by - R * 0.38, R * 0.2);
    g.lineStyle(3, 0x3b3128, 1).strokePoints(pts, true, true);
  }

  /**
   * Boss orbits: the Clockwork Colossus's two grinding gears on opposite sides, or Vyraxis's spiked tail sweeping out
   * from her body.
   */
  private drawBossOrbit(g: Phaser.GameObjects.Graphics, side: Side, c: { x: number; y: number }, r: number, tip: number, ang: number, look: 'gears' | 'tail') {
    if (look === 'gears') {
      const R = (tip - r) / 2 + 4;
      const d = tip - R;
      for (const off of [0, Math.PI]) {
        const a = ang + off;
        const gx = c.x + Math.cos(a) * d, gy = c.y + Math.sin(a) * d;
        // fading trail
        for (let i = 1; i <= 4; i++) {
          const b = a - i * 0.12;
          g.fillStyle(SIDE_COLOR[side], 0.14 * (1 - i / 5)).fillCircle(c.x + Math.cos(b) * d, c.y + Math.sin(b) * d, R);
        }
        const teeth: Phaser.Math.Vector2[] = [];
        for (let k = 0; k < 20; k++) {
          const ta = (k / 20) * Math.PI * 2 + ang * 3;
          const rr = k % 2 ? R : R * 0.78;
          teeth.push(new Phaser.Math.Vector2(gx + Math.cos(ta) * rr, gy + Math.sin(ta) * rr));
        }
        g.fillStyle(0xb08a3a, 1).fillPoints(teeth, true);
        g.lineStyle(3, 0x4a3418, 1).strokePoints(teeth, true, true);
        g.fillStyle(0x5a4020, 1).fillCircle(gx, gy, R * 0.32);
        g.lineStyle(3, SIDE_COLOR[side], 0.8).strokeCircle(gx, gy, R * 0.55);
      }
      return;
    }
    // Tail: a tapering line of crimson segments out to a spiked tip.
    const n = 9;
    for (let i = 1; i <= 5; i++) {
      const a0 = ang - i * 0.1, a1 = ang - (i - 1) * 0.1;
      g.fillStyle(0xff7a1a, 0.12 * (1 - i / 6));
      g.slice(c.x, c.y, tip, a0, a1, false).fillPath();
    }
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1);
      const d = r * 0.7 + (tip - 14 - r * 0.7) * u;
      // a slight curve: later segments lag behind the swing
      const a = ang - u * 0.35;
      const w = 18 * (1 - u * 0.55);
      g.fillStyle(k % 2 ? 0xc0281f : 0x9a1f1a, 1).fillCircle(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, w);
    }
    const ta = ang - 0.35;
    const tx = c.x + Math.cos(ta) * (tip - 14), ty = c.y + Math.sin(ta) * (tip - 14);
    const ux = Math.cos(ta), uy = Math.sin(ta), px = -uy, py = ux;
    g.fillStyle(0xf2b631, 1).fillTriangle(tx + px * 18, ty + py * 18, tx - px * 18, ty - py * 18, tx + ux * 32, ty + uy * 32);
    g.lineStyle(3, 0x3a1a10, 1).strokeTriangle(tx + px * 18, ty + py * 18, tx - px * 18, ty - py * 18, tx + ux * 32, ty + uy * 32);
  }

  /** Boss pieces from the snapshots: Morwen's phylactery and skeleton, Vyraxis's fireball targets and burning ground. */
  private drawBossStuff() {
    const snaps = session.battle!.result.snapshots;
    const i = Math.min(snaps.length - 1, Math.floor(this.elapsed / TICK + 1e-6));
    const s = snaps[i];
    if (!s.phyl && !s.zones && !s.minions) return;
    const g = this.rockG;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 6);
    for (const [x, y, r, side, landed] of s.zones ?? []) {
      const p = this.screen([x, y]);
      const R = r * AS;
      if (!landed) {
        // Target circle: a red ring that pulses until the fireball lands.
        g.fillStyle(0xef4444, 0.12 + 0.1 * pulse).fillCircle(p.x, p.y, R);
        g.lineStyle(4, 0xef4444, 0.9).strokeCircle(p.x, p.y, R);
        g.lineStyle(2, 0xfca5a5, 0.7).strokeCircle(p.x, p.y, R * (0.3 + 0.7 * ((this.elapsed * 2) % 1)));
      } else {
        // Burning ground: layered flames that flicker.
        g.fillStyle(0x7c2d12, 0.55).fillCircle(p.x, p.y, R);
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + this.elapsed * 1.5;
          const fr = R * (0.25 + 0.15 * Math.sin(this.elapsed * 9 + k * 2));
          g.fillStyle(k % 2 ? 0xff7a1a : 0xffd84d, 0.55).fillCircle(p.x + Math.cos(a) * R * 0.5, p.y + Math.sin(a) * R * 0.5, fr);
        }
        g.lineStyle(3, SIDE_COLOR[side as Side], 0.35).strokeCircle(p.x, p.y, R);
      }
    }
    for (const [x, y, r, side] of s.phyl ?? []) {
      // Phylactery: a glowing soul jar on a little plinth.
      const p = this.screen([x, y]);
      const R = r * AS;
      g.fillStyle(0x7ff0ff, 0.12 + 0.12 * pulse).fillCircle(p.x, p.y, R * 1.6);
      g.fillStyle(0x3c3560, 1).fillRect(p.x - R * 0.8, p.y + R * 0.55, R * 1.6, R * 0.4);
      g.fillStyle(0x7ff0ff, 0.85).fillEllipse(p.x, p.y, R * 1.2, R * 1.5);
      g.fillStyle(0xe0fdff, 0.9).fillEllipse(p.x - R * 0.15, p.y - R * 0.2, R * 0.35, R * 0.5);
      g.lineStyle(3, 0x1a1428, 1).strokeEllipse(p.x, p.y, R * 1.2, R * 1.5);
      g.fillStyle(0xd8cfb2, 1).fillRect(p.x - R * 0.35, p.y - R * 0.95, R * 0.7, R * 0.25);
      g.lineStyle(2, SIDE_COLOR[side as Side], 0.7).strokeCircle(p.x, p.y, R * 1.6);
    }
    for (const [x, y, r] of s.minions ?? []) {
      // Skeleton: a small skull ball.
      const p = this.screen([x, y]);
      const R = r * AS;
      g.fillStyle(0x000000, 0.3).fillEllipse(p.x + 3, p.y + R * 0.8, R * 2, R * 0.6);
      g.fillStyle(0xe9e4d4, 1).fillCircle(p.x, p.y, R);
      g.lineStyle(3, 0x241a14, 1).strokeCircle(p.x, p.y, R);
      g.fillStyle(0x1a1428, 1).fillCircle(p.x - R * 0.38, p.y - R * 0.1, R * 0.26).fillCircle(p.x + R * 0.38, p.y - R * 0.1, R * 0.26);
      g.fillStyle(0x7ff0ff, 1).fillCircle(p.x - R * 0.38, p.y - R * 0.1, R * 0.1).fillCircle(p.x + R * 0.38, p.y - R * 0.1, R * 0.1);
      g.lineStyle(2, 0x241a14, 1).lineBetween(p.x - R * 0.4, p.y + R * 0.5, p.x + R * 0.4, p.y + R * 0.5);
    }
  }

  /** Taunt: a glowing chain from the taunter to the enemy it is dragging in. */
  private drawChain(pos: [number, number][]) {
    this.chain ??= this.add.graphics().setDepth(4);
    const g = this.chain;
    g.clear();
    for (const side of [0, 1] as Side[]) {
      if (this.elapsed > this.tauntEnd[side]) continue;
      const a = this.screen(pos[side]), b = this.screen(pos[1 - side]);
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
      g.lineStyle(10, 0xef4444, 0.25).lineBetween(a.x, a.y, b.x, b.y);
      // Chain links: alternating short dashes along the line.
      for (let s = 0; s < d; s += 18) {
        const e = Math.min(d, s + 11);
        g.lineStyle(s % 36 === 0 ? 5 : 3, s % 36 === 0 ? 0xfbbf24 : 0xcbd5e1, 0.95);
        g.lineBetween(a.x + ux * s, a.y + uy * s, a.x + ux * e, a.y + uy * e);
      }
    }
  }

  /** Projectiles from the sim snapshots, interpolated when the same bolt is in both snapshots. */
  private drawProjectiles() {
    const snaps = session.battle!.result.snapshots;
    const f = this.elapsed / TICK;
    const i = Math.min(snaps.length - 1, Math.floor(f + 1e-6));
    const a = snaps[i].proj ?? [], b = snaps[Math.min(snaps.length - 1, i + 1)].proj ?? [];
    const k = Math.min(1, Math.max(0, f - i));
    const g = this.projG;
    g.clear();
    const flying: [boolean, boolean] = [false, false];
    a.forEach((q, n) => {
      const nb = b[n];
      const same = nb && nb[2] === q[2] && nb[3] === q[3] && Math.hypot(nb[0] - q[0], nb[1] - q[1]) < 90;
      const x = same ? q[0] + (nb[0] - q[0]) * k : q[0], y = same ? q[1] + (nb[1] - q[1]) * k : q[1];
      // A champion with a 3D model has 3D projectiles.
      if (this.in3d(q[2] as Side)) return;
      const p = this.screen([x, y]);
      // Rex: envelopes, a telephone, a skateboard and the thrown item.
      if (this.champs[q[2] as Side].id === 'rex') {
        const foe = this.ballPos((1 - q[2]) as Side);
        const ang = Math.atan2(foe.y - p.y, foe.x - p.x);
        if (q[3] === 6) {
          flying[q[2]] = true;
          this.drawThrown(q[2] as Side, p.x, p.y);
        } else if (q[3] === 4) this.drawPhone(g, p.x, p.y, this.elapsed * 14 + n);
        else if (q[3] === 5) this.drawBoard(g, p.x, p.y, this.elapsed * 22 + n);
        else this.drawEnvelope(g, p.x, p.y, ang + Math.sin(this.elapsed * 18 + n) * 0.35, q[3] === 3);
        return;
      }
      if (this.champs[q[2] as Side].id === 'wren') {
        // Wren shoots arrows: they home on the foe, so point at them (else along the bolt's motion).
        const foe = this.ballPos((1 - q[2]) as Side);
        let ang = Math.atan2(foe.y - p.y, foe.x - p.x);
        if (Math.hypot(foe.x - p.x, foe.y - p.y) < 4 && same) ang = Math.atan2(nb[1] - q[1], nb[0] - q[0]);
        this.drawArrow(g, p.x, p.y, ang, q[3] as 0 | 1 | 2 | 3);
        return;
      }
      // Burdock's plants shoot thorns: a small green dart pointed at the enemy.
      if (q[3] === 7) {
        const foe = this.ballPos((1 - q[2]) as Side);
        const ang = Math.atan2(foe.y - p.y, foe.x - p.x), c = Math.cos(ang), sn = Math.sin(ang);
        g.fillStyle(0x14532d, 1).fillTriangle(p.x + c * 13, p.y + sn * 13, p.x - c * 9 - sn * 6, p.y - sn * 9 + c * 6, p.x - c * 9 + sn * 6, p.y - sn * 9 - c * 6);
        g.fillStyle(0x86efac, 1).fillTriangle(p.x + c * 10, p.y + sn * 10, p.x - c * 6 - sn * 3.5, p.y - sn * 6 + c * 3.5, p.x - c * 6 + sn * 3.5, p.y - sn * 6 - c * 3.5);
        return;
      }
      // Tilly's gears spin as they fly; a gear bent off Bolt glows gold and spins faster.
      if (this.champs[q[2] as Side].auto?.look === 'gear' && (q[3] === 0 || q[3] === 3)) {
        if (q[3] === 3) g.fillStyle(0xfcd34d, 0.3).fillCircle(p.x, p.y, 15);
        fx2d.gear(g, p.x, p.y, q[3] === 3 ? 9 : 7.5, this.elapsed * (q[3] === 3 ? 22 : 12) + n, q[3] === 3 ? 0xfde68a : 0xd4a64a, 0x7c5a1e);
        return;
      }
      // Every other bolt homes on the enemy, so it points at them (else along its own motion); see ui/abilityFx.ts for the looks.
      const id = this.champs[q[2] as Side].id;
      const foe = this.ballPos((1 - q[2]) as Side);
      let ang = Math.atan2(foe.y - p.y, foe.x - p.x);
      if (Math.hypot(foe.x - p.x, foe.y - p.y) < 4 && same) ang = Math.atan2(nb[1] - q[1], nb[0] - q[0]);
      const tt = this.elapsed;
      // Hektor's Snare Shot (the charged basic attack after a Runic Snare catches the enemy): a big cyan bolt with a pulsing halo (Roger).
      if (q[3] === 3 && id === 'hektor') return fx2d.fieldShot(g, p.x, p.y, ang, tt);
      if (q[3] === 0 && id === 'lyra') return fx2d.starBolt(g, p.x, p.y, ang, tt, n);
      if (q[3] === 0 && id === 'hektor') return fx2d.plasmaBolt(g, p.x, p.y, ang, tt, n);
      if (q[3] === 0 && id === 'fizzwick') return fx2d.dart(g, p.x, p.y, ang, tt, n);
      if (q[3] === 1 && id === 'lyra') return fx2d.arcaneLance(g, p.x, p.y, ang, tt, n);
      if (q[3] === 1 && id === 'kesh') return fx2d.twinFangs(g, p.x, p.y, ang, tt, n);
      if (q[3] === 1 && this.champs[q[2] as Side].scorch) return fx2d.fireball(g, p.x, p.y, ang, tt, n);
      // Searra's Fireblast flies orange.
      const [r, color] = q[3] === 0 ? [7, 0xc4b5fd] : q[3] === 1 ? [13, this.champs[q[2] as Side].scorch ? 0xff7a1a : 0xe879f9] : [11, 0xfde047];
      // Starfall (Lyra's bolt ultimate) flies as spinning gold stars, like the Galaxy's (Roger).
      if (q[3] === 2 && this.champs[q[2] as Side].ult.kind === 'barrage') {
        g.fillStyle(color, 0.25).fillCircle(p.x, p.y, r * 2);
        this.drawStar(g, p.x, p.y, r * 1.6, this.elapsed * 4 + n);
        return;
      }
      fx2d.comet(g, p.x, p.y, ang, r, color);
    });
    for (const sd of [0, 1] as Side[]) if (!flying[sd] && this.thrown[sd]) { this.thrown[sd]!.destroy(); this.thrown[sd] = null; }
  }

  /** Demo and Close: the thrown item's own art, spinning at the thrower's projectile (a coin purse if there was nothing to throw). */
  private drawThrown(side: Side, x: number, y: number) {
    let o = this.thrown[side];
    if (!o) {
      // Demo and Close fires once per fight, so its one 'demo' event names the item (the projectile can show before the event plays).
      const ev = session.battle!.result.events.find((e) => e.kind === 'demo' && e.side === side);
      const id = ev?.kind === 'demo' ? ev.item : null;
      o = id && this.textures.exists(artKey(id))
        ? this.add.image(0, 0, artKey(id)).setDepth(13)
        : text(this, 0, 0, id ? ITEM_BY_ID[id]?.icon ?? '💰' : '💰', 40).setOrigin(0.5).setDepth(13);
      if (o instanceof Phaser.GameObjects.Image) o.setScale(64 / Math.max(o.width, o.height));
      this.thrown[side] = o;
    }
    o.setPosition(x, y).setRotation(this.elapsed * 12);
  }

  /** An arrow with its tip at (x, y) pointing along `ang`: plain for autos, big glowing shaft for Piercing Arrow, gold for Volley,
   * and a huge crimson arrow with a long streak for the Snarebow's empowered Piercing Arrow (3). */
  private drawArrow(g: Phaser.GameObjects.Graphics, x: number, y: number, ang: number, kind: 0 | 1 | 2 | 3) {
    const [len, w, shaft, head, glow] =
      kind === 3 ? [84, 6, 0xfee2e2, 0xef4444, 0xf43f5e]
      : kind === 1 ? [64, 5, 0xe0f2fe, 0x38bdf8, 0x38bdf8] : kind === 2 ? [40, 3, 0xfef3c7, 0xfbbf24, 0xfde047] : [42, 3, 0xd6b38a, 0xe5e7eb, 0];
    const c = Math.cos(ang), s = Math.sin(ang);
    const at = (along: number, side: number) => ({ x: x + c * along - s * side, y: y + s * along + c * side });
    const tail = at(-len, 0), neck = at(-len * 0.3, 0);
    if (kind === 3) {
      // a long fading streak behind it, and a pulsing glow at the tip
      for (let i = 1; i <= 4; i++) {
        const a0 = at(-len - i * 40, 0), a1 = at(-len - (i - 1) * 40, 0);
        g.lineStyle(w * (5 - i), glow, 0.35 - i * 0.07).lineBetween(a0.x, a0.y, a1.x, a1.y);
      }
      g.fillStyle(glow, 0.3 + 0.15 * Math.sin(this.elapsed * 30)).fillCircle(x, y, 18);
    }
    if (glow) g.lineStyle(w * 4, glow, 0.25).lineBetween(tail.x, tail.y, x, y);
    // shaft
    g.lineStyle(w, shaft, 1).lineBetween(tail.x, tail.y, neck.x, neck.y);
    // head
    const hl = len * 0.32, hw = w * 2.4;
    const b1 = at(-hl, hw), b2 = at(-hl, -hw);
    g.fillStyle(head, 1).fillTriangle(x, y, b1.x, b1.y, b2.x, b2.y);
    // fletching
    const fl = len * 0.22, fw = w * 2;
    for (const sd of [1, -1]) {
      const f0 = at(-len + fl * 0.2, 0), f1 = at(-len - fl * 0.2, sd * fw), f2 = at(-len + fl, 0);
      g.fillStyle(kind === 2 ? 0xfbbf24 : 0xf8fafc, 0.95).fillTriangle(f0.x, f0.y, f1.x, f1.y, f2.x, f2.y);
    }
  }

  // ---------- effects ----------

  private ballPos(side: Side) {
    return { x: this.balls[side].x, y: this.balls[side].y };
  }

  private burst(x: number, y: number, color: number, n = 8) {
    if (this.a3) return;
    for (let i = 0; i < n; i++) {
      const sq = this.add.rectangle(x, y, 8, 8, color).setDepth(20).setAngle(Math.random() * 90);
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 50;
      this.tweens.add({ targets: sq, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, angle: sq.angle + 180, duration: 500 + Math.random() * 300, onComplete: () => sq.destroy() });
    }
  }

  private wave(side: Side, radius: number, color: number, filled: boolean) {
    if (this.in3d(side)) return;
    const { x, y } = this.ballPos(side);
    const g = this.add.graphics().setDepth(9).setPosition(x, y);
    const o = { r: this.rad(side) * AS, a: 0.9 };
    this.tweens.add({
      targets: o, r: radius, a: 0, duration: 450, ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        if (filled) g.fillStyle(color, o.a * 0.45).fillCircle(0, 0, o.r);
        g.lineStyle(6, color, o.a).strokeCircle(0, 0, o.r);
      },
      onComplete: () => g.destroy(),
    });
  }

  /**
   * How heavy a hit sounds: damage as a share of the target's max HP, so a hit that takes 10% sounds normal (1),
   * chip damage lighter and big chunks deeper and louder. Crits never sound lighter than a normal hit.
   */
  private hitWeight(foe: Side, dmg: number, crit: boolean) {
    const maxHp = this.stateAt().s.maxHp[foe] || 100;
    const w = Math.min(1.5, Math.max(0.3, Math.sqrt(Math.max(0, dmg) / (0.1 * maxHp))));
    return crit ? Math.max(1.1, w) : w;
  }

  private show(e: BattleEvent) {
    switch (e.kind) {
      case 'hit': {
        const foe = (1 - e.side) as Side;
        const p = this.ballPos(foe);
        const dmg = Math.round(e.amount - e.blocked);
        const ranged = !e.skill && !!this.champs[e.side].auto?.projectile;
        const burnTick = e.skill === 'Tar Burn' || e.skill === 'Scorched Earth';
        const hs = hitSound(this.champs[e.side].id, e, ranged);
        const hp = e.side === 0 ? 1 : 0.9, hw = this.hitWeight(foe, dmg, e.crit);
        const recorded = !!hs.key && sfx.has(hs.key), heard = !!hs.castIsHit && sfx.has(hs.castIsHit);
        if (recorded) sfx.extra(hs.key!, undefined, hp, hw);
        else if (!heard) sfx.play(hs.base, hp, hw, hs.synthOnly);
        if (hs.crit && (recorded || heard || hs.synthOnly)) sfx.play(hs.crit, hp, hw);
        // Demo and Close lands: the sale rings up (on the hit, clear of the ult stinger and voice line).
        if (e.skill && this.champs[e.side].ult.kind === 'demo' && e.skill === this.champs[e.side].ult.name) sfx.play('cash');
        if (e.skill === 'Split Shot') {
          // Tempest Bow's extra arrow lands with the main one: a smaller, paler number beside the target so the two don't stack (Roger, Dec 1).
          floatText(this, p.x + this.rad(foe) * AS + 30, p.y - 8, `-${dmg}`, DMG_COLOR.auto, 22, e.crit ? CRIT_GLOW : undefined);
          break;
        }
        // Every real hit brightens the target briefly; burn ticks (below) don't, they come twice a second.
        if (dmg > 0 && !burnTick) this.hitFlash(foe, e.crit || !!e.skill);
        // Hitstop: melee autos and crits freeze playback for a beat. A new hit extends the freeze, never stacks it.
        // Not during the finishing slow motion, which already lingers on the blow.
        if (dmg > 0 && !burnTick && !this.slowmo) {
          const ms = hitstopMs(e, ranged) / this.speed;
          if (ms > this.stopMs) this.stopMs = this.stopLen = ms;
        }
        if (burnTick) {
          // Tar burn ticks twice a second: orange-red numbers only, the flames on the body show the rest.
          floatText(this, p.x + (Math.random() - 0.5) * 40, p.y - 50, `-${dmg}`, DMG_COLOR.tarBurn, 28);
          break;
        }
        // Number color shows where the damage came from (Roger, Dec 3): autos white, physical skills orange, magic skills purple
        // (ults, burns and item procs count as skills). A crit keeps that color and gets a gold glow, so a crit auto and a crit skill differ.
        floatText(this, p.x + (Math.random() - 0.5) * 40, p.y - 50, `${e.crit ? 'CRIT ' : ''}-${dmg}`, DMG_COLOR[damageKind(e)],
          e.crit ? 38 : e.skill ? 34 : 28, e.crit ? CRIT_GLOW : undefined);
        this.burst(p.x, p.y, e.magic ? 0xa855f7 : 0xdc2626, e.skill ? 12 : 6);
        if (e.skill === 'Recall Slash') this.recallSlash(e.side);
        if (!e.skill && this.champs[e.side].auto?.look === 'dagger') this.daggerJab(e.side, e.crit);
        else if (!e.skill && this.champs[e.side].auto?.look === 'slash') this.swordSlash(e.side, e.crit);
        else if (!e.skill && this.champs[e.side].auto?.look === 'claw') this.clawSwipe(e.side, e.crit);
        else if (!e.skill && this.champs[e.side].auto?.look === 'whip') {
          // Burdock's vine whip: a quick green lash from him to the target.
          const a = this.ballPos(e.side);
          const l = this.add.graphics().setDepth(8);
          l.lineStyle(8, 0x14532d, 0.9).lineBetween(a.x, a.y, p.x, p.y);
          l.lineStyle(4, 0x4ade80, 1).lineBetween(a.x, a.y, p.x, p.y);
          this.tweens.add({ targets: l, alpha: 0, duration: 220, onComplete: () => l.destroy() });
        }
        else if (!e.skill && !this.champs[e.side].auto?.projectile && !this.champs[e.side].auto?.orbit && !this.in3d(e.side)) {
          // swing: a quick line from attacker to target
          const a = this.ballPos(e.side);
          const l = this.add.graphics().setDepth(8);
          l.lineStyle(6, SIDE_COLOR[e.side], 0.9).lineBetween(a.x, a.y, p.x, p.y);
          this.tweens.add({ targets: l, alpha: 0, duration: 200, onComplete: () => l.destroy() });
        }
        break;
      }
      case 'cast': {
        // Dragonborn casts come from Searra's dragon skills.
        const sk = (e.dragon ? this.champs[e.side].dragonSkills?.[e.slot] : undefined) ?? this.champs[e.side].skills[e.slot];
        sfx.cast(e.dragon && sfx.has(`cast:searradragon:${e.slot}`) ? 'searradragon' : this.champs[e.side].id, e.slot);
        const reach = (this.rad(e.side) + sk.range) * AS;
        const bossTint = BOSS_TINT[this.champs[e.side].id];
        if (bossTint && (sk.fx === 'ring' || sk.fx === 'push')) this.wave(e.side, reach, bossTint, true); // boss area skills: a wave in the boss's colour
        else if (sk.fx === 'bash') this.shieldBash(e.side, reach); // Shield Bash: a shield thrusts into the enemy
        else if (sk.fx === 'ring') this.seismicSlam(e.side, reach); // Seismic Slam: the ground quakes out to the range
        else if (sk.fx === 'push') {
          // Repulse: a gust out to its reach, brightest toward the enemy
          const c = this.ballPos(e.side), f = this.ballPos((1 - e.side) as Side);
          this.fx2(e.side).gustBurst(this, c.x, c.y, this.rad(e.side) * AS, reach, Math.atan2(f.y - c.y, f.x - c.x));
        }
        else if (sk.fx === 'blink') this.fx2(e.side).shadowBurst(this, this.ballPos(e.side).x, this.ballPos(e.side).y, this.rad(e.side) * AS + 50); // Shadowstep: smoke and shards where Kesh lands
        else if (sk.fx === 'fist') this.rockfist(e.side); // Rockfist: a punch lands on the enemy
        else if (sk.fx === 'rock') { /* Stonewall: the boulder's landing ('rock' event) is the effect */ }
        else if (sk.fx === 'mine' || sk.fx === 'tar') this.wave(e.side, this.rad(e.side) * AS + 22, sk.fx === 'mine' ? 0xff9a3d : 0x6b4423, false); // traps: a small ring where it is set
        else if (sk.fx === 'beam' || sk.fx === 'field') { /* Hektor: the warning line and the field are drawn from the snapshot */ }
        else if (sk.fx === 'flamewave') { /* Searra: the wave is drawn from the snapshot */ }
        else if (sk.fx === 'thrust' || sk.fx === 'clone') { /* Ruyi Thrust and Hair Clone: drawn from their 'thrust' and 'clone' events */ }
        else if (sk.fx === 'fireball') this.wave(e.side, this.rad(e.side) * AS + 24, 0xff7a1a, false);
        else if (sk.fx === 'bite') this.fx2(e.side).biteJaws(this, () => this.ballPos(e.side), () => this.ballPos((1 - e.side) as Side), this.rad(e.side) * AS); // Bite: jaws snap, the next swing bites
        else if (sk.fx === 'cleave' && !this.in3d(e.side)) this.cleaveArc(e.side);
        else if (sk.fx === 'skate') this.skateTrail(e.side); // Slide Deck: Rex rides off on a streak of wheel marks
        else if (sk.fx === 'vine') { /* Leechvine: the vine is drawn while it holds ('leech' event) */ }
        else if (sk.fx === 'chomp') this.chomp(e.side); // Flytrap: jaws snap shut on the enemy
        else if (sk.fx === 'fetch' || sk.fx === 'rattle') { /* Tilly: Bolt's own 'bolt' events are the show */ }
        else if (sk.fx === 'buff') this.fx2(e.side).quickdraw(this, () => this.ballPos(e.side), this.rad(e.side) * AS); // Quickdraw: speed lines whirl around the caster
        else this.wave(e.side, this.rad(e.side) * AS + 24, 0xe879f9, false); // bolt: a small flash; the bolt itself flies
        const p = this.ballPos(e.side);
        floatText(this, p.x, p.y - 64, e.skill, sk.fx === 'bash' || sk.fx === 'fist' ? '#fdba74' : this.champs[e.side].scorch ? '#fdba74' : '#c4b5fd', 22);
        break;
      }
      case 'heal': {
        // Only heals worth noticing chime, and never lifesteal (Roger).
        if (!e.lifesteal && e.amount >= 0.05 * (this.stateAt().s.maxHp[e.side] || 100) && !OLD_SOUNDS.has(this.champs[e.side].id)) sfx.extra('fx:heal', undefined, 1, 1, 0.6);
        const p = this.ballPos(e.side);
        floatText(this, p.x + 30, p.y - 30, `+${Math.round(e.amount)}`, '#86efac', 20);
        break;
      }
      case 'armor': {
        if (e.t === 0) break;
        const p = this.ballPos(e.side);
        floatText(this, p.x, p.y + 50, e.stat === 'dr' ? `🛡️ -${e.amount}% dmg` : `+${e.amount} ${e.stat === 'mr' ? '🧿' : '🛡️'}`, '#cbd5e1', 18);
        break;
      }
      case 'shield': {
        if (e.t > 0) sfx.play('shield');
        const p = this.ballPos(e.side);
        floatText(this, p.x - 30, p.y - 30, `+${e.amount} 🔷`, '#93c5fd', 18);
        break;
      }
      case 'thorns': {
        const p = this.ballPos((1 - e.side) as Side);
        floatText(this, p.x, p.y + 40, `-${e.amount} 🌵`, '#bef264', 18);
        break;
      }
      case 'taunt': {
        this.tauntEnd[e.side] = e.t + e.duration;
        const p = this.ballPos((1 - e.side) as Side);
        floatText(this, p.x, p.y + 56, 'Taunted!', '#f87171', 22);
        break;
      }
      case 'stun': {
        // stars circle the target only for Shield Bash's stun (matched by duration), so other stuns look as before
        if (this.champs[e.side].skills.some((s) => s.fx === 'bash' && s.stun === e.duration)) this.stunStars((1 - e.side) as Side, e.duration);
        const p = this.ballPos((1 - e.side) as Side);
        floatText(this, p.x, p.y + 56, 'Stunned', '#fde68a', 18);
        break;
      }
      case 'swing': {
        sfx.play('swing');
        this.weaponSwing(e.side, e.weapon, e.reach, !!e.counter);
        break;
      }
      case 'dash': {
        // Blade Step: a steel wake that follows Varrie from where she started as she charges, then fades.
        // (Blade Step's recorded cast already has the whoosh in it.)
        if (!(this.champs[e.side].id === 'varro' && sfx.has('cast:varro:1'))) sfx.play('swing');
        if (this.in3d(e.side)) break; // the 3D arena streaks the floor itself
        const a = this.screen([e.x0, e.y0]);
        const g = this.add.graphics().setDepth(8);
        const o = { k: 0 };
        this.tweens.add({
          targets: o, k: 1, duration: (e.dur * 1000 + 350) / this.speed,
          onUpdate: () => {
            const b = this.ballPos(e.side);
            const fade = Math.min(1, Math.max(0, (1 - o.k) * 3));
            g.clear();
            // Dragonborn's charge streaks fire (the burning trail itself comes from the fire layer); Blade Step is steel.
            const hot = !!this.champs[e.side].scorch;
            g.lineStyle(this.rad(e.side) * AS * 1.6, hot ? 0xff7a1a : 0xe2e8f0, (hot ? 0.3 : 0.16) * fade).lineBetween(a.x, a.y, b.x, b.y);
            g.lineStyle(5, hot ? 0xfff1b0 : 0xffffff, 0.7 * fade).lineBetween(a.x, a.y, b.x, b.y);
          },
          onComplete: () => g.destroy(),
        });
        break;
      }
      case 'block': {
        sfx.play('block');
        const p = this.ballPos(e.side);
        fx2d.spellBlock(this, () => this.ballPos(e.side), this.rad(e.side) * AS);
        floatText(this, p.x, p.y - 60, 'Blocked!', '#93c5fd', 24);
        break;
      }
      case 'rock': {
        // Boulder drops in from above: a falling shadow-stone that lands with dust and a thud.
        sfx.play('rockDrop');
        if (this.a3) break; // the 3D boulder falls and lands on its own
        const p = this.screen([e.x, e.y]);
        const R = e.r * AS;
        const fall = this.add.circle(p.x, p.y - 160, R, 0x8a7a66).setDepth(16).setStrokeStyle(3, 0x3b3128);
        this.tweens.add({
          targets: fall, y: p.y, duration: 140, ease: 'Quad.easeIn',
          onComplete: () => {
            fall.destroy();
            this.rubble(p.x, p.y, 10, R + 30);
            this.cameras.main.shake(120, 0.004);
          },
        });
        break;
      }
      case 'rockBlock': {
        sfx.play(e.left > 0 ? 'rockBlock' : 'rockBreak');
        const p = this.screen([e.x, e.y]);
        this.rubble(p.x, p.y, 4, 28);
        break;
      }
      case 'rockGone': {
        const p = this.screen([e.x, e.y]);
        if (e.broke) {
          sfx.play('rockBreak');
          this.rubble(p.x, p.y, 14, 70);
          floatText(this, p.x, p.y - 30, 'Crumbled', '#d6c3a5', 18);
        } else this.rubble(p.x, p.y, 6, 30);
        break;
      }
      case 'trap': {
        const p = this.screen([e.x, e.y]);
        floatText(this, p.x, p.y - 30, 'Trap set', '#d1d5db', 16);
        break;
      }
      case 'trapGone':
        break;
      case 'mine': {
        sfx.play('mineSet');
        break;
      }
      case 'beam': {
        sfx.play('beam');
        const b = this.screen([e.x1, e.y1]);
        this.burst(b.x, b.y, 0xef4444, 5);
        if (e.wall) {
          const a = this.screen([(e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2]);
          floatText(this, a.x, a.y - 20, 'Fire wall!', '#fb923c', 20);
        }
        break;
      }
      case 'orbital': {
        sfx.play('orbital');
        this.orbitalBeam(e.x, e.y, e.r, e.hit);
        break;
      }
      case 'mineGone': {
        const p = this.screen([e.x, e.y]);
        if (e.how === 'pop') {
          sfx.play('minePop');
          this.burst(p.x, p.y, 0x9ca3af, 4);
        } else if (e.look === 'tar') {
          this.burst(p.x, p.y, 0x4a2d16, 10);
          const foe = this.ballPos((1 - e.side) as Side);
          floatText(this, foe.x, foe.y + 56, 'Tarred!', '#d6a56b', 22);
        } else {
          sfx.play('mineBoom');
          const ult = this.champs[e.side].ult;
          this.explosion(p.x, p.y, (e.how === 'big' && ult.kind === 'boom' ? ult.blast : 70) * AS, e.how === 'big');
        }
        break;
      }
      case 'bolt': {
        // Tilly's dog Bolt.
        const p = this.screen([e.x, e.y]);
        const champ = this.champs[e.side];
        if (e.what === 'rattle') {
          const r = (champ.skills.find((k) => k.rattle)?.rattle?.radius ?? 130) * AS;
          this.fx2(e.side).rattleBurst(this, p.x, p.y, r);
        } else if (e.what === 'burst') {
          const r = (champ.ult.kind === 'overwind' ? champ.ult.radius : 150) * AS;
          this.explosion(p.x, p.y, r, true);
          this.burst(p.x, p.y, 0xd4a64a, 16);
        } else if (e.what === 'part') {
          sfx.extra('fx:part', 'pickup');
          this.burst(p.x, p.y, 0xfcd34d, 6);
          floatText(this, p.x, p.y - 30, '🔧 Part!', '#fcd34d', 18);
        } else if (e.what === 'rebuilt') {
          sfx.play('rebuilt');
          this.burst(p.x, p.y, 0xfde68a, 10);
          floatText(this, p.x, p.y - 34, 'Bolt is back!', '#fde68a', 20);
        } else if (e.what === 'fetch') {
          floatText(this, p.x, p.y - 30, 'Woof!', '#fde68a', 18);
          sfx.play('bark');
        }
        else if (e.what === 'recall') floatText(this, p.x, p.y - 30, 'Here, boy!', '#fde68a', 16);
        break;
      }
      case 'leech': {
        this.vineUntil[e.side] = e.t + e.duration;
        break;
      }
      case 'bloom': {
        this.plantBloom(e);
        break;
      }
      case 'snare': {
        // Snarebow's steel jaws; a Snarevine root (Burdock) keeps the stun sound.
        if (OLD_SOUNDS.has(this.champs[e.side].id)) sfx.play('stun');
        else sfx.extra('fx:snare', 'stun');
        const p = this.ballPos((1 - e.side) as Side);
        fx2d.snareClamp(this, () => this.ballPos((1 - e.side) as Side), this.rad((1 - e.side) as Side) * AS);
        floatText(this, p.x, p.y + 56, 'Snared!', '#e5e7eb', 22);
        break;
      }
      case 'berserk': {
        if (e.as <= 0) break;
        sfx.extra('fx:berserk');
        const p = this.ballPos(e.side);
        fx2d.rage(this, () => this.ballPos(e.side), this.rad(e.side) * AS);
        floatText(this, p.x, p.y + 60, `BERSERK +${Math.round(e.as * 100)}% AS`, '#f87171', 24);
        break;
      }
      case 'thrust': {
        if (!this.a3) this.staffThrust(e.side, e.x0, e.y0, e.x1, e.y1);
        break;
      }
      case 'clone': {
        if (!this.a3) this.hairPuff(e.x, e.y, e.temp ? 6 : 10);
        break;
      }
      case 'cloneHit': {
        const p = this.screen([e.x, e.y]);
        floatText(this, p.x, p.y - 30, `-${e.amount}`, '#fde68a', 18);
        break;
      }
      case 'cloneGone': {
        if (!this.a3) this.hairPuff(e.x, e.y, e.broke ? 14 : 6);
        if (e.broke) {
          const p = this.screen([e.x, e.y]);
          floatText(this, p.x, p.y + 30, 'Clone destroyed', '#fbbf24', 17);
        }
        break;
      }
      case 'buff': {
        const p = this.ballPos(e.side);
        floatText(this, p.x, p.y + 60, `+${Math.round(e.as * 100)}% attack speed`, '#fbbf24', 20);
        break;
      }
      case 'reset': {
        const p = this.ballPos(e.side);
        // Trapper's Snarebow snares reset Piercing Arrow; Nightfall Kris resets both skills.
        if (this.champs[e.side].id === 'wren') {
          this.wave(e.side, this.rad(e.side) * AS + 30, 0xf43f5e, false);
          floatText(this, p.x, p.y - 56, 'Piercing Arrow ready!', '#fb7185', 18);
        } else floatText(this, p.x, p.y + 56, 'Skills reset!', '#c4b5fd', 18);
        break;
      }
      case 'knock': {
        sfx.play('knock');
        const p = this.ballPos((1 - e.side) as Side);
        floatText(this, p.x, p.y + 56, 'Knocked back', '#67e8f9', 20);
        break;
      }
      case 'grow': {
        sfx.play('grow');
        const p = this.ballPos(e.side);
        this.fx2(e.side).growthChips(this, () => this.ballPos(e.side), e.radius * AS);
        floatText(this, p.x, p.y + e.radius * AS + 14, `Growth ${e.stacks} · +${e.hp} max HP`, '#e7c98a', 18);
        break;
      }
      case 'slow': {
        const p = this.ballPos((1 - e.side) as Side);
        floatText(this, p.x, p.y + 56, 'Slowed', '#a5b4fc', 18);
        break;
      }
      case 'ult': {
        this.ultCount[e.side]++;
        const ult = this.champs[e.side].ult;
        const p = this.ballPos(e.side);
        sfx.ult(this.champs[e.side].id);
        this.ultLine(e.side, p, 'lines', session.battle!.result.events.some((b) => b.kind === 'berserk' && b.side === e.side && b.t === e.t && b.as > 0));
        if (ult.kind === 'grow') {
          this.fx2(e.side).landslide(this, p.x, p.y, this.rad(e.side) * AS, (this.rad(e.side) + ult.range) * AS);
          this.rubble(p.x, p.y, 10, ult.range * AS * 0.8);
          this.cameras.main.shake(220, 0.008);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon} +${e.amount} HP`, '#fbbf24', 30);
        } else if (ult.kind === 'taunt') {
          this.fx2(e.side).challengeRoar(this, p.x, p.y, this.rad(e.side) * AS, 170);
          this.cameras.main.shake(160, 0.006);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon} +${e.amount} 🔷 🌵`, hex(C.accent), 30);
        } else if (ult.kind === 'recall') {
          // Blade Recall: the flying blades are the show; a steel flash and the blade count.
          this.cameras.main.flash(160, 90, 100, 120);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon} ×${e.amount}`, '#e2e8f0', 30);
        } else if (ult.kind === 'orbital') {
          // Orbital Laser: a red lock-on flash; the target circle and the strike are the show.
          this.cameras.main.flash(140, 120, 20, 20);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#f87171', 30);
        } else if (ult.kind === 'hairs') {
          // Thousand Hairs: a golden flash; the clones popping up around the enemy are the show.
          this.cameras.main.flash(140, 120, 90, 20);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#fbbf24', 30);
        } else if (ult.kind === 'overwind') {
          // Overwind: Bolt's burst ('bolt' burst event) is the show; a brass flash and the banner.
          this.cameras.main.flash(160, 120, 90, 20);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#fcd34d', 30);
        } else if (ult.kind === 'bloom') {
          // Photosynthesis: a wash of sunlight; the plants firing are the show.
          this.wave(e.side, 150, 0xfde047, true);
          this.cameras.main.flash(160, 110, 120, 30);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#fde047', 30);
        } else if (ult.kind === 'dragon') {
          // Dragonborn: a burst of flame and a roar; the charge and the wings are the show.
          this.fx2(e.side).dragonRoar(this, () => this.ballPos(e.side), this.rad(e.side) * AS, 160);
          this.cameras.main.flash(180, 140, 60, 10);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#fb923c', 30);
        } else if (ult.kind === 'demo') {
          fx2d.salePitch(this, p.x, p.y, 120);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#4ade80', 30);
        } else if (ult.kind === 'boom') {
          // Big Boom: each mine's own explosion ('mineGone' big) is the show; a warm flash ties them together.
          this.cameras.main.flash(200, 120, 60, 10);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon} ×${e.amount}`, '#fb923c', 30);
        } else if (ult.kind === 'nova') {
          this.bossUlt(e.side, ult.look, ult.range);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#fde68a', 30);
        } else {
          if (ult.kind === 'barrage') this.fx2(e.side).starBurst(this, p.x, p.y, 200);
          else this.wave(e.side, 200, 0xfde047, false);
          this.cameras.main.flash(180, 60, 40, 120);
          floatText(this, p.x, p.y - 80, `${ult.name.toUpperCase()}! ${ult.icon}`, '#fde047', 30);
        }
        break;
      }
      case 'revive': {
        sfx.play('revive');
        const p = this.ballPos(e.side);
        fx2d.reviveLight(this, () => this.ballPos(e.side), this.rad(e.side) * AS, AY);
        floatText(this, p.x, p.y - 80, `REVIVED! ${e.amount} HP`, '#fde68a', 30);
        break;
      }
      case 'veil': {
        sfx.play('veil');
        const p = this.ballPos(e.side);
        this.fx2(e.side).veilShroud(this, () => this.ballPos(e.side), this.rad(e.side) * AS);
        floatText(this, p.x, p.y + 56, 'Veiled', '#c4b5fd', 18);
        break;
      }
      case 'stasis': {
        sfx.play('stasis');
        const p = this.ballPos(e.side);
        fx2d.stasisCrystal(this, () => this.ballPos(e.side), this.rad(e.side) * AS, (e.duration * 1000) / this.speed);
        floatText(this, p.x, p.y - 80, `INVULNERABLE ${e.duration}s`, '#fde68a', 26);
        break;
      }
      case 'demo': {
        // Demo and Close: the item goes flying; a price tag pops off Rex. The cash register rings when it lands.
        const p = this.ballPos(e.side);
        const name = e.item ? ITEM_BY_ID[e.item]?.name ?? 'item' : 'coin purse';
        floatText(this, p.x, p.y + 60, e.item ? `Sold ${name}! +${e.gold} 🪙` : `${name}!`, '#86efac', 22);
        break;
      }
      case 'execute': {
        // The mark pays out: cash register, a shower of gold and a big banner.
        sfx.play('cash');
        const foe = (1 - e.side) as Side;
        const p = this.ballPos(foe);
        this.burst(p.x, p.y, 0xfacc15, 24);
        fx2d.dealClosed(this, () => this.ballPos(foe), this.rad(foe) * AS);
        this.cameras.main.flash(200, 120, 110, 20);
        floatText(this, p.x, p.y - 90, `💲 DEAL CLOSED 💲`, '#facc15', 36, CRIT_GLOW);
        this.ultLine(e.side, this.ballPos(e.side), 'close');
        break;
      }
      case 'phase': {
        // A boss hits half HP and changes: a banner, a shake, and for Vyraxis a lift into the air.
        const p = this.ballPos(e.side);
        sfx.ult(this.champs[e.side].id);
        this.cameras.main.shake(260, 0.01);
        this.wave(e.side, 160, 0xfde68a, false);
        floatText(this, W / 2, AY + 80, `${this.champs[e.side].name.toUpperCase()} · ${e.name}!`, '#fde68a', 30);
        if (e.fly) {
          const ball = this.balls[e.side];
          this.tweens.add({ targets: ball, scale: 1.35, alpha: 0.45, duration: 300, yoyo: true, hold: Math.max(0, e.fly * 1000 / this.speed - 600), onComplete: () => ball.setScale(1).setAlpha(1) });
          floatText(this, p.x, p.y + 60, 'In the air', '#fca5a5', 18);
        }
        break;
      }
      case 'plate': {
        const p = this.ballPos(e.side);
        this.burst(p.x, p.y, 0xc9a24a, 10);
        sfx.play('block');
        floatText(this, p.x, p.y + 60, `Plate off! ${e.left} left`, '#fde68a', 20);
        break;
      }
      case 'phylGone': {
        const p = this.screen([e.x, e.y]);
        this.burst(p.x, p.y, 0x7ff0ff, 14);
        this.cameras.main.flash(140, 60, 160, 180);
        sfx.play('block');
        floatText(this, p.x, p.y - 40, 'Phylactery smashed!', '#7ff0ff', 22);
        break;
      }
      case 'fireball': {
        const p = this.screen([e.x, e.y]);
        this.explosion(p.x, p.y, e.r * AS * 1.1, false);
        break;
      }
      case 'fatigue': {
        sfx.play('fatigue');
        this.frame.clear();
        this.frame.lineStyle(10, 0xc084fc, 0.8).strokeRect(AX - 14, AY - 14, ARENA.w * AS + 28, ARENA.h * AS + 28);
        this.tweens.add({ targets: this.frame, alpha: { from: 1, to: 0 }, duration: 600 });
        floatText(this, W / 2, AY + 30, `Fatigue -${e.amount}`, '#c084fc', 24);
        break;
      }
    }
  }

  /** Boss ultimates: a steam beam at the enemy, a dragonfire blast, a crown of ash or a grave-cold burst. */
  private bossUlt(side: Side, look: 'beam' | 'crown' | 'raise' | 'inferno', range: number) {
    const a = this.ballPos(side), b = this.ballPos((1 - side) as Side);
    if (look === 'beam') {
      const g = this.add.graphics().setDepth(16);
      const o = { w: 34, a: 1 };
      this.tweens.add({
        targets: o, w: 6, a: 0, duration: 520, ease: 'Cubic.easeIn',
        onUpdate: () => {
          g.clear();
          g.lineStyle(o.w * 2, 0xff7a1a, o.a * 0.35).lineBetween(a.x, a.y, b.x, b.y);
          g.lineStyle(o.w, 0xffd84d, o.a).lineBetween(a.x, a.y, b.x, b.y);
          g.lineStyle(o.w * 0.35, 0xffffff, o.a).lineBetween(a.x, a.y, b.x, b.y);
        },
        onComplete: () => g.destroy(),
      });
      this.cameras.main.shake(200, 0.007);
    } else if (look === 'inferno') {
      this.wave(side, (this.rad(side) + range) * AS, 0xff7a1a, true);
      this.explosion(b.x, b.y, 90, true);
    } else if (look === 'crown') {
      this.wave(side, (this.rad(side) + range) * AS, 0x8b5cf6, true);
      this.burst(b.x, b.y, 0xc084fc, 12);
      this.cameras.main.flash(160, 60, 20, 90);
    } else {
      this.wave(side, 180, 0x7ff0ff, true);
      this.cameras.main.flash(140, 40, 120, 140);
    }
  }

  /** Slide Deck: two wheel-mark streaks follow Rex for the length of the ride, then fade. */
  private skateTrail(side: Side) {
    const a = this.ballPos(side);
    const g = this.add.graphics().setDepth(8);
    const o = { k: 0 };
    this.tweens.add({
      targets: o, k: 1, duration: 800 / this.speed,
      onUpdate: () => {
        const b = this.ballPos(side);
        const fade = Math.min(1, (1 - o.k) * 2);
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const nx = (-(b.y - a.y) / d) * 8, ny = ((b.x - a.x) / d) * 8;
        g.clear();
        g.lineStyle(this.rad(side) * AS * 1.4, 0x22d3ee, 0.12 * fade).lineBetween(a.x, a.y, b.x, b.y);
        g.lineStyle(3, 0x0f172a, 0.6 * fade).lineBetween(a.x + nx, a.y + ny, b.x + nx, b.y + ny).lineBetween(a.x - nx, a.y - ny, b.x - nx, b.y - ny);
      },
      onComplete: () => g.destroy(),
    });
  }

  /**
   * Ultimate voice line: a callout over the ball and a spoken cue (see data/voiceLines.ts), a random line each time,
   * for both sides.
   */
  private ultLine(side: Side, p: { x: number; y: number }, set: 'lines' | 'close' = 'lines', berserk = false) {
    const id = this.champs[side].id;
    const v = ULT_VOICE[id];
    const lines = v?.[set];
    if (!v || !lines?.length) return;
    const line = lines[randomVoiceLine(lines.length)];
    const y = Math.max(AY + 30, p.y - 130);
    const t = text(this, Phaser.Math.Clamp(p.x, 200, W - 200), y, `“${line}”`, 26, v.color, { fontStyle: 'italic bold', stroke: '#000000', strokeThickness: 5 })
      .setOrigin(0.5).setDepth(55).setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, y: y - 30, alpha: 0, delay: 1300, duration: 600, onComplete: () => t.destroy() });
    const say = () => voice.say(line, { pitch: v.pitch, rate: v.rate, voice: v.voice, interrupt: set === 'close' });
    // Berserker's Heart: Brakka yells first, then speaks.
    if (berserk && sfx.has('fx:berserk')) this.time.delayedCall(1000, say);
    else say();
  }

  /**
   * Fight-end voice (Roger, Dec 17): the loser's knockout line now, the winner's win line about 1.6 s later
   * (after the knockout line if that runs longer). Both sides speak, ghosts and bots too.
   */
  private endLines() {
    if (this.endLinesSaid) return;
    this.endLinesSaid = true;
    const winner = session.battle!.result.winner as Side;
    const ko = voice.moment(this.champs[(1 - winner) as Side].id, 'ko', { interrupt: true }) ?? 0;
    this.time.delayedCall(Math.max(1600, ko * 1000 + 250), () => voice.moment(this.champs[winner].id, 'win', { interrupt: true }));
  }

  /** Wall bounces and the two balls knocking together, read from the snapshots (positions are clamped to the walls). */
  private bounceSounds() {
    const snaps = session.battle!.result.snapshots;
    const upto = Math.min(snaps.length - 1, Math.floor(this.elapsed / TICK + 1e-6));
    if (upto - this.bounceSnap > 10) this.bounceSnap = upto - 10; // after a pause or a long frame, don't replay a burst
    const atWall = (s: Snapshot, sd: Side) => {
      const [x, y] = s.pos[sd], r = s.size[sd] + 1;
      return x <= r || y <= r || x >= ARENA.w - r || y >= ARENA.h - r;
    };
    const onRock = (s: Snapshot, sd: Side) =>
      (s.rocks ?? []).some(([x, y, r]) => Math.hypot(s.pos[sd][0] - x, s.pos[sd][1] - y) <= s.size[sd] + r + 1.5);
    const touching = (s: Snapshot) => Math.hypot(s.pos[0][0] - s.pos[1][0], s.pos[0][1] - s.pos[1][1]) <= s.size[0] + s.size[1] + 1.5;
    for (let k = this.bounceSnap + 1; k <= upto; k++) {
      const a = snaps[k - 1], b = snaps[k];
      for (const sd of [0, 1] as Side[]) if (atWall(b, sd) && !atWall(a, sd)) sfx.play('wall', sd === 0 ? 1.1 : 0.9);
      if (touching(b) && !touching(a)) sfx.play('clash');
      for (const sd of [0, 1] as Side[]) if (onRock(b, sd) && !onRock(a, sd)) sfx.play('rockBump', sd === 0 ? 1.1 : 0.9);
    }
    this.bounceSnap = Math.max(this.bounceSnap, upto);
  }

  /** True while the fight is playing back (not paused, not on the results panel); read by ui/frameRate.ts. */
  get playing() {
    return !this.done && !this.paused;
  }

  update(_time: number, delta: number) {
    if (this.a3wait) return;
    const drawn = this.a3frames;
    this.tick(delta);
    // Paused, held on a hit, dying or over: the 3D arena still draws (held still while paused; the knockout and the
    // winner's cheer play on).
    if (this.a3 && this.a3frames === drawn) this.draw3d(this.paused || this.stopMs > 0 ? 0 : delta);
  }

  private tick(delta: number) {
    if (this.done || this.dying || this.paused) return;
    const battle = session.battle!;
    if (this.stopMs > 0) {
      // Hitstop: hold the fight on the impact frame, then ease back in; time left over after it ends runs as normal.
      const rate = hitstopRate(this.stopMs, this.stopLen);
      const held = Math.min(this.stopMs, delta);
      this.stopMs -= held;
      delta = delta - held + held * rate;
      if (delta <= 0) return;
    }
    if (!this.slowmo && battle.result.duration - this.elapsed <= SLOWMO_SIM) this.startSlowmo();
    this.elapsed = Math.min(battle.result.duration, this.elapsed + (delta / 1000) * (this.slowmo ? SLOWMO_RATE : this.speed));
    if (!this.fatigued && this.elapsed >= FATIGUE_START) {
      this.fatigued = true;
      music.sting(fatigueMood(this.round));
    }
    this.draw3d(delta);
    const events = battle.result.events;
    let shown = 0;
    while (this.nextEvent < events.length && events[this.nextEvent].t <= this.elapsed) {
      const ev = events[this.nextEvent];
      // Fire cells are the arena's state, not a flourish: never skipped, however many events land at once.
      if (ev.kind === 'fire') {
        this.addFire(ev.side, ev.cells);
        this.nextEvent++;
        continue;
      }
      // Plants firing with Photosynthesis are light and all land on one tick: never skipped either.
      if (ev.kind === 'bloom') {
        this.plantBloom(ev);
        this.nextEvent++;
        continue;
      }
      this.drawState();
      if (shown++ < 8) this.show(events[this.nextEvent]);
      else if (events[this.nextEvent].kind === 'ult') this.ultCount[(events[this.nextEvent] as { side: Side }).side]++;
      this.nextEvent++;
    }
    this.bounceSounds();
    this.drawState();
    if (this.slowmo) this.followFight(delta);
    if (this.elapsed >= battle.result.duration) this.playDeath();
  }

  /** Killing blow coming: slow everything down and zoom in a little. */
  private startSlowmo() {
    this.slowmo = true;
    this.tweens.timeScale = SLOWMO_RATE;
    // In 3D the arena's own camera pushes in; the HUD stays put.
    if (!this.a3) this.cameras.main.zoomTo(1.12, 300, 'Sine.easeOut');
  }

  /** During the slow motion the camera drifts toward the two fighters (both stay in view at this zoom). */
  private followFight(delta: number) {
    if (this.a3) return;
    const cam = this.cameras.main;
    const [a, b] = this.balls;
    const ax = AX + (ARENA.w * AS) / 2, ay = AY + (ARENA.h * AS) / 2;
    const tx = (ax + (a.x + b.x) / 2) / 2, ty = (ay + (a.y + b.y) / 2) / 2;
    const k = Math.min(1, delta / 150);
    cam.centerOn(cam.midPoint.x + (tx - cam.midPoint.x) * k, cam.midPoint.y + (ty - cam.midPoint.y) * k);
  }

  /** The loser's ball flashes, bursts into shards and shrinks away; then the results panel opens. */
  private playDeath() {
    if (this.dying || this.done) return;
    this.dying = true;
    music.play(null); // the result's jingle comes next
    this.tweens.timeScale = 1;
    const battle = session.battle!;
    const won = battle.result.winner === 0;
    const loser = (1 - battle.result.winner) as Side;
    const ball = this.balls[loser];
    voice.stop();
    sfx.play('death', won ? 0.8 : 1);
    this.endLines();
    this.shieldRing[loser].clear();
    if (this.a3) {
      // The 3D champion is knocked over in the arena; the results follow once that has played.
      this.time.delayedCall(A3_DEATH_MS, () => this.finish());
      return;
    }
    // The loser's orbiting weapon goes with them.
    const { pos, wpn } = this.stateAt();
    wpn[loser] = null;
    this.drawWeapons(pos, wpn);
    this.cameras.main.shake(180, 0.006);

    // White flash over the ball, then pop and shrink away with a spin.
    const r = this.rad(loser) * AS;
    const flash = this.add.circle(ball.x, ball.y, r + 4, 0xffffff, 0.95).setDepth(12);
    this.tweens.add({ targets: flash, alpha: 0, scale: 1.8, duration: 260, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
    this.tweens.chain({
      targets: ball,
      tweens: [
        { scale: 1.2, duration: 110, ease: 'Quad.easeOut' },
        { scale: 0, angle: 200, alpha: 0, duration: DEATH_MS - 200, ease: 'Back.easeIn' },
      ],
    });
    // Shards in the loser's colour.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
      const d = r * (1.4 + Math.random() * 1.2);
      const shard = this.add.circle(ball.x, ball.y, 4 + Math.random() * 5, i % 3 ? SIDE_COLOR[loser] : 0xffffff, 1).setDepth(12);
      this.tweens.add({
        targets: shard, x: ball.x + Math.cos(a) * d, y: ball.y + Math.sin(a) * d, alpha: 0, scale: 0.3,
        duration: 380 + Math.random() * 200, ease: 'Cubic.easeOut', onComplete: () => shard.destroy(),
      });
    }
    this.time.delayedCall(DEATH_MS + 120, () => this.finish());
  }

  /** Overlay with a fighter's backpack and stats. The fight pauses while it is open. */
  private showBackpack(side: Side) {
    if (this.peek) this.peek.destroy();
    this.paused = true;
    const battle = session.battle!;
    const board: Board = side === 0 ? battle.playerBoard : battle.enemyBoard;
    const name = side === 0 ? 'Your' : `${battle.enemyName}'s`;
    const root = this.add.container(0, 0).setDepth(this.done ? 90 : 70);
    this.peek = root;
    const shade = this.add.rectangle(0, 0, W, H, 0x000000, 0.7).setOrigin(0).setInteractive();
    const PY = 150, PH = 920;
    const g = this.add.graphics();
    g.fillStyle(0x1b1828, 1).fillRoundedRect(16, PY, W - 32, PH, 18);
    g.lineStyle(3, SIDE_COLOR[side], 1).strokeRoundedRect(16, PY, W - 32, PH, 18);
    root.add([shade, g, text(this, W / 2, PY + 36, `🎒 ${name} backpack`, 28, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5)]);

    const cell = 72, gx = (W - BOARD_W * cell) / 2, gy = PY + 76;
    const slots = this.add.graphics();
    slots.fillStyle(0x12101b, 1).fillRoundedRect(gx - 6, gy - 6, BOARD_W * cell + 12, BOARD_H * cell + 12, 10);
    root.add(slots);
    const info = text(this, 40, gy + BOARD_H * cell + 200, 'Tap an item to see what it does.', 18, '#a59fc0', { wordWrap: { width: W - 80 }, lineSpacing: 4 });
    for (const b of board.bags) {
      const t = drawItem(this, b.defId, b.rot, cell);
      t.setPosition(gx + b.x * cell, gy + b.y * cell);
      root.add(t);
    }
    for (const it of board.items) {
      const t = drawItem(this, it.defId, it.rot, cell);
      t.setPosition(gx + it.x * cell, gy + it.y * cell);
      const def = getDef(it.defId);
      const z = this.add.zone(gx + it.x * cell, gy + it.y * cell, t.getData('pw'), t.getData('ph')).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => info.setText(`${def.icon} ${def.name}\n${'desc' in def ? def.desc : ''}`).setColor('#f3efe0'));
      root.add([t, z]);
    }

    const st = computeStats(this.champs[side].id, this.round, board);
    const pct = (v: number) => `${Math.round(v * 100)}%`;
    const lines = [
      `❤️ ${st.maxHp} HP   ⚔️ ${st.ad} AD   ✨ ${st.ap} AP   ⚡ +${pct(st.as)} AS`,
      `🛡️ ${st.armor} armor   🧿 ${st.mr} MR   🎯 ${pct(st.crit)} crit   🩸 ${pct(st.lifesteal)} lifesteal`,
      `💧 ${st.startMana} start mana, +${st.manaRegen}/s   ⏱️ ${st.haste} haste (-${pct(1 - hasteMult(st.haste))} cooldowns)   🌿 ${st.regen} regen/s   🌵 ${st.thorns} thorns`,
      `🩸 Lifesteal: heals from basic attacks only`,
      `🌵 Thorns: hits back on enemy attacks, skills and ultimates`,
    ];
    root.add(text(this, 40, gy + BOARD_H * cell + 26, lines.join('\n'), 18, '#e7e2f7', { lineSpacing: 10 }));
    root.add(info);

    const other = (1 - side) as Side;
    const close = () => { root.destroy(); this.peek = undefined; this.paused = false; };
    const b1 = button(this, W / 2 - 160, PY + PH - 60, 280, 70, other === 0 ? '🎒 Your bag' : '🎒 Their bag', () => this.showBackpack(other), { size: 24 });
    const b2 = button(this, W / 2 + 160, PY + PH - 60, 280, 70, this.done ? '✕ Close' : '▶ Resume', close, { size: 24, fill: 0x166534 });
    root.add([b1, b2]);
  }

  /** A board drawn small and centred in the given box, cropped to its bags. */
  private miniBoard(board: Board, x: number, y: number, w: number, h: number) {
    const c = this.add.container(0, 0);
    const cells = [...board.bags, ...board.items].flatMap((p) => {
      const { w: pw, h: ph } = size(p.defId, p.rot);
      return [[p.x, p.y], [p.x + pw, p.y + ph]];
    });
    if (!cells.length) return c;
    const x0 = Math.min(...cells.map((q) => q[0])), y0 = Math.min(...cells.map((q) => q[1]));
    const x1 = Math.max(...cells.map((q) => q[0])), y1 = Math.max(...cells.map((q) => q[1]));
    const cell = Math.min(48, w / (x1 - x0), h / (y1 - y0));
    const ox = x + (w - (x1 - x0) * cell) / 2 - x0 * cell, oy = y + (h - (y1 - y0) * cell) / 2 - y0 * cell;
    for (const p of [...board.bags, ...board.items]) c.add(drawItem(this, p.defId, p.rot, cell).setPosition(ox + p.x * cell, oy + p.y * cell));
    return c;
  }

  /** Skill popup during the fight; pauses until closed. */
  /** Show one ability's range (or none). Only one is shown at a time. */
  private selectRange(sel: { side: Side; slot: number } | undefined) {
    this.rangeSel = sel;
    if (sel) {
      const champ = this.champs[sel.side];
      const name = sel.slot === ATTACK ? 'Basic attack' : sel.slot < 2 ? champ.skills[sel.slot].name : champ.ult.name;
      this.infoBtn.setY(this.tiles[sel.side].y + 30).setVisible(sel.slot !== ATTACK);
      this.rangeLabel.setText(name);
    } else this.infoBtn.setVisible(false);
    this.rangeLabel.setVisible(!!sel);
    if (this.bars.length) this.drawState();
  }

  /** Reach from the edge of the ball (arena units), or null when it reaches anywhere in the arena. */
  private reach(side: Side, slot: number): number | null {
    const champ = this.champs[side];
    const o = champ.auto?.orbit;
    // A tangent rod reaches from the centre to its tips: sqrt(r² + half²), past the body's edge by that minus r.
    if (slot === ATTACK && o?.tangent) return Math.round(Math.hypot(champ.body.radius, o.length) - champ.body.radius);
    if (slot === ATTACK) return o ? o.length : champ.body.attackRange;
    if (slot < 2) {
      const sk = champ.skills[slot];
      if (sk.weaponSwing) {
        const board = side === 0 ? session.battle!.playerBoard : session.battle!.enemyBoard;
        return computeStats(champ.id, this.round, board).swingReach ?? sk.range;
      }
      return sk.range;
    }
    return champ.ult.kind === 'grow' || champ.ult.kind === 'taunt' || champ.ult.kind === 'recall' || champ.ult.kind === 'nova' ? champ.ult.range : null;
  }

  /** Draw the selected ability's range around its champion, following the ball. */
  private drawRange(pos: [number, number][]) {
    const g = this.rangeG;
    g.clear();
    const sel = this.rangeSel;
    g.setVisible(!!sel);
    if (!sel) return;
    const col = SIDE_COLOR[sel.side];
    const reach = this.reach(sel.side, sel.slot);
    const c = this.screen(pos[sel.side]);
    const name = this.rangeLabel.text.split('\n')[0];
    if (reach == null) {
      // Ultimates that fire from anywhere: tint the whole arena.
      g.fillStyle(col, 0.12).fillRect(AX, AY, ARENA.w * AS, ARENA.h * AS);
      g.lineStyle(4, col, 0.8).strokeRect(AX + 2, AY + 2, ARENA.w * AS - 4, ARENA.h * AS - 4);
      this.rangeLabel.setText(`${name}\nreaches the whole arena`).setPosition(AX + (ARENA.w * AS) / 2, AY + 30);
      return;
    }
    const R = (this.rad(sel.side) + reach) * AS;
    g.fillStyle(col, 0.16).fillCircle(c.x, c.y, R);
    g.lineStyle(3, 0xffffff, 0.9).strokeCircle(c.x, c.y, R);
    g.lineStyle(2, col, 1).strokeCircle(c.x, c.y, R + 3);
    // Keep the label inside the arena: above the ring, or below it near the top wall.
    const above = c.y - R - 16 > AY + 14;
    const ly = Phaser.Math.Clamp(above ? c.y - R - 16 : c.y + R + 16, AY + 22, AY + ARENA.h * AS - 22);
    const lx = Phaser.Math.Clamp(c.x, AX + 90, AX + ARENA.w * AS - 90);
    this.rangeLabel.setText(`${name}\nrange ${reach}`).setPosition(lx, ly);
  }

  /** "Details" button beside the selected ability's row: opens the full skill card. */
  private makeInfoButton() {
    const x = tileX(2) + TILE_W + 16 + 50;
    const c = this.add.container(x, 0).setDepth(6).setVisible(false);
    const g = this.add.graphics();
    g.fillStyle(0x2a2440, 1).fillRoundedRect(-50, -30, 100, 60, 12);
    g.lineStyle(2, 0xc8a24a, 1).strokeRoundedRect(-50, -30, 100, 60, 12);
    const zone = this.add.zone(-56, -40, 112, 80).setOrigin(0).setData('keepRange', true).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => {
      const sel = this.rangeSel;
      if (sel && sel.slot !== ATTACK) this.showSkill(sel.side, sel.slot);
    });
    c.add([g, text(this, 0, 0, 'ⓘ Details', 17, '#fde68a', { fontStyle: 'bold' }).setOrigin(0.5), zone]);
    return c;
  }

  private showSkill(side: Side, slot: number) {
    if (this.done) return;
    this.peek?.destroy();
    this.paused = true;
    const battle = session.battle!;
    const st = computeStats(this.champs[side].id, this.round, side === 0 ? battle.playerBoard : battle.enemyBoard);
    this.peek = showSkillInfo(this, this.champs[side], st, slot, {
      color: SIDE_COLOR[side],
      buildLabel: side === 0 ? 'your build' : `${battle.enemyName}'s build`,
      upgrades: (side === 0 ? battle.playerBoard : battle.enemyBoard).upgrades,
      onClose: () => { this.peek = undefined; this.paused = false; },
    });
  }

  /** Per-side totals for the end-of-fight review. */
  private reviewStats() {
    return reviewStats(session.battle!.result, session.battle!.champions);
  }

  private finish() {
    if (this.done) return;
    this.done = true;
    const deathPlayed = this.dying;
    this.tweens.timeScale = 1;
    const cam = this.cameras.main;
    cam.panEffect.reset();
    cam.zoomEffect.reset();
    cam.setZoom(1).centerOn(W / 2, H / 2);
    if (this.peek) { this.peek.destroy(); this.peek = undefined; this.paused = false; }
    const replay = this.replay;
    const run = session.run!;
    const battle = session.battle!;
    this.elapsed = battle.result.duration;
    this.a3?.finish();
    this.drawState();
    const won = battle.result.winner === 0;
    // Doom's fight (game/doomEvent.ts) is outside the run: nothing is recorded, and Hektor unlocks win or lose.
    const doom = replay ? undefined : battle.doom;
    // Duo Gauntlet (Roger, Dec 22): after a split round's first fight, the second champion shops and fights next.
    const duo = !replay && !doom && isDuo(run) ? run : null;
    let duoMore = false;
    if (doom?.boss) markSearraEarned();
    else if (doom) markDoomEarned();
    // A replay is only watched: no gold, trophies, lives, ghost recording, match log or stats.
    else if (!replay) {
      if (duo) duoMore = !recordDuoFight(duo, battle).done;
      else applyResult(run, battle);
      // Season pass: the fight and win missions (looks only, game/seasonPass.ts).
      seasonFought({ runId: run.runId ?? `local-${run.seed}`, championId: run.championId, wins: run.wins, tutorial: run.tutorial, daily: run.daily }, battle.result.winner === 0);
      saveRun(run);
    }
    if (!deathPlayed) {
      music.play(null);
      voice.stop();
      sfx.play('death', won ? 0.8 : 1);
      this.endLines();
    }
    this.time.delayedCall(450, () => {
      music.sting(won ? 'roundWon' : 'roundLost');
      // A replay of the fight just played goes back to its run; any other goes to the menu.
      music.next({ ready: [run && (!replay || replay.runId === run.runId) ? nextFromResult(run) : 'menu'] });
    });

    const shade = this.add.graphics().setDepth(80);
    shade.fillStyle(0x000000, 0.7).fillRect(0, 0, W, H);
    shade.setInteractive(new Phaser.Geom.Rectangle(0, 0, W, H), Phaser.Geom.Rectangle.Contains);
    const box = this.add.container(W / 2, H / 2).setDepth(81);
    const BH = 1200, top = -BH / 2;
    const g = this.add.graphics();
    g.fillStyle(C.panel, 1).fillRoundedRect(-330, top, 660, BH, 24);
    g.lineStyle(4, won ? C.good : C.bad, 1).strokeRoundedRect(-330, top, 660, BH, 24);
    box.add(g);
    box.add(text(this, 0, top + 56, `${replay ? '🔁 ' : ''}${replay && this.names[0] !== 'You' ? `${this.names[0]} ${won ? 'won' : 'lost'}` : won ? 'Victory' : 'Defeat'}`, 52, won ? hex(C.good) : hex(C.bad), { fontStyle: 'bold' }).setOrigin(0.5));
    let y = top + 150;
    if (doom) {
      const her = !!doom.boss;
      box.add(text(this, 0, top + 112, her ? (won ? 'You beat Searra!' : 'Searra wins… this time.') : won ? 'You beat Doom!' : 'Doom wins… this time.', 24, '#e7e2f7').setOrigin(0.5));
      box.add(text(this, 0, y, her ? '🔓 Searra unlocked!' : '🔓 Hektor Van Doom unlocked!', 26, her ? '#fdba74' : '#fca5a5', { fontStyle: 'bold' }).setOrigin(0.5, 0));
      y += 40;
      box.add(text(this, 0, y, `${her ? '🔥 Searra' : '☄️ Doom'} brought ${doom.tier} Epic/Legendary items (your final board had ${bigItemCount(battle.playerBoard)})`, 16, '#a59fc0', { align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5, 0));
      y += 28;
    } else if (replay) {
      box.add(text(this, 0, top + 112, `Replay of round ${this.round}`, 24, '#fde68a').setOrigin(0.5));
      if (replay.outdated) {
        box.add(text(this, 0, y, 'Items changed since this fight, so the replay can differ from the real result.', 16, '#fbbf24', { align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5, 0));
        y += 28;
      }
    } else {
    const lost = battle.boss ? BOSS_LOSS_LIVES : 1;
    const rec = text(this, 0, top + 112, isGauntlet(run)
      ? `${won ? (battle.boss ? '👑 Boss down' : '+1 win') : `-${lost} ${lost === 1 ? 'life' : 'lives'}`}    👑 ${run.bosses ?? 0}/${BOSS_ROUNDS.length}    ❤️ ${run.lives}`
      : `${won ? '+1 trophy' : '-1 life'}    🏆 ${run.wins}/10    ❤️ ${run.lives}`, 24, '#e7e2f7').setOrigin(0.5);
    box.add(rec);
    // Streak after this fight; a loss ends it, so the badge only shows on a win.
    box.add(streakBadge(this, rec.width / 2 + 16, top + 112, winStreak(run), { size: 20 }));
    {
      const g0 = battle.ghost;
      const line = battle.boss
        ? won
          ? run.reward ? `👑 You beat ${battle.enemyName}! Pick your reward in the shop: 1 of 3 Epics or 2 Satchels.` : runWon(run) ? `👑 You beat ${battle.enemyName} and cleared the Gauntlet!` : `👑 You beat ${battle.enemyName}!`
          : `👑 ${battle.enemyName} was too strong: bosses cost ${BOSS_LOSS_LIVES} lives.`
        : g0
        ? `👻 You fought ${battle.enemyName}'s recorded board from round ${run.history[run.history.length - 1].round} (they had 🏆${g0.wins} ❤️${g0.lives})` +
          (g0.dropped.length ? `\nNo longer in the game, left out: ${g0.dropped.join(', ')}` : '')
        : run.tutorial ? '🎓 Practice fight. In real runs you fight other players\' recorded boards.'
        : '🤖 No player board recorded for this round yet, so you fought a bot';
      box.add(text(this, 0, y, line, 16, battle.boss ? '#fde68a' : g0 ? '#c4b5fd' : '#a59fc0', { align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5, 0));
      y += g0?.dropped.length ? 50 : 28;
    }
    if (duoMore && isDuo(run)) {
      box.add(text(this, 0, y, `Fight 1 of 2 done. Next, ${CHAMPIONS[turnChampion(run)]?.name.split(/[ ,]/)[0]} shops and fights. Round income comes after.`, 16, '#fde68a', { align: 'center', wordWrap: { width: 620 } }).setOrigin(0.5, 0));
      y += 28;
    }
    const used = battle.playerBoard.items.filter((i) => isConsumable(i.defId)).map((i) => ITEM_BY_ID[i.defId].name);
    if (used.length && !doom) {
      box.add(text(this, 0, y, `🍽️ Used up: ${used.join(', ')}`, 16, '#fca5a5', { align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5, 0));
      y += 28;
    }
    // Rex: interest paid on debt when the fight started, and the item Demo and Close sold.
    const money = [battle.interest ? `💸 Interest paid: ${battle.interest} gold` : '', battle.sold ? `💲 Sold ${ITEM_BY_ID[battle.sold.item]?.name ?? 'item'} for ${battle.sold.gold} gold` : ''].filter(Boolean);
    if (money.length) {
      box.add(text(this, 0, y, money.join('    '), 16, '#86efac', { align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5, 0));
      y += 28;
    }
    if (battle.merged.length) {
      box.add(text(this, 0, y, `✨ Merged: ${battle.merged.join(', ')}`, 18, '#fde68a', { align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5, 0));
      y += 34;
    }
    }

    // Both bags first (tap one for item details), then the fight review.
    y += 6;
    for (const side of [0, 1] as Side[]) {
      const bx = side === 0 ? -316 : 8, bw = 308, bh = 230;
      const pg = this.add.graphics();
      pg.fillStyle(0x12101b, 1).fillRoundedRect(bx, y, bw, bh, 12);
      pg.lineStyle(2, SIDE_COLOR[side], 1).strokeRoundedRect(bx, y, bw, bh, 12);
      box.add(pg);
      const who = this.names[side];
      box.add(fitText(text(this, bx + 12, y + 8, `🎒 ${who}`, 18, hex(SIDE_COLOR[side]), { fontStyle: 'bold' }), bw - 130));
      box.add(text(this, bx + bw - 12, y + 10, 'tap for details', 13, '#6b6585').setOrigin(1, 0));
      box.add(this.miniBoard(side === 0 ? battle.playerBoard : battle.enemyBoard, bx + 10, y + 38, bw - 20, bh - 48));
      const z = this.add.zone(bx, y, bw, bh).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerup', () => this.showBackpack(side));
      box.add(z);
    }
    y += 230 + 8;

    // Fight review: You vs enemy.
    const st = this.reviewStats();
    const last = battle.result.snapshots[battle.result.snapshots.length - 1];
    const T = battle.result.totals;
    const n = (v: number) => Math.round(v);
    const both = (f: (x: (typeof T)[0]) => number) => [n(f(T[0])), n(f(T[1]))] as const;
    const row = (label: string, f: (x: (typeof T)[0]) => number): [string, number, number] => [label, ...both(f)];
    const anyOf = (f: (x: (typeof T)[0]) => number) => both(f).some((v) => v > 0);
    const dealt = (x: (typeof T)[0]) => x.dealt.auto + x.dealt.skill + (x.dealt.ult ?? 0) + x.dealt.thorns;
    const taken = (x: (typeof T)[0]) => x.taken.enemy + x.taken.fatigue;
    const healed = (x: (typeof T)[0]) => x.healed.regen + x.healed.lifesteal + x.healed.abilities + x.healed.items + x.healed.revive;
    const rows: [string, string | number, string | number][] = [
      ['Fight length', `${battle.result.duration.toFixed(1)}s`, ''],
      ['HP left', `${last.hp[0]} / ${last.maxHp[0]}`, `${last.hp[1]} / ${last.maxHp[1]}`],
      row('Damage dealt', dealt),
      row('  Basic attacks', (x) => x.dealt.auto),
      row('  Skills', (x) => x.dealt.skill),
      ...(anyOf((x) => x.dealt.ult ?? 0) ? [row('  Ultimate', (x) => x.dealt.ult ?? 0)] : []),
      ...(anyOf((x) => x.dealt.thorns) ? [row('  Thorns', (x) => x.dealt.thorns)] : []),
      ['  Physical / magic', `${n(T[0].dealt.physical)} / ${n(T[0].dealt.magic)}`, `${n(T[1].dealt.physical)} / ${n(T[1].dealt.magic)}`],
      ['Biggest hit', st[0].biggest, st[1].biggest],
      row('Damage taken', taken),
      ...(anyOf((x) => x.taken.fatigue) ? [row('  From fatigue', (x) => x.taken.fatigue)] : []),
      row('  Soaked by shields', (x) => x.absorbed),
      row('Stopped by armor / MR', (x) => x.mitigated),
      ...(anyOf((x) => x.invulnerable) ? [row('Stopped by invulnerability', (x) => x.invulnerable)] : []),
      row('Healing', healed),
      row('  Regen', (x) => x.healed.regen),
      row('  Lifesteal', (x) => x.healed.lifesteal),
      ...(anyOf((x) => x.healed.abilities) ? [row('  Abilities', (x) => x.healed.abilities)] : []),
      ...(anyOf((x) => x.healed.items) ? [row('  Potions', (x) => x.healed.items)] : []),
      ...(anyOf((x) => x.healed.revive) ? [row('  Revive', (x) => x.healed.revive)] : []),
      row('Shields gained', (x) => x.shieldGained),
      ['Basic attacks / crits', `${st[0].autos} / ${st[0].crits}`, `${st[1].autos} / ${st[1].crits}`],
      ['Skills cast / stuns', `${st[0].casts} / ${st[0].stuns}`, `${st[1].casts} / ${st[1].stuns}`],
      ['Ultimates fired', ...st.map((x) => (x.ultTimes.length ? `${x.ultTimes.length}× (first ${x.ultTimes[0].toFixed(1)}s)` : '—'))] as [string, string, string],
    ];
    // Lower is better for damage taken.
    const lowerBetter = new Set(['Damage taken', '  From fatigue']);
    const cx = [-300, 130, 250];
    const tg = this.add.graphics();
    box.add(tg);
    y += 14;
    box.add(fitText(text(this, cx[1], y, this.names[0], 20, hex(SIDE_COLOR[0]), { fontStyle: 'bold' }).setOrigin(0.5, 0), 116));
    box.add(fitText(text(this, cx[2], y, this.names[1], 20, hex(SIDE_COLOR[1]), { fontStyle: 'bold' }).setOrigin(0.5, 0), 116));
    y += 30;
    // Rows squeeze a little when the replay buttons and a long table would otherwise overlap.
    const hasReplayRow = !!replay || (!doom && (!!run && !run.tutorial && run.history.length > 0));
    const tableEnd = BH / 2 - 52 - (hasReplayRow ? 86 + 32 : 36) - 40;
    const step = Math.max(22, Math.min(28, Math.floor((tableEnd - y) / rows.length)));
    rows.forEach(([label, a, b], i) => {
      if (i % 2 === 0) tg.fillStyle(0xffffff, 0.04).fillRect(-316, y - 3, 632, step);
      const sub = label.startsWith('  ');
      box.add(text(this, cx[0] + (sub ? 20 : 0), y, label.trim(), sub ? 15 : 17, sub ? '#a59fc0' : '#e7e2f7'));
      const na = typeof a === 'number' ? a : NaN, nb = typeof b === 'number' ? b : NaN;
      const lb = lowerBetter.has(label);
      const better = (v: number, o: number) => (!isNaN(v) && !isNaN(o) && (lb ? v < o : v > o) ? '#86efac' : '#f3efe0');
      box.add(text(this, cx[1], y, String(a), sub ? 15 : 17, better(na, nb), { fontStyle: 'bold' }).setOrigin(0.5, 0));
      box.add(text(this, cx[2], y, String(b), sub ? 15 : 17, better(nb, na), { fontStyle: 'bold' }).setOrigin(0.5, 0));
      y += step;
    });
    box.add(text(this, -316, y + 6, 'Damage is counted after the target\'s armor and MR. "Stopped by armor / MR" is what your own defenses blocked.', 13, '#6b6585', { wordWrap: { width: 632 } }));

    if (doom) {
      box.add(button(this, 0, BH / 2 - 52, 440, 72, 'Back to results', () => {
        session.battle = null;
        this.scene.start('end', { afterDoom: true });
      }, { size: 30, fill: 0x166534 }));
      box.setScale(0.8).setAlpha(0);
      this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
      return;
    }
    const by = BH / 2 - 52;
    // Replays (Roger, Dec 5): a row to watch again, send the fight as a link, or save it on this device,
    // above the button that moves on. The tutorial keeps its single button.
    const fought = run?.history[run.history.length - 1];
    const rp: Replay | undefined = replay ?? (run && !run.tutorial && fought
      ? { setup: battle, round: fought.round, outdated: false, rec: fought, runId: run.runId, exit: { label: '', go: () => {} } }
      : undefined);
    let leave: Replay['exit'];
    if (replay) leave = replay.exit;
    else if (duo && duoMore) {
      // Split round: back to the shop for the second champion's turn.
      leave = { label: `${CHAMPIONS[turnChampion(duo)]?.name.split(/[ ,]/)[0]}'s turn`, go: () => this.scene.start('shop', {}) };
    } else {
      const over = isOver(run);
      leave = {
        label: over ? 'See results' : tutorialOver(run) ? 'Finish tutorial' : 'Next round',
        // Always pass data: Phaser reuses a scene's last start data otherwise (an old run's history).
        go: () => this.scene.start(over ? 'end' : 'shop', over ? { finished: true } : {}),
      };
    }
    if (rp) {
      const again = { ...rp, exit: leave };
      box.add(button(this, rp.shared ? 0 : -215, by - 86, 200, 64, replay ? '↺ Watch again' : '🔁 Replay', () => this.scene.restart({ replay: again }), { size: 24 }));
    }
    // A fight someone sent you: watch again or play, nothing to send or save (Roger, Dec 5).
    if (rp && !rp.shared) {
      const sender = this.names[0] === 'You' ? getPlayerName() : this.names[0];
      const id = replayId(rp.runId, rp.rec);
      const ry = by - 86;
      box.add(button(this, 0, ry, 200, 64, '📤 Send', () => sendReplay(this, rp.rec, rp.runId, sender), { size: 24 }));
      const saveBtn = button(this, 215, ry, 200, 64, isSaved(id) ? '✅ Saved' : '💾 Save', () => {
        if (isSaved(id)) return;
        const ok = saveReplay(rp.rec, rp.runId, this.names[0] === 'You' ? '' : this.names[0]);
        saveBtn.label.setText(ok ? '✅ Saved' : 'No space');
      }, { size: 24 });
      box.add(saveBtn);
    }
    box.add(button(this, 0, by, 440, 72, leave.label, () => {
      session.battle = null;
      leave.go(this);
    }, { size: 30, fill: 0x166534 }));
    box.setScale(0.8).setAlpha(0);
    this.tweens.add({ targets: box, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
  }
}

/** Short label for the opponent's source, shown at the top of the fight. */
function opponentTag(battle: BattleSetup): string {
  if (battle.doom) return '';
  if (session.run?.tutorial) return '🎓 Practice fight';
  if (battle.enemySource === 'boss') return '👑 Gauntlet boss';
  if (battle.enemySource !== 'ghost' || !battle.ghost) return '🤖 Bot opponent';
  return `👻 Player ghost · 🏆${battle.ghost.wins} ❤️${battle.ghost.lives}`;
}
