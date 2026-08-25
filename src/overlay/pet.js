// Vista de una mascota: sincroniza el motor con un <img> del overlay.
class PetView {
  constructor(type, options) {
    this.type = PET_TYPES[type] ? type : 'claude';
    this.engine = new PetEngine(options);
    this.frameIndex = 0;
    this.frameTime = 0;
    this.element = document.createElement('img');
    this.element.className = 'pet';
    this.element.draggable = false;
    document.body.appendChild(this.element);
    preloadPet(this.type);
  }

  stateDef() {
    const states = PET_TYPES[this.type].states;
    return states[this.engine.state] || states.idle;
  }

  advanceFrame(dt) {
    const def = this.stateDef();
    this.frameTime += dt;
    const frameDuration = 1 / def.fps;
    while (this.frameTime >= frameDuration) {
      this.frameTime -= frameDuration;
      this.frameIndex = (this.frameIndex + 1) % def.frames.length;
    }
    if (this.frameIndex >= def.frames.length) this.frameIndex = 0;
    return def.frames[this.frameIndex];
  }

  destroy() {
    this.element.remove();
  }
}
