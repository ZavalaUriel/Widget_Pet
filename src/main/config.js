'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const CONFIG_DIR = path.join(
  process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'),
  'widget-pet'
);
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

module.exports = { CONFIG_DIR, CONFIG_FILE };
