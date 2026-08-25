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
