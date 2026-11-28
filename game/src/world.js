// The game's rules and state, with no drawing and no browser in it: the player's
// turkey (run, jump, dodge), the pool of falling knives and corn cobs, the farmer
// who walks the ground chasing the turkey, the oven the turkey must jump over,
// spawning, collisions, score, distance, lives and stages. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound. Nothing here allocates after
// createWorld returns.
import {
  CORN,
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  KNIFE,
  LEVEL,
  LIVES,
  OVEN,
  PLAYER,
  POOL_SIZE,
  STAGES,
} from './config.js';

export const KIND_KNIFE = 0;
export const KIND_CORN = 1;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_LEVEL = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

// A slightly forgiving hitbox: the turkey's feathers never cost a life.
function hitbox(box, inset) {
  return { x: box.x + inset, y: box.y + inset, width: box.width - inset * 2, height: box.height - inset * 2 };
}

export function stageForLevel(level) {
  for (let index = 0; index < STAGES.length; index += 1) {
    if (level <= STAGES[index].until) return index;
  }
  return STAGES.length - 1;
}

export function createWorld(random) {
  const player = {
    x: 0,
    y: FIELD.groundY - PLAYER.height,
    width: PLAYER.width,
    height: PLAYER.height,
    vy: 0,
    grounded: true,
    invulnerable: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_KNIFE, x: 0, y: 0, width: 0, height: 0, speed: 0 });
  }
  const farmer = { active: false, x: 0, y: FIELD.groundY - FARMER.height, width: FARMER.width, height: FARMER.height, speed: 0 };
  const oven = { active: false, x: 0, y: FIELD.groundY - OVEN.height, width: OVEN.width, height: OVEN.height, ttl: 0 };
  const state = {
    player,
    items,
    farmer,
    oven,
    score: 0,
    lives: LIVES,
    level: 1,
    stage: 0,
    elapsed: 0,
    distance: 0,
    best: 0,
    knifeTimer: 0,
    cornTimer: 0,
    farmerTimer: 0,
    ovenTimer: 0,
  };

  function reset() {
    player.x = (FIELD.width - player.width) / 2;
    player.y = FIELD.groundY - player.height;
    player.vy = 0;
    player.grounded = true;
    player.invulnerable = 0;
    for (const item of items) item.active = false;
    farmer.active = false;
    oven.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.stage = 0;
    state.elapsed = 0;
    state.distance = 0;
    state.knifeTimer = KNIFE.interval;
    state.cornTimer = CORN.interval;
    state.farmerTimer = FARMER.interval;
    state.ovenTimer = OVEN.interval;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function spawnKnife() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_KNIFE;
    item.width = KNIFE.minWidth + random() * (KNIFE.maxWidth - KNIFE.minWidth);
    item.height = KNIFE.height;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = KNIFE.speed + KNIFE.speedPerLevel * (state.level - 1) + random() * KNIFE.speedJitter;
  }

  function spawnCorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = KIND_CORN;
    item.width = CORN.size;
    item.height = CORN.size;
    item.x = random() * (FIELD.width - item.width);
    item.y = -item.height;
    item.speed = CORN.speed + CORN.speedPerLevel * (state.level - 1);
  }

  function spawnFarmer() {
    farmer.active = true;
    farmer.speed = FARMER.chaseSpeed + FARMER.speedPerLevel * (state.level - 1);
    farmer.x = player.x < FIELD.width / 2 ? FIELD.width - farmer.width - 8 : 8;
    farmer.y = FIELD.groundY - farmer.height;
  }

  function spawnOven() {
    oven.active = true;
    oven.x = 80 + random() * (FIELD.width - 160 - oven.width);
    oven.y = FIELD.groundY - oven.height;
    oven.ttl = 9;
  }

  function knifeInterval() {
    return Math.max(KNIFE.minInterval, KNIFE.interval * KNIFE.intervalScale ** (state.level - 1));
  }

  function takeHit(events) {
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    events |= EVENT_HIT;
    if (state.lives === 0) events |= EVENT_OVER;
    return events;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (left, still, right), `jump` is true
   * while the jump key is held. With `harmless` set (the title screen's backdrop)
   * things fall but nothing touches the player and nothing scores.
   */
  function step(dt, direction, jump, harmless) {
    let events = 0;
    state.elapsed += dt;
    const level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));
    if (level !== state.level) {
      state.level = level;
      state.stage = stageForLevel(level);
      if (!harmless) events |= EVENT_LEVEL;
    }
    if (!harmless) {
      const before = Math.floor(state.distance / 25);
      state.distance += dt * (9 + state.level * 0.6);
      const after = Math.floor(state.distance / 25);
      if (after > before) state.score += (after - before) * 5;
      if (state.distance >= ESCAPE_DISTANCE) {
        events |= EVENT_ESCAPED;
        return events;
      }
    }

    // The turkey: run left and right, jump with gravity, land back on the ground.
    player.x = Math.min(FIELD.width - player.width, Math.max(0, player.x + direction * PLAYER.speed * dt));
    if (jump && player.grounded) {
      player.vy = -PLAYER.jumpSpeed;
      player.grounded = false;
    }
    if (!player.grounded) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0;
        player.grounded = true;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      spawnKnife();
      state.knifeTimer += knifeInterval();
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += CORN.interval + random() * CORN.intervalJitter;
    }
    if (state.stage >= 1) {
      state.farmerTimer -= dt;
      if (state.farmerTimer <= 0 && !farmer.active) {
        spawnFarmer();
        state.farmerTimer += Math.max(FARMER.minInterval, FARMER.interval * FARMER.intervalScale ** (state.level - 1));
      }
    }
    if (state.stage >= 2) {
      state.ovenTimer -= dt;
      if (state.ovenTimer <= 0 && !oven.active) {
        spawnOven();
        state.ovenTimer += Math.max(OVEN.minInterval, OVEN.interval * OVEN.intervalScale ** (state.level - 1));
      }
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.y += item.speed * dt;
      if (item.y > FIELD.groundY) {
        item.active = false;
        if (item.kind === KIND_KNIFE && !harmless) state.score += KNIFE.dodgePoints;
        continue;
      }
      if (harmless || !overlaps(hitbox(item, 2), hitbox(player, 8))) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.score += CORN.points;
        events |= EVENT_CORN;
      } else if (player.invulnerable === 0) {
        item.active = false;
        events = takeHit(events);
        if (events & EVENT_OVER) return events;
      }
    }

    // The farmer walks the ground toward the turkey and corners it: close in, he
    // speeds up, so standing still is never safe. He leaves through the far edge
    // once he passes the turkey. Jumping over him is the escape.
    if (farmer.active) {
      const gap = Math.abs(player.x + player.width / 2 - (farmer.x + farmer.width / 2));
      const closing = gap < 220 ? 1.35 : 1;
      const dir = player.x + player.width / 2 > farmer.x + farmer.width / 2 ? 1 : -1;
      farmer.x += dir * farmer.speed * closing * dt;
      if (farmer.x < -farmer.width - 20 || farmer.x > FIELD.width + 20) {
        farmer.active = false;
      } else if (!harmless && player.invulnerable === 0 && overlaps(hitbox(farmer, 10), hitbox(player, 8))) {
        events = takeHit(events);
        if (events & EVENT_OVER) return events;
      }
    }

    // The oven sits on the ground and must be jumped; it cools off and vanishes.
    if (oven.active) {
      oven.ttl -= dt;
      if (oven.ttl <= 0) oven.active = false;
      else if (!harmless && player.invulnerable === 0 && overlaps(hitbox(oven, 6), hitbox(player, 8))) {
        events = takeHit(events);
        if (events & EVENT_OVER) return events;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
