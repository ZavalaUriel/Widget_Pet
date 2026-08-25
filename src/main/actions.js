'use strict';

const { shell } = require('electron');

function openUrl(url) {
  if (!/^https?:\/\//i.test(url)) {
    console.error('URL no soportada, se ignora:', url);
    return false;
  }
  shell.openExternal(url);
  return true;
}

module.exports = { openUrl };
