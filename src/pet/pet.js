// Renderer de una mascota: solo dibuja el estado que le manda el proceso
// principal y le reenvía los eventos del ratón.
const sprite = document.getElementById('sprite');

let type = 'claude';
let state = 'idle';
let frameIndex = 0;
let frameTime = 0;
let lastTime = 0;

function stateDef() {
  const states = PET_TYPES[type].states;
  return states[state] || states.idle;
}

function loop(time) {
  const dt = lastTime ? (time - lastTime) / 1000 : 0;
  lastTime = time;
  const def = stateDef();
  frameTime += dt;
  const frameDuration = 1 / def.fps;
  while (frameTime >= frameDuration) {
    frameTime -= frameDuration;
    frameIndex = (frameIndex + 1) % def.frames.length;
  }
  const url = frameUrl(type, def.frames[frameIndex % def.frames.length]);
  if (sprite.getAttribute('src') !== url) sprite.setAttribute('src', url);
  requestAnimationFrame(loop);
}

function applyState(next) {
  if (next.type && next.type !== type) {
    type = PET_TYPES[next.type] ? next.type : 'claude';
    preloadPet(type);
  }
  if (next.state && next.state !== state) {
    state = next.state;
    frameIndex = 0;
    frameTime = 0;
  }
  document.body.classList.toggle('mirrored', next.facing === -1);
}

// El proceso principal decide qué es clic, qué es arrastre y qué es menú: aquí
// solo se reenvían las coordenadas de pantalla, que en X11 sí son fiables.
function forward(type_) {
  return (event) => {
    if (type_ === 'contextmenu') event.preventDefault();
    window.widgetPet.petInput({
      type: type_,
      // Se calculan a partir de la posición de la ventana: event.screenX no
      // llega relleno con eventos sintéticos y aquí siempre hace falta.
      screenX: window.screenX + event.clientX,
      screenY: window.screenY + event.clientY,
      button: event.button,
      buttons: event.buttons
    });
  };
}

// Con eventos de puntero y captura, el arrastre sigue llegando aunque el cursor
// se adelante a la ventana: sin esto la mascota se queda atrás al moverla rápido.
window.addEventListener('pointerdown', (event) => {
  if (event.button === 0) {
    try {
      document.body.setPointerCapture(event.pointerId);
    } catch (err) {
      /* si el navegador no da la captura, seguimos con los eventos normales */
    }
  }
  forward('mousedown')(event);
});
window.addEventListener('pointermove', forward('mousemove'));
window.addEventListener('pointerup', (event) => {
  if (document.body.hasPointerCapture(event.pointerId)) {
    document.body.releasePointerCapture(event.pointerId);
  }
  forward('mouseup')(event);
});
window.addEventListener('contextmenu', forward('contextmenu'));

window.widgetPet.onPetState(applyState);
window.widgetPet.requestPetState();
requestAnimationFrame(loop);
