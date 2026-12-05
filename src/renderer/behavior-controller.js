const STATES = {
  DRAGGED:      { name: 'DRAGGED',      anim: 'idle',    sound: null,    moodState: 'active' },
  EAT:          { name: 'EAT',          anim: 'lick',    sound: 'chirp', moodState: 'active' },
  ASK:          { name: 'ASK',          anim: 'paw',     sound: 'ask',   moodState: 'resting' },
  SLEEP:        { name: 'SLEEP',        anim: 'sleep',   sound: 'snore', moodState: 'sleeping' },
  REST:         { name: 'REST',         anim: 'sit',     sound: 'purr',  moodState: 'resting' },
  PLAY:         { name: 'PLAY',         anim: 'yarn',    sound: 'chirp', moodState: 'active' },
  WANDER:       { name: 'WANDER',       anim: 'walk',    sound: null,    moodState: 'active' },
  PAW_PLAY:     { name: 'PAW_PLAY',     anim: 'paw',     sound: 'chirp', moodState: 'active' },
  CHASE:        { name: 'CHASE',        anim: 'run',     sound: null,    moodState: 'active' },
  SIT:          { name: 'SIT',          anim: 'sit',     sound: null,    moodState: 'resting' },
  IDLE:         { name: 'IDLE',         anim: 'idle',    sound: null,    moodState: 'resting' },
  WAKE_STRETCH: { name: 'WAKE_STRETCH', anim: 'stretch', sound: 'purr',  moodState: 'active' },
  WAKE_WALK:    { name: 'WAKE_WALK',    anim: 'walk',    sound: null,    moodState: 'active' },
  PET_REACT:    { name: 'PET_REACT',    anim: 'idle',    sound: 'purr',  moodState: 'resting', transient: true },
  PET_GRUMPY:   { name: 'PET_REACT',    anim: 'idle',    sound: 'grumpy',moodState: 'resting', transient: true },
};

class BehaviorController {
  constructor({
    rng = Math.random,
    walkInterval = 600, 
    walkDuration = 8,
    pawPlayDuration = 4,
    sitBlinkInterval = 4,
    wakeStretchDuration = 1.5,
    wakeWalkDuration = 5,
  } = {}) {
    this.rng = rng;
    this.walkInterval = walkInterval;
    this.walkDuration = walkDuration;
    this.pawPlayDuration = pawPlayDuration;
    this.sitBlinkInterval = sitBlinkInterval;
    this.wakeStretchDuration = wakeStretchDuration;
    this.wakeWalkDuration = wakeWalkDuration;

    this.current = STATES.SIT;
    this.preDragState = null;
    this.idleElapsed = 0;
    this.phaseElapsed = 0;
  }

  _resetToSit() {
    this.current = STATES.SIT;
    this.idleElapsed = 0;
    this.phaseElapsed = 0;
  }

  update(mood, input, dt = 0) {
    if (input) {
      switch (input.type) {
        case 'drag-start':
          this.preDragState = this.current;
          return (this.current = STATES.DRAGGED);
        case 'drag-end': {
          const prev = this.preDragState;
          this.preDragState = null;
          if (prev && prev.name === 'SLEEP') {
            return (this.current = STATES.SLEEP);
          }
          this._resetToSit();
          return this.current;
        }
        case 'hungry':
          this.idleElapsed = 0;
          this.phaseElapsed = 0;
          return (this.current = STATES.ASK);
        case 'feed':
          this.idleElapsed = 0;
          this.phaseElapsed = 0;
          return (this.current = STATES.EAT);
        case 'play':
          this.idleElapsed = 0;
          this.phaseElapsed = 0;
          return (this.current = STATES.PLAY);
        case 'sleep':
          this.phaseElapsed = 0;
          return (this.current = STATES.SLEEP);
        case 'chase-start':
          if (this.current.name === 'SLEEP' || this.current.name === 'DRAGGED') {
            return this.current;
          }
          this.idleElapsed = 0;
          this.phaseElapsed = 0;
          return (this.current = STATES.CHASE);
        case 'chase-end':
          if (this.current.name === 'CHASE') {
            this._resetToSit();
          }
          return this.current;
        case 'pet':
          if (this.current.name === 'SLEEP') {
            this.idleElapsed = 0;
            this.phaseElapsed = 0;
            return (this.current = STATES.WAKE_STRETCH);
          }
          if (this.current.name === 'ASK') {
            this.idleElapsed = 0;
            this.phaseElapsed = 0;
            return (this.current = STATES.EAT);
          }
          return (mood === 'sleepy' || mood === 'tired') ? STATES.PET_GRUMPY : STATES.PET_REACT;
      }
    }

    if (this.current.name === 'DRAGGED' || this.current.name === 'CHASE' || this.current.name === 'SLEEP') {
      return this.current;
    }

    this.phaseElapsed += dt;

    // Wake-up sequence: stretch -> walk to random location -> sit/idle/blink
    if (this.current.name === 'WAKE_STRETCH') {
      if (this.phaseElapsed >= this.wakeStretchDuration) {
        this.phaseElapsed = 0;
        return (this.current = STATES.WAKE_WALK);
      }
      return this.current;
    }
    if (this.current.name === 'WAKE_WALK') {
      if (this.phaseElapsed >= this.wakeWalkDuration) {
        this._resetToSit();
      }
      return this.current;
    }

    // Brief eat/play action returns to sit after 4s
    if (this.current.name === 'EAT' || this.current.name === 'PLAY') {
      if (this.phaseElapsed >= 4.0) {
        this._resetToSit();
      }
      return this.current;
    }

    // 10-minute cycle: walk around screen -> play with paws -> sleep
    if (this.current.name === 'WANDER') {
      if (this.phaseElapsed >= this.walkDuration) {
        this.phaseElapsed = 0;
        return (this.current = STATES.PAW_PLAY);
      }
      return this.current;
    }
    if (this.current.name === 'PAW_PLAY') {
      if (this.phaseElapsed >= this.pawPlayDuration) {
        this.phaseElapsed = 0;
        return (this.current = STATES.SLEEP);
      }
      return this.current;
    }

    // Sitting / idle-blinking phase
    this.idleElapsed += dt;
    if (this.idleElapsed >= this.walkInterval) {
      this.idleElapsed = 0;
      this.phaseElapsed = 0;
      return (this.current = STATES.WANDER);
    }

    if (this.phaseElapsed >= this.sitBlinkInterval) {
      this.phaseElapsed = 0;
      this.current = this.current.name === 'SIT' ? STATES.IDLE : STATES.SIT;
    }

    return this.current;
  }
}

module.exports = { BehaviorController, STATES };
