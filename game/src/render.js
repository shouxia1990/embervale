// All drawing for Embervale: the valley, its creatures, the day-night light
// and the HUD. Nothing here changes game state.
import { clamp, lerp } from './random.js';
import { WORLD_W, WORLD_H, resourceDef } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#20242a';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(4, w * clamp(frac, 0, 1)), h, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawTree(x, y, s, wobble, t) {
    const sway = Math.sin(t * 0.9 + wobble) * 2;
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(x - 4, y - 6, 8, 16);
    ctx.fillStyle = '#2e6b34';
    ctx.beginPath();
    ctx.arc(x + sway, y - 18, 20 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a7d40';
    ctx.beginPath();
    ctx.arc(x - 8 + sway, y - 26, 13 * s, 0, Math.PI * 2);
    ctx.arc(x + 9 + sway, y - 24, 12 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRock(x, y, s) {
    ctx.fillStyle = '#8a8f98';
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y + 8);
    ctx.lineTo(x - 10 * s, y - 10);
    ctx.lineTo(x + 4 * s, y - 14);
    ctx.lineTo(x + 16 * s, y + 2);
    ctx.lineTo(x + 10 * s, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9adb6';
    ctx.beginPath();
    ctx.moveTo(x - 10 * s, y - 10);
    ctx.lineTo(x + 4 * s, y - 14);
    ctx.lineTo(x + 8 * s, y - 4);
    ctx.lineTo(x - 4 * s, y - 2);
    ctx.closePath();
    ctx.fill();
  }

  function drawBush(x, y, s, charges) {
    ctx.fillStyle = '#3f7d3a';
    ctx.beginPath();
    ctx.arc(x - 8, y, 11 * s, 0, Math.PI * 2);
    ctx.arc(x + 8, y - 2, 11 * s, 0, Math.PI * 2);
    ctx.arc(x, y - 8, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    if (charges > 0) {
      ctx.fillStyle = '#e5484d';
      for (let i = 0; i < charges + 2; i++) {
        const a = (i / (charges + 2)) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 10, y - 4 + Math.sin(a) * 7, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawCampfire(x, y, t) {
    ctx.fillStyle = '#7a7f88';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 15, y + Math.sin(a) * 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 6);
    ctx.lineTo(x + 10, y - 4);
    ctx.moveTo(x + 10, y + 6);
    ctx.lineTo(x - 10, y - 4);
    ctx.stroke();
    const fl = 1 + Math.sin(t * 9 + x) * 0.18;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(x, y - 26 * fl);
    ctx.quadraticCurveTo(x + 11, y - 6, x, y + 2);
    ctx.quadraticCurveTo(x - 11, y - 6, x, y - 26 * fl);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * fl);
    ctx.quadraticCurveTo(x + 6, y - 2, x, y + 2);
    ctx.quadraticCurveTo(x - 6, y - 2, x, y - 16 * fl);
    ctx.fill();
  }

  function drawShelter(x, y) {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(x - 24, y - 8, 48, 22);
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 8);
    ctx.lineTo(x, y - 34);
    ctx.lineTo(x + 30, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(x - 7, y + 2, 14, 12);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(x - 5, y + 4, 10, 8);
  }

  function drawPlayer(p, t) {
    const bob = p.moving ? Math.sin(p.stepT * 10) * 2 : 0;
    const x = p.x;
    const y = p.y + bob * 0.3;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, p.y + 14, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak.
    ctx.fillStyle = p.hurtFlash > 0 ? '#e5484d' : '#4a6fa5';
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 13);
    ctx.quadraticCurveTo(x - 13, y - 8, x, y - 12);
    ctx.quadraticCurveTo(x + 13, y - 8, x + 11, y + 13);
    ctx.closePath();
    ctx.fill();
    // Hood + face.
    ctx.fillStyle = '#3d5a80';
    ctx.beginPath();
    ctx.arc(x, y - 12, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(x + p.face * 3, y - 11, 5, 0, Math.PI * 2);
    ctx.fill();
    // Torch glow in hand.
    if (p.hasTorch()) {
      ctx.strokeStyle = '#6b4a2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + p.face * 10, y + 2);
      ctx.lineTo(x + p.face * 16, y - 10);
      ctx.stroke();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(x + p.face * 16, y - 12, 4 + Math.sin(t * 8) * 1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gather progress ring.
    if (p.gatherNode && p.gatherT > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y - 26, 11, -Math.PI / 2, -Math.PI / 2 + p.gatherT * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawWolf(w, t) {
    const bob = Math.sin(t * 7 + w.x * 0.05) * 1.5;
    const x = w.x;
    const y = w.y + bob;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, w.y + 10, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d6a63';
    // Tail.
    ctx.beginPath();
    ctx.moveTo(x - w.face * 14, y);
    ctx.lineTo(x - w.face * 24, y - 6 - Math.sin(t * 5) * 3);
    ctx.lineTo(x - w.face * 22, y + 2);
    ctx.closePath();
    ctx.fill();
    // Body.
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head + ears.
    ctx.beginPath();
    ctx.arc(x + w.face * 15, y - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w.face * 10, y - 10);
    ctx.lineTo(x + w.face * 12, y - 17);
    ctx.lineTo(x + w.face * 16, y - 10);
    ctx.closePath();
    ctx.fill();
    // Snout + eye.
    ctx.fillStyle = '#4c4a45';
    ctx.beginPath();
    ctx.arc(x + w.face * 21, y - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = w.state === 'chase' ? '#ff4d4d' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(x + w.face * 16, y - 6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    get w() {
      return W;
    },
    get h() {
      return H;
    },

    draw(game, t) {
      const cam = game.camera;
      ctx.clearRect(0, 0, W, H);
      // Sky-tinted ground.
      const dayFrac = game.dayFrac;
      const ground = dayFrac < 0.62 ? '#5d8a4a' : dayFrac < 0.72 ? '#4a6b45' : '#2c3a2e';
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(-cam.x, -cam.y);

      // Ground texture patches.
      for (const d of game.world.decorations) {
        if (d.x < cam.x - 40 || d.x > cam.x + W + 40 || d.y < cam.y - 40 || d.y > cam.y + H + 40) continue;
        if (d.kind === 'grass') {
          ctx.strokeStyle = 'rgba(0,0,0,0.18)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(d.x - 4, d.y);
          ctx.lineTo(d.x - 5, d.y - 7 * d.s);
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x, d.y - 8 * d.s);
          ctx.moveTo(d.x + 4, d.y);
          ctx.lineTo(d.x + 5, d.y - 6 * d.s);
          ctx.stroke();
        } else if (d.kind === 'flower') {
          ctx.fillStyle = '#e8b4d0';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.arc(d.x, d.y, 3 * d.s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pond.
      const pond = game.world.pond;
      ctx.fillStyle = '#3a7ca5';
      ctx.beginPath();
      ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.ellipse(pond.x - 40, pond.y - 30, 70, 22, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2c5f7c';
      ctx.font = 'italic 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Stillwater Pond', pond.x, pond.y + 4);

      // Resource nodes.
      for (const n of game.world.nodes) {
        if (n.x < cam.x - 60 || n.x > cam.x + W + 60 || n.y < cam.y - 60 || n.y > cam.y + H + 60) continue;
        const def = resourceDef(n.kind);
        if (n.charges <= 0) {
          // Depleted stump / rubble.
          ctx.fillStyle = '#5a4632';
          ctx.beginPath();
          ctx.arc(n.x, n.y + 4, 10, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        if (n.kind === 'tree') drawTree(n.x, n.y, 1, n.wobble, t);
        else if (n.kind === 'rock') drawRock(n.x, n.y, 1);
        else drawBush(n.x, n.y, 1, n.charges);
        // Highlight the node the player can gather.
        if (game.player.gatherNode === n) {
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(n.x, n.y - 4, def.radius + 8, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Structures.
      for (const s of game.world.structures) {
        if (s.kind === 'campfire') drawCampfire(s.x, s.y, t);
        else drawShelter(s.x, s.y);
      }

      // Wolves, then the player on top.
      for (const w of game.wolves.list) drawWolf(w, t);
      drawPlayer(game.player, t);

      // Floating pickup texts.
      for (const f of game.floaters) {
        ctx.globalAlpha = clamp(f.life, 0, 1);
        ctx.fillStyle = f.color || '#fff';
        ctx.font = 'bold 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(f.text, f.x, f.y - (1 - f.life) * 26);
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // ---- Night darkness + lights ----
      const dark = game.darkness;
      if (dark > 0.02) {
        ctx.fillStyle = `rgba(4, 8, 26, ${dark})`;
        ctx.fillRect(0, 0, W, H);
        // Warm light pools.
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const lights = [];
        for (const f of game.world.campfires()) lights.push({ x: f.x - cam.x, y: f.y - cam.y, r: 190 });
        if (game.player.hasTorch()) lights.push({ x: game.player.x - cam.x, y: game.player.y - cam.y, r: 130 });
        for (const L of lights) {
          const g = ctx.createRadialGradient(L.x, L.y, 8, L.x, L.y, L.r);
          g.addColorStop(0, 'rgba(255, 176, 66, 0.34)');
          g.addColorStop(0.55, 'rgba(255, 140, 40, 0.14)');
          g.addColorStop(1, 'rgba(255, 140, 40, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // ---- HUD (screen space) ----
      if (game.screen === 'title') return this.drawTitle(game, t);
      if (game.screen === 'over') {
        this.drawHud(game);
        return this.drawGameOver(game, t);
      }
      this.drawHud(game);
    },

    drawHud(game) {
      const p = game.player;
      const pad = 14;
      // Day + clock.
      const isNight = game.dayFrac >= 0.7;
      const icon = isNight ? '☾' : game.dayFrac >= 0.6 ? '◐' : '☀';
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, pad - 4, pad - 4, 210, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${icon}  Day ${game.day}  ·  ${game.timeLabel}`, pad, pad + 11);
      // Day progress.
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      roundRect(ctx, pad, pad + 32, 200, 5, 3);
      ctx.fill();
      ctx.fillStyle = isNight ? '#8fa3d9' : '#ffd23e';
      roundRect(ctx, pad, pad + 32, 200 * clamp(game.dayFrac, 0, 1), 5, 3);
      ctx.fill();

      // Health + hunger.
      bar(ctx, pad, pad + 48, 200, 18, p.health / 100, '#e5484d', '♥ Health', `${Math.ceil(p.health)}`);
      bar(ctx, pad, pad + 72, 200, 18, p.hunger / 100, '#f5a623', '🍖 Hunger', `${Math.ceil(p.hunger)}`);

      // Objectives (top right).
      const goals = game.goals;
      const gw = 250;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, W - gw - pad + 4, pad - 4, gw, 24 + goals.length * 20, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Survive 3 days', W - gw - pad + 14, pad + 10);
      ctx.font = '13px system-ui, sans-serif';
      goals.forEach((g, i) => {
        ctx.fillStyle = g.done ? '#8ee6a0' : 'rgba(255,255,255,0.85)';
        ctx.fillText(`${g.done ? '✓' : '○'}  ${g.text}`, W - gw - pad + 14, pad + 32 + i * 20);
      });

      // Inventory bar (bottom center).
      const items = [
        { key: 'wood', label: '🪵 Wood', n: p.inv.wood },
        { key: 'stone', label: '🪨 Stone', n: p.inv.stone },
        { key: 'berry', label: '🫐 Berry', n: p.inv.berry },
        { key: 'torch', label: '🔥 Torch', n: p.inv.torch },
      ];
      const iw = 92;
      const gap = 8;
      const total = items.length * iw + (items.length - 1) * gap;
      let ix = (W - total) / 2;
      const iy = H - 64;
      items.forEach((it) => {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        roundRect(ctx, ix, iy, iw, 46, 8);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.label, ix + iw / 2, iy + 16);
        ctx.font = 'bold 17px system-ui, sans-serif';
        ctx.fillText(String(it.n), ix + iw / 2, iy + 35);
        ix += iw + gap;
      });

      // Craft hints (bottom, above inventory).
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      const hint = 'E gather  ·  1 Campfire (3🪵+2🪨)  ·  2 Shelter (5🪵+3🪨)  ·  3 Torch (2🪵)  ·  4 Eat berry  ·  F scare wolves';
      ctx.font = '12px system-ui, sans-serif';
      const hw = ctx.measureText(hint).width + 20;
      roundRect(ctx, (W - hw) / 2, H - 96, hw, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(hint, W / 2, H - 84);

      // Message log.
      ctx.textAlign = 'left';
      ctx.font = '13px system-ui, sans-serif';
      game.messages.slice(-3).forEach((m, i) => {
        ctx.globalAlpha = clamp(m.life, 0, 1) * 0.95;
        ctx.fillStyle = '#fff';
        ctx.fillText(m.text, pad, H - 118 - (2 - i) * 20);
      });
      ctx.globalAlpha = 1;

      // Low health vignette.
      if (p.health < 30) {
        const pulse = 0.16 + Math.sin(Date.now() / 300) * 0.06;
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
        g.addColorStop(0, 'rgba(229,72,77,0)');
        g.addColorStop(1, `rgba(229,72,77,${pulse})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    },

    drawTitle(game, t) {
      ctx.fillStyle = 'rgba(2, 6, 18, 0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.fillText('EMBERVALE', W / 2, H * 0.3);
      ctx.fillStyle = '#fff';
      ctx.font = '19px system-ui, sans-serif';
      ctx.fillText('A quiet valley. Three days. One small fire.', W / 2, H * 0.3 + 38);
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      const lines = [
        'Gather wood, stone and berries by day.',
        'Build a campfire and a shelter before dark — wolves hunt at night.',
        'Eat to stay fed. Warmth mends you. Survive 3 days.',
        '',
        'Move WASD / arrows · E gather · 1 campfire · 2 shelter · 3 torch · 4 eat · F scare wolves',
      ];
      lines.forEach((line, i) => ctx.fillText(line, W / 2, H * 0.44 + i * 26));
      const pulse = 0.65 + Math.sin(t * 3) * 0.35;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('Click or press Enter to begin', W / 2, H * 0.72);
      ctx.globalAlpha = 1;
    },

    drawGameOver(game, t) {
      ctx.fillStyle = 'rgba(2, 6, 18, 0.78)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      const won = game.won;
      ctx.fillStyle = won ? '#8ee6a0' : '#e5484d';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillText(won ? 'You survived!' : 'The valley claims you', W / 2, H * 0.34);
      ctx.fillStyle = '#fff';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`Days survived: ${game.day}   ·   Wood ${game.player.gathered.wood}  ·  Stone ${game.player.gathered.stone}  ·  Berries ${game.player.gathered.berry}`, W / 2, H * 0.34 + 40);
      ctx.fillText(`Built: ${game.world.campfires().length} campfire(s), ${game.world.shelters().length} shelter(s)`, W / 2, H * 0.34 + 70);
      const pulse = 0.65 + Math.sin(t * 3) * 0.35;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText('Press R to play again', W / 2, H * 0.62);
      ctx.globalAlpha = 1;
    },
  };
}

export function clamp01(v) {
  return clamp(v, 0, 1);
}

export { lerp };
