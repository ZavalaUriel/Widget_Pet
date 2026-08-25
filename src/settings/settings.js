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

function buildSize() {
  const select = document.createElement('select');
  select.id = 'size';
  for (const size of [48, 64, 96, 128]) {
    const option = document.createElement('option');
    option.value = String(size);
    option.textContent = `${size} px`;
    select.appendChild(option);
  }
  select.value = String(config.pets[0].size);
  select.addEventListener('change', () => save(patchPets({ size: Number(select.value) })));
  return row('Tamaño', select);
}

function buildSpeed() {
  const input = document.createElement('input');
  input.id = 'speed';
  input.type = 'range';
  input.min = '0.5';
  input.max = '3';
  input.step = '0.1';
  input.value = String(config.pets[0].speed);
  input.addEventListener('input', () => save(patchPets({ speed: Number(input.value) })));
  return row('Velocidad', input);
}

function buildClickAction() {
  const select = document.createElement('select');
  select.id = 'click-mode';
  for (const [value, label] of [['url', 'Abrir una URL'], ['command', 'Ejecutar un comando']]) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }
  select.value = config.clickAction.mode;
  row('Al hacer clic', select);

  const value = document.createElement('input');
  value.id = 'click-value';
  value.type = 'text';
  value.value = config.clickAction.value;
  row('Destino', value);

  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent =
    'Ejemplos: https://claude.ai/new  ·  claude-desktop  ·  xdg-open https://claude.ai';
  form.appendChild(hint);

  const commit = () => save({ clickAction: { mode: select.value, value: value.value.trim() } });
  select.addEventListener('change', commit);
  value.addEventListener('change', commit);
}

function buildToggle(label, key) {
  const input = document.createElement('input');
  input.id = key;
  input.type = 'checkbox';
  input.checked = Boolean(config[key]);
  input.addEventListener('change', () => save({ [key]: input.checked }));
  return row(label, input);
}

function buildActions() {
  const actions = document.createElement('div');
  actions.className = 'actions';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Cerrar';
  close.addEventListener('click', () => window.widgetPet.closeSettings());
  actions.appendChild(close);
  form.appendChild(actions);
}

async function buildDisplay() {
  const displays = await window.widgetPet.listDisplays();
  if (displays.length < 2) return; // con una sola pantalla el control sobra
  const select = document.createElement('select');
  select.id = 'display';
  const auto = document.createElement('option');
  auto.value = '';
  auto.textContent = 'Pantalla principal';
  select.appendChild(auto);
  for (const display of displays) {
    const option = document.createElement('option');
    option.value = String(display.index);
    option.textContent = display.label;
    select.appendChild(option);
  }
  select.value = config.display == null ? '' : String(config.display);
  select.addEventListener('change', () =>
    save({ display: select.value === '' ? null : Number(select.value) })
  );
  row('Pantalla', select);
}

async function start() {
  config = await window.widgetPet.getConfig();
  await buildDisplay();
  buildCount();
  buildSize();
  buildSpeed();
  buildClickAction();
  buildToggle('Pausar animación', 'paused');
  buildToggle('Mantener siempre encima', 'alwaysOnTop');
  buildToggle('Iniciar con el sistema', 'autostart');
  buildActions();
  window.widgetPet.onConfig((next) => {
    config = next;
  });
}

start();
