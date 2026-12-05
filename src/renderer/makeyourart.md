## Making Your Own Pet (Custom Frames & Sprite Script)

You can replace the cat with any custom pixel-art pet (dog, fox, bunny, etc.) by providing your own sprite sheet and updating src/renderer/sprite-config.js.

1. Prepare your sprite sheet
- Place your sprite sheet PNG at assets/cats/cat.png (or another path referenced in src/renderer/sprite-config.js).
- The default sheet uses a 12×9 grid of 32×32 px frames (384×288 total), with side-view animations facing right (the renderer automatically flips them when moving left).
- You can either:
    - Match the existing grid/JSON (assets/cats/animation_config_12x9_32x32.json), or
    - Define your own frame coordinates or row/col layout directly in src/renderer/sprite-config.js.
2. Configure animations in src/renderer/sprite-config.js

The engine expects these clip keys in SPRITES.clips:

Clip key	Used for
| Clip key | Used for |
| --- | --- |
| idle | Idle blinking / dragged / pet reaction |
| sit | Sitting / resting |
| walk | Wandering around the screen |
| run | Chasing the cursor |
| sleep | Sleeping |
| stretch | Stretching when woken up |
| paw | Playing with paws / begging |
| yarn | Play action (double-click / tray Play) |
| lick | Eating / feed action |
| jump | Optional jump clip |


If you use a simple row-based sprite sheet (without a JSON coordinate map), you can define each clip in src/renderer/sprite-config.js using row, col, frames, fps, and loop:

``` js
const SPRITES = {
  sheets: {
    main: {
      src: '../../assets/cats/my-pet.png',
      frameW: 32,
      frameH: 32,
      sourceFacing: 'right', // 'right' or 'left'
    },
  },
  clips: {
    idle:    { sheet: 'main', row: 0, col: 0, frames: 6, fps: 5,  loop: true },
    sit:     { sheet: 'main', row: 1, col: 0, frames: 4, fps: 4,  loop: true },
    walk:    { sheet: 'main', row: 2, col: 0, frames: 6, fps: 10, loop: true },
    run:     { sheet: 'main', row: 3, col: 0, frames: 5, fps: 12, loop: true },
    sleep:   { sheet: 'main', row: 4, col: 0, frames: 4, fps: 2,  loop: true },
    stretch: { sheet: 'main', row: 5, col: 0, frames: 5, fps: 6,  loop: true },
    paw:     { sheet: 'main', row: 6, col: 0, frames: 6, fps: 6,  loop: true },
    yarn:    { sheet: 'main', row: 6, col: 0, frames: 6, fps: 8,  loop: true },
    lick:    { sheet: 'main', row: 5, col: 0, frames: 5, fps: 6,  loop: true },
  },
};
```

Or, if your sprite sheet has non-uniform frame positions, use a coords array per clip (like makeClip(...) in src/renderer/sprite-config.js) with { x, y, w, h } objects.

3. Adjust display size & behavior timings
- Pet size: Change CAT_SIZE in src/renderer/loop.js (use integer multiples of your frameW, such as 64, 96, or 128, to keep pixel art sharp).
- Cycle timings: Adjust walkInterval, walkDuration, pawPlayDuration, sitBlinkInterval, wakeStretchDuration, and wakeWalkDuration in src/renderer/behavior-controller.js.