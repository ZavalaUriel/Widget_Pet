'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const CONFIG_DIR = path.join(
  process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'),
  'widget-pet'
);
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const DEFAULTS = {
  pets: [{ type: 'claude', size: 64, speed: 1 }],
  clickAction: { mode: 'url', value: 'https://claude.ai/new' },
  alwaysOnTop: true,
  paused: false,
  autostart: false
};

module.exports = { CONFIG_DIR, CONFIG_FILE, DEFAULTS };

