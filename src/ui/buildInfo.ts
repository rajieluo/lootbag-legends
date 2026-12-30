import Phaser from 'phaser';
import { ITEM_BY_ID, RECIPES, priceOf, type ChampionDef } from '../data';
import { RECOMMENDED, REC_STAT } from '../data/recommended';
import { WINNING_BOARDS } from '../data/winningBoards';
import { markBuildTipSeen } from '../game/buildTip';
import { computeStats } from '../sim/combat';
import { sfx } from '../audio/sfx';
import { BoardTips } from './itemTooltip';
import { inlineItems } from './itemView';
import { miniBoard } from './miniBoard';
import { drawShapeFit, showRecipesFor, type TargetHook } from './recipeView';
import { C, H, RARITY_COLOR, W, button, fitText, hex, text } from './theme';

/** One-line summary for a champion card, e.g. "❤️ ⚔️ 🧿 · Spirit Mantle". */
export function buildSummary(champId: string): string {
  const r = RECOMMENDED[champId];
  if (!r) return '';
  return `${r.stats.map((s) => REC_STAT[s.stat].name).join(' · ')} · ${ITEM_BY_ID[r.item]?.name ?? r.item}`;
}

/** Whether `itemId` is the item recommended for this champion. */
export const isRecommendedItem = (champId: string, itemId: string) => RECOMMENDED[champId]?.item === itemId;

const PX = 32, PW = W - 64;

export interface BuildInfoOpts {
  /** In a run's shop: lets the recipe popup set the build target. */
  target?: TargetHook;
  /** Items the player already has, ticked in the recipe popup. */
  owned?: Set<string>;
}

/**
 * Popup with a champion's build guide, in two tabs: real boards players won their run with (Roger, Dec 23: one
 * recommended item isn't enough for new players), and the stats and item to aim for. Tap outside to close.
 */
export function showBuildInfo(scene: Phaser.Scene, champ: ChampionDef, depth = 70, opts: BuildInfoOpts = {}): Phaser.GameObjects.Container | null {
  if (!RECOMMENDED[champ.id]) return null;
  const root = scene.add.container(0, 0).setDepth(depth);
  root.add(scene.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setInteractive().on('pointerup', () => root.destroy()));
  const boards = WINNING_BOARDS[champ.id] ?? [];
  let page: Phaser.GameObjects.Container | null = null;

  const show = (tab: 'boards' | 'basics', index = 0) => {
    page?.destroy();
    const cur = scene.add.container(0, 0);
    page = cur;
    root.add(cur);
    const g = scene.add.graphics();
    // Taps on the panel don't close the popup.
    const guard = scene.add.zone(PX, 0, PW, 10).setOrigin(0).setInteractive();
    const body = scene.add.container(0, 0);
    cur.add([g, guard, body]);

    let y = 24;
    body.add(text(scene, PX + 28, y, '⭐ Build guide', 28, '#f3efe0', { fontStyle: 'bold' }));
    y += 40;
    body.add(text(scene, PX + 28, y, `${champ.name} · ${champ.role}`, 17, hex(C.accent)));
    y += 38;
    if (boards.length) {
      const bw = (PW - 56 - 12) / 2;
      ([['boards', 'Winning boards'], ['basics', 'Stats and item']] as const).forEach(([id, label], i) => {
        const on = id === tab;
        body.add(button(scene, PX + 28 + bw / 2 + i * (bw + 12), y + 24, bw, 48, label, () => { if (!on) show(id); }, { size: 19, primary: on }));
      });
      y += 66;
    }
    const drawBoard = tab === 'boards' ? boardPage(scene, champ, body, y, index, opts, (i) => show('boards', i)) : null;
    y = drawBoard ? drawBoard.bottom : basicsPage(scene, champ, body, y);

    const PH = y + 52;
    const PY = Math.max(24, (H - PH) / 2);
    body.setY(PY);
    guard.setPosition(PX, PY).setSize(PW, PH);
    g.fillStyle(0x1b1828, 1).fillRoundedRect(PX, PY, PW, PH, 18);
    g.lineStyle(3, C.gold, 1).strokeRoundedRect(PX, PY, PW, PH, 18);
    cur.add(text(scene, W / 2, PY + PH - 26, 'Tap outside to close', 15, '#8f88ad').setOrigin(0.5));
    // The tooltips work in screen coordinates, so they go on once the panel's position is known.
    drawBoard?.addTips(new BoardTips(scene, cur, depth), PY);
  };
  show(boards.length ? 'boards' : 'basics');
  return root;
}

/** Label of the results screen's build guide link: winning boards when there are any, otherwise the stats and item page. */
export function buildLinkLabel(champ: ChampionDef): string {
  const name = champ.name.split(' ')[0];
  return WINNING_BOARDS[champ.id]?.length ? `Browse winning ${name} boards ›` : `${name} build guide ›`;
}

/**
 * Quiet link to the build guide on the results of a lost run, centred on (x, y). Roger (Dec 24): have it available,
 * but not so up front that it insults the player, so it is plain muted text and never mentions the loss.
 */
export function buildLink(scene: Phaser.Scene, champ: ChampionDef, x: number, y: number) {
  if (!RECOMMENDED[champ.id]) return;
  const t = text(scene, x, y, buildLinkLabel(champ), 22, '#a59fc0').setOrigin(0.5);
  const zone = scene.add.zone(x, y, t.width + 48, 48).setInteractive({ useHandCursor: true });
  zone.on('pointerover', () => t.setColor('#f3efe0'));
  zone.on('pointerout', () => t.setColor('#a59fc0'));
  zone.on('pointerup', () => { sfx.play('click'); markBuildTipSeen(); showBuildInfo(scene, champ, 60); });
}

/**
 * The first lost run's tip (Roger, Dec 24; game/buildTip.ts): a tutorial-style card over the results that offers the
 * build guide and lights up the quiet link at (x, y), where it stays from now on.
 */
export function showBuildTip(scene: Phaser.Scene, champ: ChampionDef, x: number, y: number) {
  markBuildTipSeen();
  const GLOW = 0xfde68a;
  const root = scene.add.container(0, 0).setDepth(55).setAlpha(0);
  root.add(scene.add.rectangle(0, 0, W, H, 0x000000, 0.7).setOrigin(0).setInteractive());
  const BW = W - 100, BH = 300, bx = 50, by = y - 60 - BH;
  const g = scene.add.graphics();
  g.fillStyle(0x221d36, 1).fillRoundedRect(bx, by, BW, BH, 22);
  g.lineStyle(3, GLOW, 0.9).strokeRoundedRect(bx, by, BW, BH, 22);
  root.add(g);
  const name = champ.name.split(' ')[0];
  root.add(text(scene, bx + 28, by + 24, '🎓 Tip', 18, '#a59fc0', { fontStyle: 'bold' }));
  root.add(text(scene, bx + 28, by + 56, 'Want ideas for your next run?', 30, '#f3efe0', { fontStyle: 'bold' }));
  const line = WINNING_BOARDS[champ.id]?.length
    ? `See backpacks that real players won a run with as ${name}.`
    : `See the stats and item that suit ${name}.`;
  root.add(text(scene, bx + 28, by + 106, `${line} It's also in the shop, under ⭐ Build guide.`, 21, '#c9c2e6', { wordWrap: { width: BW - 56 } }));
  root.add(button(scene, bx + 28 + 100, by + BH - 58, 200, 68, 'Not now', () => root.destroy(), { size: 24 }));
  root.add(button(scene, bx + BW - 28 - 165, by + BH - 58, 330, 68, 'Show me ›', () => { root.destroy(); showBuildInfo(scene, champ, 60); }, { size: 26, fill: 0x166534 }));
  // The link, lit above the shade.
  const label = text(scene, x, y, buildLinkLabel(champ), 22, '#f3efe0').setOrigin(0.5);
  const ring = scene.add.graphics();
  ring.lineStyle(4, GLOW, 1).strokeRoundedRect(x - label.width / 2 - 20, y - 22, label.width + 40, 44, 14);
  root.add([ring, label]);
  scene.tweens.add({ targets: ring, alpha: 0.35, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: root, alpha: 1, duration: 250 });
  root.once('destroy', () => scene.tweens.killTweensOf(ring));
}

/** One winning board: the backpack, the stats it gives, and its big items in the order the player got them. */
function boardPage(
  scene: Phaser.Scene, champ: ChampionDef, body: Phaser.GameObjects.Container, y: number, index: number,
  opts: BuildInfoOpts, go: (index: number) => void,
): { bottom: number; addTips: (tips: BoardTips, top: number) => void } {
  const boards = WINNING_BOARDS[champ.id];
  const { board, round, order } = boards[index];
  const n = boards.length;
  if (n > 1) {
    body.add(button(scene, PX + 28 + 28, y + 26, 56, 52, '‹', () => go((index + n - 1) % n), { size: 30 }));
    body.add(button(scene, PX + PW - 28 - 28, y + 26, 56, 52, '›', () => go((index + 1) % n), { size: 30 }));
  }
  body.add(text(scene, W / 2, y + 14, `Won the run in round ${round}`, 21, '#f3efe0', { fontStyle: 'bold' }).setOrigin(0.5));
  body.add(text(scene, W / 2, y + 40, n > 1 ? `A real player's board · ${index + 1} of ${n}` : "A real player's board", 15, '#a59fc0').setOrigin(0.5));
  y += 66;

  const area = { x: PX + 20, y, w: PW - 40, h: 350 };
  const mb = miniBoard(scene, board, area.x, area.y, area.w, area.h);
  body.add(mb);
  y += area.h + 10;
  body.add(text(scene, W / 2, y, 'Tap an item to see what it does', 15, '#a59fc0').setOrigin(0.5, 0));
  y += 30;

  const st = computeStats(champ.id, round, board);
  const stats = text(scene, W / 2, y,
    `❤️ ${st.maxHp}   ⚔️ ${st.ad} AD   ✨ ${st.ap} AP   ⚡ ${(champ.attackSpeed * (1 + st.as)).toFixed(2)}/s   🛡️ ${st.armor}   🧿 ${st.mr}`
      + (st.haste > 0 ? `   ⏱️ ${st.haste}` : '') + (st.crit > 0 ? `   🎯 ${Math.round(st.crit * 100)}%` : ''), 17, '#f3efe0').setOrigin(0.5, 0);
  body.add(stats.setScale(Math.min(1, (PW - 56) / stats.width)));
  y += 38;

  body.add(text(scene, PX + 28, y, 'Big items, in the order they got them', 17, '#f3efe0', { fontStyle: 'bold' }));
  y += 28;
  body.add(text(scene, PX + 28, y, 'Tap one for its parts.', 15, '#a59fc0'));
  y += 28;
  const GAP = 10, cw = (PW - 56 - GAP) / 2, ch = 56;
  order.forEach((o, i) => {
    const def = ITEM_BY_ID[o.item];
    const x = PX + 28 + (i % 2) * (cw + GAP), cy = y + Math.floor(i / 2) * (ch + 8);
    const cg = scene.add.graphics();
    cg.fillStyle(0x2a2440, 1).fillRoundedRect(x, cy, cw, ch, 10);
    const pic = inlineItems(scene, x + 8, cy + 8, [{ id: def.id }], 18, '#f3efe0', { box: 40 });
    const tx = x + 58;
    const name = fitText(text(scene, tx, cy + 28, def.name, 17, hex(RARITY_COLOR[def.rarity]), { fontStyle: 'bold' }), cw - 58 - 10);
    const z = scene.add.zone(x, cy, cw, ch).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => { sfx.play('click'); showRecipesFor(scene, def.id, opts.owned ?? new Set(), body.parentContainer.parentContainer.depth + 10, opts.target); });
    body.add([cg, pic, text(scene, tx, cy + 8, `Round ${o.round}`, 14, '#fde68a'), name, z]);
  });
  y += Math.ceil(order.length / 2) * (ch + 8) + 4;
  return {
    bottom: y,
    addTips: (tips, top) => tips.addBoard(board, mb.getData('ox'), mb.getData('oy') + top, mb.getData('cell'), { ...area, y: area.y + top }),
  };
}

/** The stats to stack and the one item to aim for. Returns the y below the last line. */
function basicsPage(scene: Phaser.Scene, champ: ChampionDef, body: Phaser.GameObjects.Container, y: number): number {
  const rec = RECOMMENDED[champ.id];
  body.add(text(scene, PX + 28, y, 'Stats to stack, most important first', 17, '#f3efe0', { fontStyle: 'bold' }));
  y += 32;
  rec.stats.forEach((s, i) => {
    const L = REC_STAT[s.stat];
    const why = text(scene, PX + 50, y + 38, s.why, 15, '#e7e2f7', { wordWrap: { width: PW - 92 } });
    const rh = 46 + why.height;
    const cg = scene.add.graphics();
    cg.fillStyle(0x2a2440, 1).fillRoundedRect(PX + 28, y, PW - 56, rh, 10);
    body.add(cg);
    body.add(text(scene, PX + 42, y + 10, `${i + 1}. ${L.icon}  ${L.name}`, 18, L.color, { fontStyle: 'bold' }));
    body.add(why);
    y += rh + 8;
  });

  y += 14;
  const def = ITEM_BY_ID[rec.item];
  body.add(text(scene, PX + 28, y, 'Recommended item', 17, '#f3efe0', { fontStyle: 'bold' }));
  y += 32;
  const box = 112;
  const shape = drawShapeFit(scene, def.id, box, box, 36);
  shape.setPosition(PX + 28 + (box - shape.getData('pw')) / 2, y + (box - shape.getData('ph')) / 2);
  body.add(shape);
  const tx = PX + 28 + box + 18, tw = PX + PW - 28 - tx;
  body.add(text(scene, tx, y, `${def.icon} ${def.name}`, 21, hex(RARITY_COLOR[def.rarity]), { fontStyle: 'bold' }));
  const made = RECIPES.find((r) => r.result === def.id);
  const parts = made ? `${ITEM_BY_ID[made.a].name} + ${ITEM_BY_ID[made.b].name}` : 'shop only';
  const meta = text(scene, tx, y + 30, `${def.rarity} · 🪙 ${priceOf(def.id)} · ${parts}`, 14, '#fde68a', { wordWrap: { width: tw } });
  body.add(meta);
  const desc = text(scene, tx, y + 36 + meta.height, def.desc, 15, '#e7e2f7', { wordWrap: { width: tw } });
  body.add(desc);
  y += Math.max(box, 40 + meta.height + desc.height) + 12;
  const why = text(scene, PX + 28, y, `Why: ${rec.why}`, 16, '#86efac', { wordWrap: { width: PW - 56 } });
  body.add(why);
  y += why.height + 18;
  body.add(text(scene, PX + 28, y, 'A starting point picked from the kit and from simulated fights, not a rule.', 13, '#a59fc0', { wordWrap: { width: PW - 56 } }));
  y += 30;
  return y;
}
