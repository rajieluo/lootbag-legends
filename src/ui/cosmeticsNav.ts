/**
 * The top of the cosmetics screens (Roger, Dec 21): title, Stardust balance and one row of sections, the same on
 * both. Champion outfits come first and are what the home button opens; frames, trails and floors sit beside them.
 * Outfits are a scene of their own (OutfitsScene), the other three are CosmeticsScene's tabs.
 */
import type Phaser from 'phaser';
import { COSMETIC_TYPES, TYPE_LABEL, cosmeticById, type CosmeticType } from '../data/cosmetics';
import { GEAR_CHAMPIONS } from '../data/gear';
import { isReleased } from '../data/release';
import { loadCosmetics } from '../game/cosmetics';
import { isPlayable } from '../game/devUnlock';
import { needsSignIn } from '../game/serverWallet';
import { wakeRendering } from './frameRate';
import { icon } from './icons';
import { signInPanel } from './spendNote';
import { C, FONT_DISPLAY, INK, W, button, text } from './theme';

export type Section = 'outfit' | CosmeticType;
const SECTIONS: { id: Section; label: string }[] = [{ id: 'outfit', label: 'Outfits' }, ...COSMETIC_TYPES.map((id) => ({ id, label: TYPE_LABEL[id] }))];

/** The section a cosmetic or a piece of gear is found in. */
export const sectionOf = (id: string): Section => cosmeticById(id)?.type ?? 'outfit';

const EDGE = 24, GAP = 10, HEAD_Y = 46, NAV_Y = 84, NAV_H = 54;
/** Where the section row ends. */
export const NAV_BOTTOM = NAV_Y + NAV_H;

const TAB_KEY = 'backpack-battler:cosmetics-tab';
const OUTFIT_KEY = 'backpack-battler:outfit-champion';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* storage blocked */ } };

/** The section CosmeticsScene shows (kept, so a restart of the screen stays on it). */
export const savedTab = (): CosmeticType => COSMETIC_TYPES.find((t) => t === read(TAB_KEY)) ?? COSMETIC_TYPES[0];
export const saveTab = (t: CosmeticType) => write(TAB_KEY, t);
/** The champions OutfitsScene offers: an unreleased one only to a player who has unlocked it. */
export const outfitChampions = () => GEAR_CHAMPIONS.filter((c) => isReleased(c) || isPlayable(c));
/** The champion OutfitsScene shows. */
export const savedOutfitChampion = () => outfitChampions().find((c) => c === read(OUTFIT_KEY)) ?? GEAR_CHAMPIONS[0];
export const saveOutfitChampion = (id: string) => write(OUTFIT_KEY, id);

/** Opens the cosmetics from the home screen: on outfits, for the champion picked there (if it has any). */
export function openCosmetics(scene: Phaser.Scene, champ: string) {
  if (outfitChampions().includes(champ)) saveOutfitChampion(champ);
  scene.scene.start('outfits');
}

export interface CosmeticsTop {
  setBalance(stardust: number): void;
  /** Marks the section that is open, and puts a dot on the others that hold something new. */
  setSection(id: Section): void;
}

/** Draws the header and the section row. `go` is called with a section other than the open one. */
export function cosmeticsTop(scene: Phaser.Scene, go: (id: Section) => void): CosmeticsTop {
  text(scene, EDGE, HEAD_Y, 'COSMETICS', 38, INK.gold, { fontFamily: FONT_DISPLAY, fontStyle: 'bold', letterSpacing: 2 }).setOrigin(0, 0.5);

  const R = W - EDGE;
  const pill = scene.add.graphics();
  const star = icon(scene, 0, HEAD_Y, 'stardust', 26, 0xbfa8ff);
  const bal = text(scene, R - 18, HEAD_Y, '', 24, INK.main, { fontStyle: 'bold' }).setOrigin(1, 0.5);
  let left = R;
  // Signed out (where the game has accounts): a second pill beside the balance opens the account screen.
  let signIn: Phaser.GameObjects.Container | undefined;
  const place = () => signIn?.setX(left - 10);
  void needsSignIn().then((need) => {
    if (!need || !scene.scene.isActive()) return;
    const t = text(scene, -16, HEAD_Y, '🔒 Sign in to buy', 18, '#fde68a', { fontStyle: 'bold' }).setOrigin(1, 0.5);
    const w = t.width + 32;
    const g = scene.add.graphics().fillStyle(C.button, 1).fillRoundedRect(-w, HEAD_Y - 21, w, 42, 21).lineStyle(1.5, 0xfde68a, 0.6).strokeRoundedRect(-w, HEAD_Y - 21, w, 42, 21);
    const zone = scene.add.zone(-w / 2, HEAD_Y, w, 50).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => signInPanel(scene));
    signIn = scene.add.container(0, 0, [g, t, zone]);
    place();
    wakeRendering();
  });

  const w = (W - 2 * EDGE - GAP * (SECTIONS.length - 1)) / SECTIONS.length;
  let row: Phaser.GameObjects.Container | undefined;
  return {
    setBalance(stardust) {
      bal.setText(String(stardust));
      const pw = bal.width + 66;
      left = R - pw;
      pill.clear().fillStyle(C.panel, 1).fillRoundedRect(left, HEAD_Y - 21, pw, 42, 21).lineStyle(1.5, C.accent, 0.6).strokeRoundedRect(left, HEAD_Y - 21, pw, 42, 21);
      star.setX(left + 28);
      place();
    },
    setSection(open) {
      row?.destroy();
      row = scene.add.container(0, 0);
      const fresh = new Set(loadCosmetics().unseen.map(sectionOf));
      SECTIONS.forEach((s, i) => {
        const b = button(scene, EDGE + w / 2 + i * (w + GAP), NAV_Y + NAV_H / 2, w, NAV_H, s.label, () => { if (s.id !== open) go(s.id); }, { display: true, size: 20, primary: s.id === open });
        if (s.id !== open && fresh.has(s.id)) b.add(scene.add.circle(w / 2 - 13, -NAV_H / 2 + 13, 6, C.bad));
        row!.add(b);
      });
    },
  };
}
