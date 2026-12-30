/**
 * Portable maths for fights (Roger, Dec 26). Math.sin, cos, atan2, hypot and friends may round differently in each
 * browser, and a fight is so sensitive that one last digit changes who wins: the same fight played on an iPhone and on
 * a PC ended differently about 2 times in 10. These use only + - * / and Math.sqrt, which every browser computes the
 * same, so a fight has one result everywhere and the server can replay it (src/server/engine.ts).
 *
 * Accurate to about the last digit for the sizes fights use (angles up to thousands of turns). Coefficients: fdlibm.
 */
const PIO2_1 = 1.57079632673412561417, PIO2_1T = 6.07710050650619224932e-11;
const PI = Math.PI, PIO2 = PI / 2;

const kSin = (x: number) => {
  const z = x * x;
  return x + x * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4
    + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)))));
};
const kCos = (x: number) => {
  const z = x * x;
  return 1 - (0.5 * z - z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5
    + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11))))));
};
/** Quarter turns taken off `x`, and what is left (within an eighth of a turn). */
const reduce = (x: number): [number, number] => {
  const n = Math.floor(x / PIO2 + 0.5);
  return [((n % 4) + 4) % 4, x - n * PIO2_1 - n * PIO2_1T];
};

function sin(x: number): number {
  const [q, r] = reduce(x);
  return q === 0 ? kSin(r) : q === 1 ? kCos(r) : q === 2 ? -kSin(r) : -kCos(r);
}
function cos(x: number): number {
  const [q, r] = reduce(x);
  return q === 0 ? kCos(r) : q === 1 ? -kSin(r) : q === 2 ? -kCos(r) : kSin(r);
}

const AT = [
  3.33333333333329318027e-1, -1.99999999998764832476e-1, 1.42857142725034663711e-1, -1.11111104054623557880e-1,
  9.09088713343650656196e-2, -7.69187620504482999495e-2, 6.66107313738753120669e-2, -5.83357013379057348645e-2,
  4.97687799461593236017e-2, -3.65315727442169155270e-2, 1.62858201153657823623e-2,
];
/** Arctangent of 0 <= x <= 7/16 or so. */
const kAtan = (x: number) => {
  const z = x * x;
  let s = 0;
  for (let i = AT.length - 1; i >= 0; i--) s = AT[i] + z * s;
  return x - x * z * s;
};
function atanPos(x: number): number {
  if (x < 0.4375) return kAtan(x);
  if (x < 0.6875) return 4.63647609000806093515e-1 + kAtan((2 * x - 1) / (2 + x));
  if (x < 1.1875) return PI / 4 + kAtan((x - 1) / (x + 1));
  if (x < 2.4375) return 9.82793723247329054082e-1 + kAtan((x - 1.5) / (1 + 1.5 * x)) ;
  return PIO2 - kAtan(1 / x);
}
function atan2(y: number, x: number): number {
  if (x === 0 && y === 0) return x > 0 || Object.is(x, 0) ? y : Object.is(y, -0) ? -PI : PI;
  const ay = y < 0 ? -y : y, ax = x < 0 ? -x : x;
  const a = ax === 0 ? PIO2 : atanPos(ay / ax);
  const b = x < 0 ? PI - a : a;
  return y < 0 || Object.is(y, -0) ? -b : b;
}
const asin = (x: number) => atan2(x, Math.sqrt((1 - x) * (1 + x)));
const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y);

/** Natural logarithm of a positive number. */
export function plog(x: number): number {
  let k = 0;
  while (x >= Math.SQRT2) { x /= 2; k++; }
  while (x < Math.SQRT1_2) { x *= 2; k--; }
  const f = x - 1, s = f / (2 + f), z = s * s;
  const r = z * (6.666666666666735130e-1 + z * (3.999999999940941908e-1 + z * (2.857142874366239149e-1 + z * (2.222219843214978396e-1
    + z * (1.818357216161805012e-1 + z * (1.531383769920937332e-1 + z * 1.479819860511658591e-1))))));
  return k * Math.LN2 + (2 * s + s * r);
}

export interface FightMath { sin(x: number): number; cos(x: number): number; atan2(y: number, x: number): number; asin(x: number): number; hypot(x: number, y: number): number }
export const PORTABLE: FightMath = { sin, cos, atan2, asin, hypot };
