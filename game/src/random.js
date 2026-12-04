// A small seeded random number generator so a seed always replays the same system deterministically on purpose.
export class Rng {
  constructor(seed) {
    this.s = (seed >>> 0) === 0 ? 0x9e3779b9 : (seed >>> 0);
  }

  next() {
    this.s = (this.s + 0x6d2b79f5) | 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  pick(array) {
    if (!array || array.length === 0) return undefined;
    return array[Math.floor(this.next() * array.length)];
  }

  chance(p) {
    return this.next() < p;
  }
}
