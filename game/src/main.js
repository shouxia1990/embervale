// Embervale: a small survival game. Gather by day, build before dark, keep
// the fire lit and the wolves at bay, and live to see day four.
import { createWorld, WORLD_W, WORLD_H } from './world.js';
import { createPlayer, GATHER_RANGE } from './player.js';
import { createWolves } from './wolf.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { RECIPES, canAfford, pay, costText, recipeByKey } from './craft.js';
import { clamp, dist } from './random.js';

const DAY_LENGTH = 120; // seconds per full day
const GOAL_DAYS = 3;

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot') || '';
const SEED = Number(params.get('seed') || '1') || 1;

const canvas = document.getElementById('game');
const input = createInput(canvas);
const renderer = createRenderer(canvas);
const audio = createAudio();

const game = {
  screen: 'title', // title | playing | over
  world: createWorld(SEED),
  player: createPlayer(),
  wolves: createWolves(SEED),
  camera: { x: 0, y: 0 },
  time: 0, // seconds into the current day
  day: 1,
  dayFrac: 0.12,
  darkness: 0,
  timeLabel: 'Morning',
  messages: [],
  floaters: [],
  goals: [
    { id: 'gather', text: 'Gather wood, stone or berries', done: false },
    { id: 'fire', text: 'Build a campfire', done: false },
    { id: 'shelter', text: 'Build a shelter', done: false },
    { id: 'days', text: `Survive ${GOAL_DAYS} days`, done: false },
  ],
  won: false,
  nightSpawned: false,
  wolfHowled: false,
  stats: { crafts: 0, bites: 0 },
};

function say(text, color) {
  game.messages.push({ text, life: 5, color: color || '#fff' });
  if (game.messages.length > 5) game.messages.shift();
}

function floater(x, y, text, color) {
  game.floaters.push({ x, y, text, color: color || '#ffe9a8', life: 1.4 });
}

function goalDone(id) {
  const g = game.goals.find((v) => v.id === id);
  if (g && !g.done) {
    g.done = true;
    say(`Goal done: ${g.text}`, '#8ee6a0');
  }
}

function updateDayNight(dt) {
  game.time += dt;
  if (game.time >= DAY_LENGTH) {
    game.time -= DAY_LENGTH;
    game.day += 1;
    game.world.dawn();
    game.nightSpawned = false;
    game.wolfHowled = false;
    audio.dawn();
    say(`Day ${game.day} dawns. The valley regrows.`, '#ffd23e');
    if (game.day > GOAL_DAYS) {
      game.won = true;
      game.goals.find((g) => g.id === 'days').done = true;
      endGame(true);
      return;
    }
  }
  game.dayFrac = game.time / DAY_LENGTH;
  const f = game.dayFrac;
  game.timeLabel = f < 0.3 ? 'Morning' : f < 0.62 ? 'Midday' : f < 0.72 ? 'Dusk' : 'Night';
  // Darkness ramps through dusk and holds at night.
  if (f < 0.62) game.darkness = 0;
  else if (f < 0.72) game.darkness = ((f - 0.62) / 0.1) * 0.5;
  else game.darkness = 0.52;

  const isNight = f >= 0.72;
  if (isNight && !game.nightSpawned) {
    game.nightSpawned = true;
    const count = Math.min(1 + Math.floor(game.day / 1), 4);
    game.wolves.spawn(count, game.player);
    if (!game.wolfHowled) {
      game.wolfHowled = true;
      audio.wolf();
      say('Night falls. Wolves are out — stay near the fire!', '#ff9d9d');
    }
  }
  if (!isNight && game.wolves.list.length > 0 && f < 0.1) {
    game.wolves.list = [];
  }
}

function tryCraft(recipe) {
  const p = game.player;
  if (recipe.id === 'eat') {
    if (p.eatBerry()) {
      audio.eat();
      floater(p.x, p.y - 24, '+26 hunger', '#ffb347');
      say('You eat a berry. Sweet and a little sour.');
    } else {
      audio.denied();
      say('No berries to eat — gather from a berry bush.');
    }
    return;
  }
  if (!canAfford(p.inv, recipe)) {
    audio.denied();
    say(`Need ${costText(recipe)} for a ${recipe.name}.`);
    return;
  }
  pay(p.inv, recipe);
  game.stats.crafts += 1;
  audio.craft();
  if (recipe.id === 'torch') {
    p.inv.torch += 1;
    floater(p.x, p.y - 24, '+1 Torch', '#ffb347');
    say('You bind a torch. Press F to wave it at wolves.');
    return;
  }
  const s = game.world.addStructure(recipe.id, p.x + p.face * 46, p.y + 30);
  floater(s.x, s.y - 30, recipe.name + ' built!', '#8ee6a0');
  say(`${recipe.name} built. ${recipe.blurb}.`);
  if (recipe.id === 'campfire') goalDone('fire');
  if (recipe.id === 'shelter') goalDone('shelter');
}

function endGame(won) {
  game.won = won;
  game.screen = 'over';
}

function resetGame(seed) {
  game.world = createWorld(seed);
  game.player = createPlayer();
  game.player.day = 1;
  game.wolves = createWolves(seed);
  game.time = 0.12 * DAY_LENGTH;
  game.day = 1;
  game.dayFrac = 0.12;
  game.darkness = 0;
  game.messages = [];
  game.floaters = [];
  game.goals.forEach((g) => (g.done = false));
  game.won = false;
  game.nightSpawned = false;
  game.wolfHowled = false;
  game.stats = { crafts: 0, bites: 0 };
  game.screen = 'playing';
}

// Deterministic setups for screenshots (?shot=...&seed=...).
function applyShot() {
  if (!SHOT) return;
  resetGame(SEED);
  const p = game.player;
  const w = game.world;
  if (SHOT === 'start') {
    game.time = 0.12 * DAY_LENGTH;
    game.screen = 'playing';
    // Stand where the valley reads: a pine and a berry bush in frame.
    const tree = w.nodes.find((n) => n.kind === 'tree' && n.charges > 0);
    const bush = w.nodes.find((n) => n.kind === 'bush' && n.charges > 0);
    if (tree && bush) {
      p.x = (tree.x + bush.x) / 2;
      p.y = (tree.y + bush.y) / 2 + 60;
    }
  } else if (SHOT === 'play') {
    game.time = 0.35 * DAY_LENGTH;
    p.inv.wood = 4;
    p.inv.stone = 2;
    p.inv.berry = 3;
    p.gathered.wood = 4;
    p.gathered.stone = 2;
    p.gathered.berry = 3;
    // Stand by a tree near the valley's middle, so the camera centres the player.
    const trees = w.nodes.filter((n) => n.kind === 'tree' && n.charges > 0);
    trees.sort((a, b) => {
      const da = Math.hypot(a.x - WORLD_W / 2, a.y - WORLD_H / 2);
      const db = Math.hypot(b.x - WORLD_W / 2, b.y - WORLD_H / 2);
      return da - db;
    });
    const tree = trees[0];
    if (tree) {
      p.x = tree.x + 44;
      p.y = tree.y + 10;
      p.gatherNode = tree;
      p.gatherT = 0.6;
    }
    goalDone('gather');
    say('Gathered +2 Wood');
  } else if (SHOT === 'night') {
    game.time = 0.85 * DAY_LENGTH;
    p.inv.wood = 6;
    p.inv.stone = 4;
    p.inv.berry = 5;
    p.inv.torch = 1;
    p.gathered.wood = 9;
    p.gathered.stone = 6;
    p.gathered.berry = 5;
    p.health = 82;
    p.hunger = 64;
    w.addStructure('campfire', p.x + 90, p.y + 40);
    const fire = w.campfires()[0];
    p.x = fire ? fire.x - 70 : p.x;
    p.y = fire ? fire.y + 30 : p.y;
    game.wolves.spawn(2, p);
    game.wolves.list.forEach((wolf, i) => {
      wolf.x = p.x + 190 + i * 70;
      wolf.y = p.y - 60 + i * 90;
      wolf.state = 'chase';
    });
    goalDone('gather');
    goalDone('fire');
    say('Night falls. Wolves are out — stay near the fire!');
  } else if (SHOT === 'build') {
    game.time = 0.2 * DAY_LENGTH;
    game.day = 2;
    p.inv.wood = 8;
    p.inv.stone = 6;
    p.inv.berry = 6;
    p.inv.torch = 1;
    p.gathered.wood = 14;
    p.gathered.stone = 9;
    p.gathered.berry = 8;
    p.health = 96;
    p.hunger = 88;
    w.addStructure('campfire', p.x + 80, p.y + 50);
    w.addStructure('shelter', p.x - 90, p.y - 40);
    goalDone('gather');
    goalDone('fire');
    goalDone('shelter');
    say('Shelter built. Rest here to mend.');
  }
  game.screen = 'playing';
}

function updateCamera() {
  const vw = renderer.w;
  const vh = renderer.h;
  const p = game.player;
  game.camera.x = clamp(p.x - vw / 2, 0, Math.max(0, WORLD_W - vw));
  game.camera.y = clamp(p.y - vh / 2, 0, Math.max(0, WORLD_H - vh));
}

function update(dt) {
  const p = game.player;
  // Title / game over input.
  if (game.screen === 'title') {
    if (input.hit('enter', ' ') || input.click()) {
      audio.unlock();
      resetGame(SEED);
      say('Day 1. Gather wood, stone and berries — build before dark.');
    }
    input.endFrame();
    return;
  }
  if (game.screen === 'over') {
    if (input.hit('r')) resetGame(SEED);
    input.endFrame();
    return;
  }

  // Mouse: convert to world coords, click a nearby node to gather it.
  input.mouse.worldX = input.mouse.x + game.camera.x;
  input.mouse.worldY = input.mouse.y + game.camera.y;

  updateDayNight(dt);
  if (game.screen !== 'playing') {
    input.endFrame();
    return;
  }

  const isNight = game.dayFrac >= 0.72;
  const nearFire = game.world.campfires().some((f) => dist(p.x, p.y, f.x, f.y) < 170);
  const nearShelter = game.world.shelters().some((s) => dist(p.x, p.y, s.x, s.y) < 150);

  p.update(dt, input, game.world, isNight, nearFire, nearShelter);
  p.day = game.day;

  // Gathering: hold E / Space, or click a node in reach.
  const wantGather = input.down('e', ' ');
  if (input.click()) {
    const node = game.world.nearestNode(input.mouse.worldX, input.mouse.worldY, 60);
    if (node && dist(p.x, p.y, node.x, node.y) < GATHER_RANGE + 40) {
      p.gatherNode = node;
      p.gatherT = Math.max(p.gatherT, 0.2);
    }
  }
  if (wantGather || (p.gatherNode && input.mouse.down)) {
    const got = p.gatherTick(dt, game.world);
    if (got) {
      audio.gather();
      floater(p.x, p.y - 26, `+${got.amount} ${got.kind}`, '#ffe9a8');
      say(`Gathered +${got.amount} ${got.name === 'Pine' ? 'wood' : got.name === 'Rock' ? 'stone' : 'berries'}.`);
      goalDone('gather');
    }
  } else if (!input.mouse.down) {
    p.gatherT = 0;
    p.gatherNode = null;
  }

  // Crafting keys.
  for (const recipe of RECIPES) {
    if (input.hit(recipe.key)) tryCraft(recipe);
  }
  // Torch scare.
  if (input.hit('f') && p.hasTorch()) {
    p.torchScareT = 2.5;
    game.wolves.scareAll();
    audio.wolf();
    say('You wave the torch — the wolves back off!');
  } else if (input.hit('f')) {
    say('No torch. Craft one with 2 wood (key 3).');
  }

  // Wolves.
  const torchScare = p.torchScareT > 0;
  game.wolves.update(dt, p, game.world.campfires(), torchScare);
  if (p.hurtFlash > 0.2 && p.hurtFlash < 0.34) {
    // Bite just landed.
    game.stats.bites += 1;
    audio.hurt();
    say('A wolf bites you! Get to the fire!');
  }

  // Messages + floaters age.
  for (const m of game.messages) m.life -= dt;
  game.messages = game.messages.filter((m) => m.life > 0);
  for (const f of game.floaters) f.life -= dt;
  game.floaters = game.floaters.filter((f) => f.life > 0);

  // Death.
  if (p.health <= 0) endGame(false);

  updateCamera();
  input.endFrame();
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  renderer.draw(game, now / 1000);
  requestAnimationFrame(frame);
}

// Boot: a ?shot= URL opens straight into that staged scene; otherwise the
// title screen.
if (SHOT) applyShot();
updateCamera();
requestAnimationFrame(frame);
