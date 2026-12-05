const { app } = require('electron');
const Store = require('electron-store');
const { createOverlay } = require('./overlay-window');
const { wirePassthrough } = require('./passthrough');
const { createTray } = require('./tray');
const { applyAutostart } = require('./autostart');
const { app, Notification, ipcMain} = require('electron');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  const store = new Store({ defaults: { muted: false, autostart: true } });
  const getState = () => ({ muted: store.get('muted'), autostart: store.get('autostart') });
  const setState = (patch) => {
    for (const [k, v] of Object.entries(patch)) store.set(k, v);
    if ('autostart' in patch) applyAutostart(patch.autostart);
  };

  let win = null;
  let tray = null; // keep a reference so the tray isn't garbage-collected
  app.whenReady().then(() => {
    applyAutostart(store.get('autostart'));
    win = createOverlay();

    const FEED_INTERVAL_MS = 4.5 * 60 * 60 * 1000;
    setInterval(() => {
      if (!win || win.isDestroyed()) return;
      // Put the cat into hungry mode
      win.webContents.send('cat:action', 'hungry');
      // Show OS notification while the system is running
      if (Notification.isSupported()) {
        const notif = new Notification({
          title: 'DeskCat is hungry!',
          body: 'Click your cat (or this notification) to feed and pet it.',
        });
        notif.on('click', () => {
          win.webContents.send('cat:action', 'feed');
        });
        notif.show();
      }
    }, FEED_INTERVAL_MS);

    wirePassthrough(win);
    tray = createTray(win, getState, setState);
  });
  app.on('second-instance', () => { if (win) win.show(); });
  app.on('window-all-closed', () => app.quit());
}
