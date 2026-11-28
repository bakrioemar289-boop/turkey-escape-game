// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (look ahead each way the turkey could move, keep clear of knives,
// chase the lowest corn when that is safe), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
// How far ahead, in seconds, the autopilot checks each way it could move: the play
// scene's pilot looks well ahead and keeps all its lives; the end scene's looks
// only a moment ahead, so it is caught.
const PLAY_LOOKAHEAD = 1.1;
const END_LOOKAHEAD = 0.25;

function dangerAt(world, x, seconds) {
  const probe = world.state;
  const playerTop = probe.player.y;
  for (const item of probe.items) {
    if (!item.active || item.kind !== KIND_KNIFE) continue;
    // The knife sweeps down as it falls: it threatens this x if its bottom
    // reaches the turkey's height at any point inside the window. Checking only
    // where the knife will be at the end of the window misses the ones that
    // pass through the turkey's height and the ground before then.
    const reaches = item.y + item.height + item.speed * seconds;
    if (reaches < playerTop) continue;
    if (item.y > FIELD.groundY) continue;
    if (x < item.x + item.width && x + PLAYER.width > item.x) return true;
  }
  if (probe.farmer.active) {
    const dir = probe.player.x > probe.farmer.x ? 1 : -1;
    const futureX = probe.farmer.x + dir * probe.farmer.speed * seconds;
    const lo = Math.min(probe.farmer.x, futureX);
    const hi = Math.max(probe.farmer.x, futureX) + probe.farmer.width;
    if (x < hi && x + PLAYER.width > lo) return true;
  }
  return false;
}

function autopilot(world, lookahead) {
  const player = world.state.player;
  const left = Math.max(0, player.x - PLAYER.speed * lookahead);
  const right = Math.min(FIELD.width - player.width, player.x + PLAYER.speed * lookahead);
  let direction = 0;
  if (dangerAt(world, player.x, lookahead)) {
    if (!dangerAt(world, left, lookahead)) direction = -1;
    else if (!dangerAt(world, right, lookahead)) direction = 1;
  } else {
    let corn = null;
    for (const item of world.state.items) {
      if (item.active && item.kind !== KIND_KNIFE && (!corn || item.y > corn.y)) corn = item;
    }
    if (corn) {
      // Chase the lowest corn only if its spot is safe: running under a falling
      // knife for a cob is how the play scene lost all its lives.
      const cx = corn.x + corn.width / 2 - player.width / 2;
      const target = Math.max(0, Math.min(FIELD.width - player.width, cx));
      if (!dangerAt(world, target, lookahead)) {
        if (cx < player.x - 8) direction = -1;
        else if (cx > player.x + 8) direction = 1;
      }
    }
  }
  const jump = world.state.farmer.active && Math.abs(world.state.farmer.x - player.x) < 150 && player.grounded;
  return { direction, jump };
}

function playFor(world, seconds, lookahead, untilOver, harmless) {
  const steps = Math.ceil(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const pilot = autopilot(world, lookahead);
    const events = world.step(STEP, pilot.direction, pilot.jump, harmless);
    if (untilOver && events & EVENT_OVER) break;
  }
}

// Step harmlessly until the turkey stops blinking after a hit, so the staged
// frame always shows it. Harmless steps move the world but cannot hit, score
// or advance the distance, so the frame stays what the game really looks like.
function settle(world) {
  for (let index = 0; index < 120 && world.state.player.invulnerable > 0; index += 1) {
    world.step(STEP, 0, false, true);
  }
}

export function stageShot(name, world) {
  if (name === 'start') {
    // The title backdrop is harmless, exactly like the real title screen: the
    // turkey can never lose a life before the game starts.
    playFor(world, START_SECONDS, PLAY_LOOKAHEAD, false, true);
    return { screen: SCREEN_TITLE, best: 120 };
  }
  if (name === 'end') {
    playFor(world, END_LIMIT_SECONDS, END_LOOKAHEAD, true, false);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  playFor(world, PLAY_SECONDS, PLAY_LOOKAHEAD, false, false);
  settle(world);
  return { screen: SCREEN_PLAY, best: 120 };
}
