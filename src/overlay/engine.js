// Motor de la mascota: física y máquina de estados, sin tocar el DOM.
const GRAVITY = 1400; // px/s²
const WALK_SPEED = 46; // px/s a velocidad 1

class PetEngine {
  constructor(options = {}) {
    this.size = options.size || 64;
    this.speed = options.speed || 1;
    this.bounds = options.bounds || { width: 800, height: 600 };
    this.x = options.x != null ? options.x : Math.random() * (this.bounds.width - this.size);
    this.y = this.groundY();
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.state = 'idle';
    this.stateTime = 0;
  }

  groundY() {
    return this.bounds.height - this.size;
  }

  // Elige el siguiente comportamiento cuando se agota el temporizador.
  pickNextState() {
    const roll = Math.random();
    if (this.state === 'walk') {
      if (roll < 0.55) {
        this.facing = -this.facing;
        this.setState('walk');
      } else if (roll < 0.9) {
        this.setState('idle');
      } else {
        this.setState('sleep', 6 + Math.random() * 10);
      }
      return;
    }
    if (roll < 0.7) {
      this.facing = Math.random() < 0.5 ? -1 : 1;
      this.setState('walk', 2 + Math.random() * 5);
    } else if (roll < 0.92) {
      this.setState('idle');
    } else {
      this.setState('sleep', 6 + Math.random() * 10);
    }
  }

  setState(state, duration) {
    this.state = state;
    this.stateTime = duration != null ? duration : 1 + Math.random() * 3;
  }
}
