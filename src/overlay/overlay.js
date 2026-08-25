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
let lastReport = 0;

// El proceso principal necesita saber dónde están las mascotas para decidir
// cuándo el overlay debe capturar el ratón.
function reportRects(time) {
  if (time - lastReport < 50) return;
  lastReport = time;
  window.widgetPet.reportRects(
    pets.map((pet) => ({
      x: pet.engine.x,
      y: pet.engine.y,
      width: pet.engine.size,
      height: pet.engine.size
    }))
  );
}

function loop(time) {
  const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
  lastTime = time;
  for (const pet of pets) {
    if (!config.paused) pet.engine.update(dt);
    pet.render(config.paused ? 0 : dt);
  }
  reportRects(time);
  requestAnimationFrame(loop);
}

function petAt(x, y) {
  // De arriba a abajo: gana la última dibujada.
  for (let i = pets.length - 1; i >= 0; i -= 1) {
    if (pets[i].hitTest(x, y)) return pets[i];
  }
  return null;
}

const DRAG_THRESHOLD = 4; // px: por debajo de esto sigue siendo un clic
let pressed = null;

function trace(...args) {
  if (window.widgetPet.debug) console.log('[overlay]', ...args);
}

function onMouseDown(event) {
  if (event.button !== 0) return;
  const pet = petAt(event.clientX, event.clientY);
  if (!pet) return;
  trace('mousedown en la mascota', event.clientX, event.clientY);
  pressed = {
    pet,
    startX: event.clientX,
    startY: event.clientY,
    offsetX: event.clientX - pet.engine.x,
    offsetY: event.clientY - pet.engine.y,
    dragging: false
  };
}

function releasePress() {
  if (!pressed) return;
  const stale = pressed;
  pressed = null;
  if (stale.dragging) {
    stale.pet.engine.endDrag();
    window.widgetPet.lockCapture(false);
  }
}

function onMouseMove(event) {
  if (!pressed) return;
  if ((event.buttons & 1) === 0) {
    // El mouseup puede perderse si se suelta fuera del overlay: sin esto la
    // mascota se quedaría pegada al cursor para siempre.
    trace('se perdió el botón, se suelta la mascota');
    releasePress();
    return;
  }
  const dx = event.clientX - pressed.startX;
  const dy = event.clientY - pressed.startY;
  trace('mousemove con botón', Math.round(dx), Math.round(dy));
  if (!pressed.dragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
    pressed.dragging = true;
    pressed.pet.engine.beginDrag();
    // Mientras dure el arrastre el overlay retiene el ratón.
    window.widgetPet.lockCapture(true);
  }
  if (pressed.dragging) {
    pressed.pet.engine.dragTo(event.clientX - pressed.offsetX, event.clientY - pressed.offsetY);
  }
}

function onMouseUp(event) {
  trace('mouseup', Boolean(pressed));
  if (!pressed) return;
  const { pet, dragging } = pressed;
  pressed = null;
  if (dragging) {
    pet.engine.endDrag();
    window.widgetPet.lockCapture(false);
    return;
  }
  pet.engine.wave();
  window.widgetPet.activate();
}

function onContextMenu(event) {
  if (!petAt(event.clientX, event.clientY)) return;
  event.preventDefault();
  window.widgetPet.showMenu();
}

function onResize() {
  for (const pet of pets) pet.engine.resize(bounds());
}

async function start() {
  config = await window.widgetPet.getConfig();
  syncPets();
  window.widgetPet.onConfig((next) => {
    config = next;
    syncPets();
  });
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('contextmenu', onContextMenu);
  window.addEventListener('resize', onResize);
  window.addEventListener('blur', releasePress);
  requestAnimationFrame(loop);
}

start();
