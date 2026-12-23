// Dev page: a labelled sheet of gear pieces on their champion, for review before any of it goes in (scripts/gear-sheet.mjs).
//   /dev/gear-sheet.html?champ=tilly&ids=skin_tilly_a,skin_tilly_b&title=Tilly%20recolors
// ids: the pieces, one card each; "none" is the champion as it comes. with: pieces every card also wears.
// Each card shows the Outfits portrait from the front and the back, and the champion from the fight camera's height.
import * as THREE from 'three';
import { Preview } from '../src/arena3d/preview';
import { GEAR, gearById, gearLabel, type GearDef } from '../src/data/gear';

const q = new URLSearchParams(location.search);
const champ = q.get('champ') ?? 'tilly';
const ids = (q.get('ids') ?? GEAR.filter((g) => g.champion === champ).map((g) => g.id).join(',')).split(',').filter(Boolean);
const base = (q.get('with') ?? '').split(',').map(gearById).filter((d): d is GearDef => !!d);
const clock = Number(q.get('t') ?? 0.6);
document.getElementById('title')!.textContent = q.get('title') ?? `${champ} gear`;
document.getElementById('note')!.textContent = q.get('note') ?? 'Drafts for review. Views: front, back, and from the fight camera.';

const SIZE = 720, SHOW = 236, SMALL = 236;
const preview = await Preview.create(SIZE);
const cam = (preview as unknown as { camera: THREE.PerspectiveCamera }).camera;
const cards = document.getElementById('cards')!;
const view = (into: HTMLElement, label: string, size: number) => {
  const fig = document.createElement('figure');
  const c = document.createElement('canvas');
  // twice the size it is shown at, for a sheet taken at a device scale of 2
  c.width = c.height = size * 2;
  c.style.width = c.style.height = `${size}px`;
  c.getContext('2d')!.drawImage(preview.canvas, 0, 0, size * 2, size * 2);
  fig.append(c, label);
  into.append(fig);
};
for (const id of ids) {
  const def = gearById(id);
  if (!def && id !== 'none') { console.error(`no piece ${id}`); continue; }
  const worn = def ? [...base.filter((b) => b.type !== def.type), def] : base;
  await preview.show(champ, worn, true);
  const card = document.createElement('div');
  card.className = 'card';
  const price = def?.price ?? def?.cost;
  card.innerHTML = `<h2></h2><div class="meta"></div><div class="blurb"></div><div class="views"></div>`;
  card.querySelector('h2')!.textContent = def ? def.name : 'As it comes';
  card.querySelector('.meta')!.textContent = def ? `${gearLabel(def)}${def.kit ? ' (costume)' : ''} · ${price ?? '?'} Stardust · ${def.id}${def.fx ? ` · particles: ${def.fx}` : ''}` : champ;
  card.querySelector('.blurb')!.textContent = def?.blurb ?? '';
  const views = card.querySelector<HTMLElement>('.views')!;
  // closer than the Outfits portrait, so details can be judged
  cam.fov = 27;
  cam.updateProjectionMatrix();
  if (q.get('drop')) preview.lower(Number(q.get('drop')));
  preview.render(clock, -0.5);
  view(views, 'front', SHOW);
  preview.render(clock, Math.PI - 0.5 + 0.6);
  view(views, 'back', SHOW);
  cam.fov = 38;
  cam.updateProjectionMatrix();
  preview.lower(0);
  // the fight camera looks down from behind the near side; a fighter is this small on a phone
  cam.position.set(0, 24, 12);
  cam.lookAt(0, 2.5, 0);
  preview.render(clock, -0.5 + 0.9);
  view(views, 'fight camera', SMALL);
  // Searra's skins go on the dragon she turns into as well
  if (champ === 'searra' && (!def || def.type === 'skin')) {
    await preview.show(champ, worn, true, { form: true });
    cam.fov = 40;
    cam.updateProjectionMatrix();
    preview.render(clock, 0.3);
    view(views, 'as the dragon', SHOW);
    preview.render(clock, Math.PI - 0.5 + 0.6);
    view(views, 'dragon, back', SHOW);
    card.style.width = '1220px';
  }
  cards.append(card);
}
(window as unknown as { __done: boolean }).__done = true;
