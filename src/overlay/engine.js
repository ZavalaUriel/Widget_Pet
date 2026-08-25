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

  setState(state, duration) {
    this.state = state;
    this.stateTime = duration != null ? duration : 1 + Math.random() * 3;
  }
}
