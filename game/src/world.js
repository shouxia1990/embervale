// The valley: terrain, resource nodes and the pond. Everything is placed from
// a seed so a screenshot seed rebuilds the same valley every time.
import { makeRng, clamp, dist } from './random.js';

export const WORLD_W = 2200;
export const WORLD_H = 1500;

const RESOURCE_KINDS = {
  tree: { name: 'Pine', yield: 'wood', amount: 2, charges: 3, color: '#2e6b34', radius: 26 },
  rock: { name: 'Rock', yield: 'stone', amount: 2, charges: 3, color: '#8a8f98', radius: 22 },
  bush: { name: 'Berry bush', yield: 'berry', amount: 2, charges: 3, color: '#3f7d3a', radius: 20 },
};

export function createWorld(seed) {
  const rng = makeRng(seed);
  const nodes = [];
  const decorations = [];

  // The pond, off to one side so it never blocks the spawn.
  const pond = { x: 1750, y: 380, rx: 220, ry: 130 };

  const farFromPond = (x, y, pad) =>
    !((x - pond.x) * (x - pond.x)) / ((pond.rx + pad) * (pond.rx + pad)) +
      ((y - pond.y) * (y - pond.y)) / ((pond.ry + pad) * (pond.ry + pad)) <
    1;

  const place = (kind, count, minX, maxX, minY, maxY) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < 400) {
      guard++;
      const x = rng.range(minX, maxX);
      const y = rng.range(minY, maxY);
      if (!farFromPond(x, y, 60)) continue;
      if (dist(x, y, WORLD_W / 2, WORLD_H / 2) < 120) continue; // keep spawn clear
      if (nodes.some((n) => dist(x, y, n.x, n.y) < 110)) continue;
      const def = RESOURCE_KINDS[kind];
      nodes.push({
        id: nodes.length,
        kind,
        x,
        y,
        radius: def.radius,
        charges: def.charges,
        maxCharges: def.charges,
        wobble: rng.range(0, Math.PI * 2),
      });
      placed++;
    }
  };

  place('tree', 16, 80, WORLD_W - 80, 80, WORLD_H - 80);
  place('rock', 11, 80, WORLD_W - 80, 80, WORLD_H - 80);
  place('bush', 12, 80, WORLD_W - 80, 80, WORLD_H - 80);

  for (let i = 0; i < 90; i++) {
    const x = rng.range(40, WORLD_W - 40);
    const y = rng.range(40, WORLD_H - 40);
    if (!farFromPond(x, y, 20)) continue;
    decorations.push({
      x,
      y,
      kind: rng.pick(['grass', 'grass', 'grass', 'flower', 'pebble']),
      s: rng.range(0.6, 1.4),
      a: rng.range(0, Math.PI * 2),
    });
  }

  return {
    seed,
    nodes,
    decorations,
    pond,
    // Structures the player builds: campfires and shelters.
    structures: [],
    day: 1,
    // Regrow depleted nodes at dawn.
    dawn() {
      for (const n of nodes) n.charges = n.maxCharges;
    },
    nearestNode(x, y, maxDist) {
      let best = null;
      let bestD = maxDist;
      for (const n of nodes) {
        if (n.charges <= 0) continue;
        const d = dist(x, y, n.x, n.y);
        if (d < bestD) {
          bestD = d;
          best = n;
        }
      }
      return best;
    },
    gather(node) {
      if (!node || node.charges <= 0) return null;
      node.charges -= 1;
      const def = RESOURCE_KINDS[node.kind];
      return { kind: def.yield, amount: def.amount, name: def.name };
    },
    addStructure(kind, x, y) {
      const s = { kind, x: clamp(x, 60, WORLD_W - 60), y: clamp(y, 60, WORLD_H - 60), born: Date.now() };
      this.structures.push(s);
      return s;
    },
    campfires() {
      return this.structures.filter((s) => s.kind === 'campfire');
    },
    shelters() {
      return this.structures.filter((s) => s.kind === 'shelter');
    },
  };
}

export function resourceDef(kind) {
  return RESOURCE_KINDS[kind];
}
