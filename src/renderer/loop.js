const { AnimationPlayer } = require('./animation-player.js');
const { MoodModel } = require('./mood-model.js');
const { BehaviorController } = require('./behavior-controller.js');
const { Mover } = require('./mover.js');
const { createInputHandler } = require('./input-handler.js');
const { SPRITES, CLIPS } = require('./sprite-config.js');
const { ipcRenderer } = require('electron');

// Adjust CAT_SIZE (multiples of 32 keep pixel art sharpest: 64, 96, 128, 160)
const CAT_SIZE = 64;
const WALK_SPEED = 70;
const CHASE_SPEED = 200;

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const debug = document.getElementById('debug');
const bounds = { w: window.innerWidth, h: window.innerHeight };

// Scale canvas backing store by devicePixelRatio and disable smoothing so
// pixel-art sprites stay crisp on HiDPI / Windows display-scaled screens.
function resize() {
  const dpr = window.devicePixelRatio || 1;
  bounds.w = window.innerWidth;
  bounds.h = window.innerHeight;
  canvas.width = Math.floor(bounds.w * dpr);
  canvas.height = Math.floor(bounds.h * dpr);
  canvas.style.width = `${bounds.w}px`;
  canvas.style.height = `${bounds.h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
resize(); window.addEventListener('resize', resize);

// Load sprite sheet images
const images = {};
for (const [key, s] of Object.entries(SPRITES.sheets)) {
  const img = new Image(); img.src = s.src; images[key] = img;
}

const footprint = { w: CAT_SIZE, h: CAT_SIZE };
const mood = new MoodModel();
const behavior = new BehaviorController({ rng: Math.random });
const player = new AnimationPlayer(CLIPS);
const mover = new Mover({ x: bounds.w / 2, y: bounds.h - CAT_SIZE - 16, speed: WALK_SPEED, bounds, footprint });

let lastState = behavior.update('content', null, 0);
player.play(lastState.anim);

// Smooth crossfade state between animations
let prevAnim = null;
let prevFrame = 0;
let prevFacing = mover.facing;
let transitionAlpha = 1;
const TRANSITION_DURATION = 0.18;

// Cursor tracking for chase behavior
const cursor = { x: 0, y: 0, prevX: null, prevY: null, activity: 0, idleTime: 0 };

// Input
const inputQueue = [];
const getCatRect = () => ({ x: mover.x, y: mover.y, w: footprint.w, h: footprint.h });
createInputHandler(
  canvas,
  getCatRect,
  (ev) => {
    if (ev.type === 'cursor-move') {
      if (cursor.prevX !== null) {
        const step = Math.hypot(ev.x - cursor.prevX, ev.y - cursor.prevY);
        const cx = mover.x + footprint.w / 2;
        const cy = mover.y + footprint.h / 2;
        if (Math.hypot(ev.x - cx, ev.y - cy) <= 280) {
          cursor.activity = Math.min(800, cursor.activity + step);
          cursor.idleTime = 0;
        }
      }
      cursor.prevX = ev.x;
      cursor.prevY = ev.y;
      cursor.x = ev.x;
      cursor.y = ev.y;
      return;
    }
    inputQueue.push(ev);
  },
  (over) => ipcRenderer.send('cat:hover', over)
);

// Tray actions from the main process
ipcRenderer.on('cat:action', (_e, action) => inputQueue.push({ type: action }));

let prev = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  const clock = new Date();

  cursor.idleTime += dt;
  cursor.activity = Math.max(0, cursor.activity - 120 * dt);

  // Drain one queued input per frame, or synthesize cursor chase transitions
  let input = inputQueue.shift() || null;
  if (input) {
    if (input.type === 'drag-move') { mover.x = input.x - footprint.w / 2; mover.y = input.y - footprint.h / 2; }
    if (input.type === 'pet' && lastState.name === 'ASK') mood.pet(), mood.feed();
    if (input.type === 'feed') mood.feed();
    if (input.type === 'play') mood.play();
    if (input.type === 'sleep') mood.energy = Math.min(mood.energy, 15);
  } else if (lastState.name !== 'SLEEP' && lastState.name !== 'DRAGGED') {
    if (lastState.name !== 'CHASE' && cursor.activity >= 350) {
      input = { type: 'chase-start' };
    } else if (lastState.name === 'CHASE' && cursor.idleTime >= 2.0) {
      input = { type: 'chase-end' };
    }
  }

  const prevStateName = lastState.name;
  const m = mood.dominantMood(clock);
  lastState = behavior.update(m, input, dt);

  if (lastState.anim !== player.name) {
    prevAnim = player.name;
    prevFrame = player.currentFrame();
    prevFacing = mover.facing;
    transitionAlpha = 0;
    player.play(lastState.anim);
  }
  if (transitionAlpha < 1) {
    transitionAlpha = Math.min(1, transitionAlpha + dt / TRANSITION_DURATION);
  }

  const isWalking = lastState.name === 'WANDER' || lastState.name === 'WAKE_WALK';
  const wasWalking = prevStateName === 'WANDER' || prevStateName === 'WAKE_WALK';
  if (isWalking && !wasWalking) {
    const p = mover.randomWanderPoint();
    mover.setTarget(p.x, p.y);
  }

  // Advance mood with the behavior's activity state
  mood.tick(dt, clock, lastState.moodState);

  if (lastState.name === 'CHASE') {
    mover.speed = CHASE_SPEED;
    mover.setTarget(cursor.x - footprint.w / 2, cursor.y - footprint.h / 2);
    mover.update(dt);
  } else if (isWalking) {
    mover.speed = WALK_SPEED;
    mover.update(dt);
    if (lastState.name === 'WANDER' && mover.arrived()) {
      const p = mover.randomWanderPoint();
      mover.setTarget(p.x, p.y);
    }
  }
  player.update(dt);

  render();
  debug.textContent = `${lastState.name} | H${mood.hunger | 0} E${mood.energy | 0} J${mood.happiness | 0}`;
  requestAnimationFrame(frame);
}

function drawClipFrame(animName, frameIdx, facing, drawX, drawY, alpha) {
  const clip = SPRITES.clips[animName] || SPRITES.clips.idle;
  const sheet = SPRITES.sheets[clip.sheet];
  const img = images[clip.sheet];
  if (img && img.complete && img.naturalWidth > 0) {
    const coords = clip.coords
      ? clip.coords[frameIdx % clip.coords.length]
      : { x: ((clip.col || 0) + frameIdx) * sheet.frameW, y: clip.row * sheet.frameH, w: sheet.frameW, h: sheet.frameH };
    const flip = sheet.sourceFacing === 'right' ? facing === -1 : facing === 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (flip) {
      ctx.translate(drawX + footprint.w, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(img, coords.x, coords.y, coords.w, coords.h, 0, 0, footprint.w, footprint.h);
    } else {
      ctx.drawImage(img, coords.x, coords.y, coords.w, coords.h, drawX, drawY, footprint.w, footprint.h);
    }
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(255,170,90,.9)';
    ctx.fillRect(drawX, drawY, footprint.w, footprint.h); // fallback block until art loads
    ctx.restore();
  }
}

function render() {
  ctx.clearRect(0, 0, bounds.w, bounds.h);
  const drawX = Math.round(mover.x);
  const drawY = Math.round(mover.y);

  if (transitionAlpha < 1 && prevAnim) {
    drawClipFrame(prevAnim, prevFrame, prevFacing, drawX, drawY, 1 - transitionAlpha);
  }
  drawClipFrame(lastState.anim, player.currentFrame(), mover.facing, drawX, drawY, transitionAlpha);
}

requestAnimationFrame(frame);
