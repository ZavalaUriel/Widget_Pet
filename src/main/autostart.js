'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const AUTOSTART_DIR = path.join(
  process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'),
  'autostart'
);
const AUTOSTART_FILE = path.join(AUTOSTART_DIR, 'widget-pet.desktop');

module.exports = { AUTOSTART_DIR, AUTOSTART_FILE };
