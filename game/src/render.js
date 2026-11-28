// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Flat shapes (a turkey, the farmer, the oven, carving
// knives, corn cobs), autumn scenery that changes with the stage, canvas text for
// the HUD and the panels. Text that holds a number is rebuilt only when the number
// changes, so a frame allocates nothing.
import { FIELD, FONT, LIVES, PALETTE, STAGES } from './config.js';
import { KIND_CORN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('');
  const stageLabel = cachedLabel('');
  const levelLabel = cachedLabel('Lv ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawKnife(item) {
    const handle = item.height * 0.35;
    context.fillStyle = PALETTE.handle;
    context.fillRect(item.x + item.width * 0.4, item.y, item.width * 0.2, handle);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(item.x, item.y + handle);
    context.lineTo(item.x + item.width, item.y + handle);
    context.lineTo(item.x + item.width / 2, item.y + item.height);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.knifeEdge;
    context.beginPath();
    context.moveTo(item.x + item.width / 2, item.y + handle);
    context.lineTo(item.x + item.width / 2, item.y + item.height);
    context.stroke();
  }

  function drawCorn(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    context.fillStyle = PALETTE.cornLeaf;
    context.beginPath();
    context.moveTo(cx - 12, cy + 8);
    context.lineTo(cx - 20, cy - 14);
    context.lineTo(cx - 6, cy - 6);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.corn;
    context.beginPath();
    context.ellipse(cx, cy, item.width / 3, item.height / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#d9a521';
    context.beginPath();
    context.moveTo(cx - 6, cy - 10);
    context.lineTo(cx - 6, cy + 10);
    context.moveTo(cx + 6, cy - 10);
    context.lineTo(cx + 6, cy + 10);
    context.stroke();
  }

  // The turkey: a flat brown body under a fan of four tail colours, a small head,
  // an orange beak and a red wattle, with running legs.
  function drawTurkey(player, running) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const legSwing = running ? Math.sin(performance.now() / 90) * 5 : 0;
    context.fillStyle = PALETTE.turkeyDark;
    context.fillRect(cx - 14 + legSwing, base - 6, 5, 8);
    context.fillRect(cx + 9 - legSwing, base - 6, 5, 8);
    for (let index = 0; index < 4; index += 1) {
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.arc(cx - 8, base - 12, player.width * (0.66 - index * 0.11), Math.PI * 1.15, Math.PI * 1.85);
      context.fill();
    }
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 14, player.width * 0.34, player.height * 0.42, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(cx + 12, base - 44, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 20, base - 46);
    context.lineTo(cx + 32, base - 42);
    context.lineTo(cx + 20, base - 38);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(cx + 18, base - 36, 6, 10);
    context.fillStyle = '#241812';
    context.beginPath();
    context.arc(cx + 15, base - 48, 2, 0, Math.PI * 2);
    context.fill();
  }

  // The farmer: straw hat, checked shirt, overalls, walking toward the turkey.
  function drawFarmer(farmer) {
    const x = farmer.x;
    const y = farmer.y;
    const step = Math.sin(performance.now() / 140) * 4;
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 12, y + 42, 34, 50);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 8, y + 26, 42, 22);
    context.fillStyle = PALETTE.farmerSkin;
    context.fillRect(x + 16, y + 4, 26, 24);
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(x + 6, y, 46, 8);
    context.fillRect(x + 14, y - 10, 30, 12);
    context.fillStyle = PALETTE.farmerSkin;
    context.fillRect(x + 12 + step, y + 88, 8, 6);
    context.fillRect(x + 38 - step, y + 88, 8, 6);
    // A carving fork in his hand, held high.
    context.strokeStyle = PALETTE.knife;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x + 52, y + 30);
    context.lineTo(x + 58, y - 6);
    context.stroke();
    context.lineWidth = 1;
  }

  // The oven: a hot kitchen oven with a glowing door and a chimney of smoke.
  function drawOven(oven) {
    const x = oven.x;
    const y = oven.y;
    context.fillStyle = PALETTE.ovenBody;
    context.fillRect(x, y, oven.width, oven.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(x + 12, y + 22, oven.width - 24, oven.height - 34);
    const glow = 0.55 + 0.35 * Math.sin(performance.now() / 300);
    context.fillStyle = PALETTE.ovenGlow;
    context.globalAlpha = glow;
    context.fillRect(x + 20, y + 30, oven.width - 40, oven.height - 50);
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.ovenBody;
    context.fillRect(x + 8, y - 8, oven.width - 16, 10);
    context.fillStyle = '#8b93a3';
    context.beginPath();
    context.arc(x + 24, y - 16, 7, 0, Math.PI * 2);
    context.arc(x + 44, y - 28, 9, 0, Math.PI * 2);
    context.arc(x + 66, y - 42, 11, 0, Math.PI * 2);
    context.fill();
  }

  function drawScenery(stage) {
    const s = STAGES[stage];
    context.fillStyle = s.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun and drifting leaves.
    context.fillStyle = '#fff3c9';
    context.beginPath();
    context.arc(1100, 110, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(232, 163, 60, 0.7)';
    for (let i = 0; i < 5; i += 1) {
      const lx = (i * 260 + 90) % FIELD.width;
      const ly = 90 + ((i * 67) % 180);
      context.beginPath();
      context.ellipse(lx, ly, 10, 5, 0.6, 0, Math.PI * 2);
      context.fill();
    }
    // Distant barn or kitchen roofline.
    context.fillStyle = s.far;
    if (stage === 2) {
      context.fillRect(80, 420, 300, 228);
      context.fillRect(900, 440, 300, 208);
      context.fillStyle = '#3a2a22';
      context.fillRect(140, 470, 80, 120);
      context.fillRect(960, 490, 80, 120);
    } else {
      context.beginPath();
      context.moveTo(60, FIELD.groundY);
      context.lineTo(180, 470);
      context.lineTo(300, FIELD.groundY);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(980, FIELD.groundY);
      context.lineTo(1100, 500);
      context.lineTo(1220, FIELD.groundY);
      context.closePath();
      context.fill();
    }
    // Ground with a grass strip, hay bales and pumpkins.
    context.fillStyle = s.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = s.grass;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    context.fillStyle = PALETTE.hay;
    context.beginPath();
    context.arc(150, FIELD.groundY + 30, 26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.pumpkin;
    context.beginPath();
    context.arc(1150, FIELD.groundY + 34, 20, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(1120, FIELD.groundY + 36, 14, 0, Math.PI * 2);
    context.fill();
  }

  function drawField(state) {
    drawScenery(state.stage);
    const items = state.items;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      if (item.kind === KIND_CORN) drawCorn(item);
      else drawKnife(item);
    }
    if (state.oven.active) drawOven(state.oven);
    if (state.farmer.active) drawFarmer(state.farmer);
    const player = state.player;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawTurkey(player, player.grounded);
    }
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    text(distanceLabel(`${Math.floor(state.distance)}m`), 24, 52, 22, PALETTE.accent, 'left');
    text(stageLabel(STAGES[state.stage].name), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    text(levelLabel(state.level), FIELD.width / 2, 52, 20, PALETTE.muted, 'center');
    const firstLife = FIELD.width - 24 - LIVES * 34;
    text('Lives', firstLife - 12, 18, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(253,243,227,0.25)';
      context.beginPath();
      const hx = firstLife + life * 34 + 10;
      const hy = 26;
      context.moveTo(hx, hy + 8);
      context.bezierCurveTo(hx - 12, hy - 6, hx - 6, hy - 16, hx, hy - 6);
      context.bezierCurveTo(hx + 6, hy - 16, hx + 12, hy - 6, hx, hy + 8);
      context.fill();
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20, 12, 8, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.lineWidth = 1;
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.accent, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.accent, 'center');
  }

  const TITLE_LINES = [
    'Thanksgiving is coming — run, turkey, run!',
    'Dodge the carving knives. Catch the corn.',
    'Jump the farmer and the oven with Space or ↑.',
    'Move with ← → or A D.  Pause with P.  Mute with M.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits for you.'];
  const OVER_LINES = ['', ''];
  const ESCAPED_LINES = ['', ''];

  // Paint one frame: the field, then the HUD or a panel for the screen the game is on.
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('Turkey Run', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Caught for dinner!', OVER_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = finalLabel(state.score);
      ESCAPED_LINES[1] = bestLabel(best);
      drawPanel('Escaped!', ESCAPED_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
