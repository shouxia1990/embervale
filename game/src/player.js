// The survivor: movement, health, hunger and the inventory.
import { clamp, dist } from './random.js';
import { WORLD_W, WORLD_H } from './world.js';

export const PLAYER_SPEED = 175;
export const GATHER_RANGE = 62;
export const GATHER_TIME = 0.55;

export function createPlayer() {
  return {
    x: WORLD_W / 2,
    y: WORLD_H / 2 + 60,
    vx: 0,
    vy: 0,
    face: 1, // 1 right, -1 left
    moving: false,
    health: 100,
    hunger: 100,
    // Inventory: what the player carries.
    inv: { wood: 0, stone: 0, berry: 0, torch: 0 },
    gathered: { wood: 0, stone: 0, berry: 0 },
    // Gathering progress (0..1) and the node being gathered.
    gatherT: 0,
    gatherNode: null,
    hurtFlash: 0,
    torchScareT: 0, // seconds left of the torch scare effect
    stepT: 0,

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.health = 100;
      this.hunger = 100;
      this.inv = { wood: 0, stone: 0, berry: 0, torch: 0 };
      this.gathered = { wood: 0, stone: 0, berry: 0 };
      this.gatherT = 0;
      this.gatherNode = null;
      this.hurtFlash = 0;
      this.torchScareT = 0;
    },

    update(dt, input, world, isNight, nearFire, nearShelter) {
      // Movement.
      let mx = 0;
      let my = 0;
      if (input.down('a', 'arrowleft')) mx -= 1;
      if (input.down('d', 'arrowright')) mx += 1;
      if (input.down('w', 'arrowup')) my -= 1;
      if (input.down('s', 'arrowdown')) my += 1;
      const len = Math.hypot(mx, my);
      this.moving = len > 0;
      if (len > 0) {
        mx /= len;
        my /= len;
        if (mx !== 0) this.face = mx > 0 ? 1 : -1;
      }
      const speed = PLAYER_SPEED * (this.hunger <= 0 ? 0.8 : 1);
      this.x = clamp(this.x + mx * speed * dt, 24, WORLD_W - 24);
      this.y = clamp(this.y + my * speed * dt, 24, WORLD_H - 24);
      if (this.moving) this.stepT += dt;

      // Hunger drains; faster at night. Starving drains health.
      const drain = (isNight ? 0.62 : 0.42) * dt;
      this.hunger = clamp(this.hunger - drain, 0, 100);
      if (this.hunger <= 0) this.health = clamp(this.health - 2.2 * dt, 0, 100);
      // Warmth heals.
      if (nearFire) this.health = clamp(this.health + 2.0 * dt, 0, 100);
      if (nearShelter) this.health = clamp(this.health + 3.0 * dt, 0, 100);

      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.torchScareT > 0) this.torchScareT -= dt;
      return { x: this.x, y: this.y };
    },

    hurt(amount) {
      this.health = clamp(this.health - amount, 0, 100);
      this.hurtFlash = 0.35;
    },

    eatBerry() {
      if (this.inv.berry <= 0) return false;
      this.inv.berry -= 1;
      this.hunger = clamp(this.hunger + 26, 0, 100);
      this.health = clamp(this.health + 5, 0, 100);
      return true;
    },

    // The closest gatherable node, or null.
    nearestGatherable(world) {
      return world.nearestNode(this.x, this.y, GATHER_RANGE + 26);
    },

    // Advance gathering. Returns the yield when a gather finishes.
    gatherTick(dt, world) {
      const node = this.nearestGatherable(world);
      if (!node) {
        this.gatherT = 0;
        this.gatherNode = null;
        return null;
      }
      if (this.gatherNode !== node) {
        this.gatherNode = node;
        this.gatherT = 0;
      }
      this.gatherT += dt / GATHER_TIME;
      if (this.gatherT >= 1) {
        this.gatherT = 0;
        this.gatherNode = null;
        const got = world.gather(node);
        if (got) {
          this.inv[got.kind] += got.amount;
          this.gathered[got.kind] += got.amount;
          return got;
        }
      }
      return null;
    },

    nearAnything(world, range) {
      for (const s of world.structures) {
        if (dist(this.x, this.y, s.x, s.y) < range) return s;
      }
      return null;
    },

    hasTorch() {
      return this.inv.torch > 0;
    },
  };
}
