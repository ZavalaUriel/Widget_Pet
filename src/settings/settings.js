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
