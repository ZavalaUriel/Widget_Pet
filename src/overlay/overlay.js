// Arranque del overlay: crea las mascotas y mueve el bucle de animación.
const pets = [];
let config = null;

function bounds() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function syncPets() {
  const wanted = config.pets;
  while (pets.length > wanted.length) pets.pop().destroy();
  while (pets.length < wanted.length) {
    const spec = wanted[pets.length];
    pets.push(new PetView(spec.type, { size: spec.size, speed: spec.speed, bounds: bounds() }));
  }
  pets.forEach((pet, index) => pet.engine.configure(wanted[index]));
}

let lastTime = 0;

function loop(time) {
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;
  for (const pet of pets) {
    if (!config.paused) pet.engine.update(dt);
    pet.render(config.paused ? 0 : dt);
  }
  requestAnimationFrame(loop);
}

let interactive = false;

function setInteractive(next) {
  if (next === interactive) return;
  interactive = next;
  window.widgetPet.setInteractive(next);
}

function petAt(x, y) {
  // De arriba a abajo: gana la última dibujada.
  for (let i = pets.length - 1; i >= 0; i -= 1) {
    if (pets[i].hitTest(x, y)) return pets[i];
  }
  return null;
}
