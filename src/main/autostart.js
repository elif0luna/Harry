const { app } = require('electron');

function applyAutostart(enabled) {
  const args = app.isPackaged ? [] : [app.getAppPath()];
  app.setLoginItemSettings({
    openAtLogin: !!enabled,
    path: process.execPath,
    args,
  });
}

module.exports = { applyAutostart };
