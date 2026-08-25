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

  destroy() {
    this.element.remove();
  }
}
