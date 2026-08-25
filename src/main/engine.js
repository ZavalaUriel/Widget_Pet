'use strict';

// Motor de la mascota: física y máquina de estados. Vive en el proceso principal,
// que es quien mueve la ventana de cada mascota por la pantalla.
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

  beginDrag() {
    this.previousState = this.state === 'drag' ? 'idle' : this.state;
    this.setState('drag', Infinity);
    this.vx = 0;
    this.vy = 0;
  }

  dragTo(x, y) {
    if (this.state !== 'drag') return;
    this.x = x;
    this.y = y;
    this.clampToBounds();
  }

  endDrag() {
    if (this.state !== 'drag') return;
    // Al soltarla cae hasta el suelo y luego retoma su rutina.
    this.vy = 0;
    this.setState('idle', 0.6);
  }

  resize(bounds) {
    this.bounds = bounds;
    this.clampToBounds();
  }

  configure({ size, speed }) {
    if (size) {
      // Mantiene los pies en el suelo al cambiar de tamaño.
      const onGround = this.y >= this.groundY() - 0.5;
      this.size = size;
      if (onGround) this.y = this.groundY();
    }
    if (speed) this.speed = speed;
    this.clampToBounds();
  }

  wave() {
    this.setState('wave', 1.2);
  }

  update(dt) {
    if (this.state === 'drag') return;
    this.stateTime -= dt;
    if (this.stateTime <= 0) this.pickNextState();
    this.applyGravity(dt);
    this.applyWalk(dt);
    this.clampToBounds();
  }

  applyGravity(dt) {
    const ground = this.groundY();
    if (this.y < ground) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
    }
    if (this.y >= ground) {
      this.y = ground;
      this.vy = 0;
    }
  }

  applyWalk(dt) {
    if (this.state !== 'walk') {
      this.vx = 0;
      return;
    }
    this.vx = this.facing * WALK_SPEED * this.speed;
    this.x += this.vx * dt;
  }

  clampToBounds() {
    const maxX = this.bounds.width - this.size;
    if (this.x < 0) {
      this.x = 0;
      this.facing = 1;
    } else if (this.x > maxX) {
      this.x = maxX;
      this.facing = -1;
    }
    this.y = Math.min(Math.max(this.y, 0), this.groundY());
  }
}

module.exports = { PetEngine, GRAVITY, WALK_SPEED };
