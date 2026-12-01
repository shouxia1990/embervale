// Wolves: the night threat. They stalk the player after dark, keep clear of
// campfire light, and flee when the player waves a torch.
import { clamp, dist, makeRng } from './random.js';
import { WORLD_W, WORLD_H } from './world.js';

const WOLF_SPEED = 148;
const CHASE_RANGE = 300;
const BITE_RANGE = 30;
const BITE_DAMAGE = 12;

export function createWolves(seed) {
  const rng = makeRng(seed + 77);
  return {
    list: [],
    spawnTimer: 0,

    reset() {
      this.list = [];
      this.spawnTimer = 6;
    },

    spawn(count, player) {
      for (let i = 0; i < count; i++) {
        // Appear at the edge of the world, away from the player.
        let x = 0;
        let y = 0;
        for (let tries = 0; tries < 20; tries++) {
          const edge = rng.int(0, 3);
          if (edge === 0) { x = rng.range(40, WORLD_W - 40); y = 40; }
          if (edge === 1) { x = rng.range(40, WORLD_W - 40); y = WORLD_H - 40; }
          if (edge === 2) { x = 40; y = rng.range(40, WORLD_H - 40); }
          if (edge === 3) { x = WORLD_W - 40; y = rng.range(40, WORLD_H - 40); }
          if (dist(x, y, player.x, player.y) > 420) break;
        }
        this.list.push({
          x, y, vx: 0, vy: 0, face: 1,
          state: 'stalk', // stalk | chase | flee
          biteCd: 0,
          fleeT: 0,
          wanderA: rng.range(0, Math.PI * 2),
          wanderT: rng.range(1, 3),
          howl: rng.range(0, 4),
        });
      }
    },

    update(dt, player, campfires, torchScare) {
      const want = Math.min(1 + Math.floor((playerDay(player) - 1) / 1), 4);
      void want;
      for (const w of this.list) {
        const d = dist(w.x, w.y, player.x, player.y);
        if (w.biteCd > 0) w.biteCd -= dt;
        if (w.fleeT > 0) w.fleeT -= dt;

        // A scared wolf runs away from the player.
        if (torchScare || w.fleeT > 0) {
          w.state = 'flee';
        } else if (d < CHASE_RANGE) {
          w.state = 'chase';
        } else {
          w.state = 'stalk';
        }

        let mx = 0;
        let my = 0;
        if (w.state === 'flee') {
          mx = w.x - player.x;
          my = w.y - player.y;
        } else if (w.state === 'chase') {
          mx = player.x - w.x;
          my = player.y - w.y;
        } else {
          w.wanderT -= dt;
          if (w.wanderT <= 0) {
            w.wanderT = rng.range(1.5, 3.5);
            w.wanderA = rng.range(0, Math.PI * 2);
          }
          mx = Math.cos(w.wanderA);
          my = Math.sin(w.wanderA);
        }

        // Campfire light holds them off: never step inside a fire's glow.
        const speed = w.state === 'flee' ? WOLF_SPEED * 1.35 : WOLF_SPEED;
        const len = Math.hypot(mx, my) || 1;
        const nx = w.x + (mx / len) * speed * dt;
        const ny = w.y + (my / len) * speed * dt;
        let blocked = false;
        for (const f of campfires) {
          if (dist(nx, ny, f.x, f.y) < 150) { blocked = true; break; }
        }
        if (!blocked || w.state === 'flee') {
          w.x = clamp(nx, 24, WORLD_W - 24);
          w.y = clamp(ny, 24, WORLD_H - 24);
        }
        if (mx !== 0) w.face = mx > 0 ? 1 : -1;
        w.vx = mx / len;
        w.vy = my / len;

        // Bite when close.
        if (d < BITE_RANGE && w.biteCd <= 0 && w.state === 'chase') {
          w.biteCd = 1.1;
          player.hurt(BITE_DAMAGE);
          // Knock the player a little.
          const k = 26;
          player.x = clamp(player.x + ((player.x - w.x) / (d || 1)) * k, 24, WORLD_W - 24);
          player.y = clamp(player.y + ((player.y - w.y) / (d || 1)) * k, 24, WORLD_H - 24);
          w.bite = 0.3;
        }
        if (w.bite) w.bite -= dt;
      }
      // Drop wolves that fled far off.
      this.list = this.list.filter((w) => dist(w.x, w.y, player.x, player.y) < 1400);
    },

    scareAll() {
      for (const w of this.list) w.fleeT = 3;
    },
  };
}

// The day number is carried on the game state, not the player; this helper
// keeps the wolf module from reaching into it.
function playerDay(player) {
  return player.day || 1;
}
