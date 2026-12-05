const { BehaviorController } = require('../src/renderer/behavior-controller.js');

test('drag input forces DRAGGED and drag-end returns to SIT', () => {
  const b = new BehaviorController();
  const s = b.update('content', { type: 'drag-start' }, 0.1);
  expect(s.name).toBe('DRAGGED');
  expect(s.anim).toBe('idle');
  expect(s.moodState).toBe('active');

  const after = b.update('content', { type: 'drag-end' }, 0.1);
  expect(after.name).toBe('SIT');
});

test('feed input forces EAT and returns to SIT after 4s', () => {
  const b = new BehaviorController();
  const s = b.update('hungry', { type: 'feed' }, 0.1);
  expect(s.name).toBe('EAT');
  const after = b.update('content', null, 4.1);
  expect(after.name).toBe('SIT');
});

test('play input forces PLAY', () => {
  const b = new BehaviorController();
  const s = b.update('content', { type: 'play' }, 0.1);
  expect(s.name).toBe('PLAY');
  expect(s.moodState).toBe('active');
});

test('pet input while awake gives transient PET_REACT and grumpy when tired', () => {
  const b = new BehaviorController();
  const s = b.update('content', { type: 'pet' }, 0.1);
  expect(s.name).toBe('PET_REACT');
  expect(s.sound).toBe('purr');

  const tired = new BehaviorController().update('tired', { type: 'pet' }, 0.1);
  expect(tired.sound).toBe('grumpy');
});

test('sits and blinks, walks after 10 minutes, plays with paws, then sleeps', () => {
  const b = new BehaviorController();
  expect(b.update('content', null, 0.1).name).toBe('SIT');

  // Blinks (IDLE) after sitBlinkInterval (4s)
  expect(b.update('content', null, 4.0).name).toBe('IDLE');
  expect(b.update('content', null, 4.0).name).toBe('SIT');

  // Walks after 10 minutes (600s) total sitting/idling
  const walk = b.update('content', null, 592.0);
  expect(walk.name).toBe('WANDER');
  expect(walk.anim).toBe('walk');

  // Plays with paws after walkDuration (8s)
  const pawPlay = b.update('content', null, 8.0);
  expect(pawPlay.name).toBe('PAW_PLAY');
  expect(pawPlay.anim).toBe('paw');

  // Sleeps after pawPlayDuration (4s)
  const sleep = b.update('content', null, 4.0);
  expect(sleep.name).toBe('SLEEP');
  expect(sleep.anim).toBe('sleep');
  expect(sleep.moodState).toBe('sleeping');

  // Stays asleep until tapped
  expect(b.update('content', null, 100.0).name).toBe('SLEEP');
});

test('tapping a sleeping cat wakes it up to stretch, walk to a new spot, then sit', () => {
  const b = new BehaviorController();
  b.update('content', { type: 'sleep' }, 0.1);
  expect(b.current.name).toBe('SLEEP');

  // Simulate click sequence: drag-start -> drag-end -> pet
  b.update('content', { type: 'drag-start' }, 0.01);
  b.update('content', { type: 'drag-end' }, 0.01);
  const wake = b.update('content', { type: 'pet' }, 0.01);
  expect(wake.name).toBe('WAKE_STRETCH');
  expect(wake.anim).toBe('stretch');

  // After 1.5s stretching -> walks to a different random location
  const wakeWalk = b.update('content', null, 1.6);
  expect(wakeWalk.name).toBe('WAKE_WALK');
  expect(wakeWalk.anim).toBe('walk');

  // After 5.0s walking -> back to sitting
  const sit = b.update('content', null, 5.1);
  expect(sit.name).toBe('SIT');
});

test('cursor chase transitions to CHASE (run) and back to SIT on chase-end', () => {
  const b = new BehaviorController();
  const chase = b.update('content', { type: 'chase-start' }, 0.1);
  expect(chase.name).toBe('CHASE');
  expect(chase.anim).toBe('run');

  const end = b.update('content', { type: 'chase-end' }, 0.1);
  expect(end.name).toBe('SIT');
});
