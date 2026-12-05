const config = require('../../assets/cats/animation_config_12x9_32x32.json');

const pastel = config.animations.sheet_1_pastel;

function makeClip(frames, fps, loop = true) {
  return {
    sheet: 'main',
    frames: frames.length,
    fps,
    loop,
    coords: frames.map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h })),
  };
}

// Frame metadata for the custom 12x9 32x32 cat sprite sheet (assets/cats/cat.png).
// Side-view frames face RIGHT in the source art; loop.js mirrors them when facing left.
const SPRITES = {
  sheets: {
    main: {
      src: '../../assets/cats/cat.png',
      frameW: config.atlas.frame_width,
      frameH: config.atlas.frame_height,
      sourceFacing: 'right',
    },
  },
  clips: {
    idle:    makeClip(pastel.idle_blinking, 5, true),
    sit:     makeClip(pastel.sitting, 4, true),
    walk:    makeClip(pastel.walking, 10, true),
    run:     makeClip(pastel.running, 12, true),
    sleep:   makeClip(pastel.sleeping, 2, true),
    jump:    makeClip(pastel.jumping, 8, true),
    yarn:    makeClip(pastel.playing_paws, 8, true),
    paw:     makeClip(pastel.playing_paws, 6, true),
    lick:    makeClip(pastel.stretching, 6, true),
    stretch: makeClip(pastel.stretching, 6, true),
  },
};

// AnimationPlayer only needs {frames, fps, loop} per clip:
const CLIPS = Object.fromEntries(
  Object.entries(SPRITES.clips).map(([k, v]) => [k, { frames: v.frames, fps: v.fps, loop: v.loop }])
);

module.exports = { SPRITES, CLIPS };
