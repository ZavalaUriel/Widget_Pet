// Panel de ajustes: cada control escribe directamente en la configuración,
// que el proceso principal reenvía al overlay.
let config = null;

const form = document.getElementById('settings');

function row(label, control) {
  const wrapper = document.createElement('div');
  wrapper.className = 'row';
  const text = document.createElement('label');
  text.textContent = label;
  text.htmlFor = control.id;
  wrapper.append(text, control);
  form.appendChild(wrapper);
  return control;
}

async function save(patch) {
  config = await window.widgetPet.setConfig(patch);
}

function patchPets(changes) {
  return { pets: config.pets.map((pet) => ({ ...pet, ...changes })) };
}

function buildCount() {
  const input = document.createElement('input');
  input.id = 'count';
  input.type = 'number';
  input.min = '1';
  input.max = '8';
  input.value = String(config.pets.length);
  input.addEventListener('change', () => {
    const count = Math.min(8, Math.max(1, Number(input.value) || 1));
    input.value = String(count);
    const pets = [];
    for (let i = 0; i < count; i += 1) pets.push({ ...config.pets[i % config.pets.length] });
    save({ pets });
  });
  return row('Número de mascotas', input);
}
