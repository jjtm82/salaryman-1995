/**
 * Generador pseudoaleatorio determinista (Mulberry32) con semilla numérica.
 */
export function crearRng(semilla) {
  let a = (Number(semilla) >>> 0) || 19950905;
  return function siguiente() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function enteroEnRango(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}
