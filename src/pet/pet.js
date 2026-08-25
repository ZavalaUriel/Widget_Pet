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
