#!/usr/bin/env node
/**
 * Downloads every run from the live Supabase ghost pool for analysis. Read-only: it only
 * runs GET requests with the public publishable key (the same access the game has).
 *
 *   node scripts/export-runs.mjs                         -> ./runs-export/
 *   node scripts/export-runs.mjs --out D:/stats --build 2026-12-01.2
 *
 * Needs Node 18+ and nothing else (no npm install), so it also runs as a single copied file.
 * Writes:
 *   ghost_runs.json  every row exactly as stored (flat columns + full `data` with boards/fights)
 *   runs.csv         one row per run (player = P1, P2... per anonymous account)
 *   fights.csv       one row per fight: board items, opponent, result and post-fight stats
 *                    (me_* = this run's champion, opp_* = the opponent; blank before match logs)
 * --build keeps runs from that build on (builds compare as strings).
 * VITE_SUPABASE_URL / VITE_SUPABASE_KEY override the defaults from .github/workflows/deploy.yml.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const URL_ = (process.env.VITE_SUPABASE_URL ?? 'https://vprvhfsccbtbsuyuowda.supabase.co').replace(/\/+$/, '');
const KEY = process.env.VITE_SUPABASE_KEY ?? 'sb_publishable_VK2iPnpY9P5FI7WM7B54RA_2UqWnaDN';
const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
const build = arg('build');
const out = arg('out') ?? 'runs-export';
const PAGE = 200;

const rows = [];
for (let from = 0; ; from += PAGE) {
  const q = `select=*&order=created_at.asc${build ? `&build=gte.${encodeURIComponent(build)}` : ''}`;
  const res = await fetch(`${URL_}/rest/v1/ghost_runs?${q}`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, Range: `${from}-${from + PAGE - 1}` },
  });
  if (!res.ok) throw new Error(`ghost_runs: ${res.status} ${await res.text()}`);
  const page = await res.json();
  rows.push(...page);
  if (page.length < PAGE) break;
}

const STATS = ['hp', 'maxHp', 'dealt', 'taken', 'auto', 'skill', 'ult', 'thorns', 'physical', 'magic', 'biggest',
  'fatigue', 'absorbed', 'mitigated', 'invulnerable', 'regen', 'lifesteal', 'potions', 'revive', 'healed',
  'shieldGained', 'autos', 'crits', 'casts', 'stuns', 'ults', 'firstUlt'];
const cell = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const line = (cells) => cells.map(cell).join(',');

const owners = new Map();
const player = (id) => { if (!owners.has(id)) owners.set(id, `P${owners.size + 1}`); return owners.get(id); };

const runs = [line(['run_id', 'player', 'player_name', 'champion', 'build', 'source', 'created_at', 'updated_at',
  'rounds_played', 'last_round', 'wins', 'lives', 'done', 'won'])];
const fights = [line(['run_id', 'player', 'champion', 'build', 'round', 'at', 'wins_before', 'lives_before', 'won',
  'opp_kind', 'opp_champion', 'opp_wins', 'opp_lives', 'opp_run_id', 'duration', 'bags', 'items',
  ...STATS.map((s) => `me_${s}`), ...STATS.map((s) => `opp_${s}`), 'opp_items'])];

for (const r of rows) {
  const d = r.data ?? {};
  const p = player(r.owner_id);
  runs.push(line([r.run_id, p, d.playerName, r.champion, r.build, r.source, r.created_at, r.updated_at,
    r.rounds_played, r.last_round, r.wins, r.lives, r.done, r.won]));
  const rounds = Object.values(d.rounds ?? {}).sort((a, b) => a.round - b.round);
  for (const rd of rounds) {
    const f = rd.fight ?? {};
    const o = f.opp ?? {};
    const ids = (xs) => (Array.isArray(xs) ? xs.map((x) => x?.defId ?? x).join(';') : '');
    fights.push(line([r.run_id, p, r.champion, r.build, rd.round, rd.at ? new Date(rd.at).toISOString() : '',
      rd.wins, rd.lives, rd.won, o.kind, o.champion, o.wins, o.lives, o.runId, f.duration,
      ids(rd.board?.bags), ids(rd.board?.items),
      ...STATS.map((s) => f.me?.[s]), ...STATS.map((s) => f.them?.[s]), ids(o.items)]));
  }
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'ghost_runs.json'), JSON.stringify(rows));
writeFileSync(join(out, 'runs.csv'), runs.join('\n') + '\n');
writeFileSync(join(out, 'fights.csv'), fights.join('\n') + '\n');
console.log(`${rows.length} runs, ${fights.length - 1} fights, ${owners.size} players -> ${out}/`);
