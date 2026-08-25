// Manifiesto de mascotas: el motor solo conoce nombres de estado, así que añadir
// una mascota nueva es añadir una entrada aquí con sus frames.
const PET_TYPES = {
  claude: {
    label: 'Claude',
    states: {
      idle: { frames: ['idle-1', 'idle-2'], fps: 1.5 },
      walk: { frames: ['walk-1', 'walk-2', 'walk-3', 'walk-4'], fps: 8 },
      sleep: { frames: ['sleep-1', 'sleep-2'], fps: 1 },
      drag: { frames: ['drag'], fps: 1 },
      wave: { frames: ['wave-1', 'wave-2'], fps: 6 }
    }
  }
};

function frameUrl(type, frame) {
  return `../../assets/pets/${type}/${frame}.svg`;
}
