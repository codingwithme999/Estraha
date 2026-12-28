const { app, BrowserWindow, Menu, Tray, ipcMain, powerMonitor, nativeImage, screen } = require('electron');
const fs = require('fs'), path = require('path');
const IDLE_LIMIT = 120;
const REWARDS = [
  { id: 'stand', minutes: 30, label: 'STAND' }, { id: 'tea', minutes: 60, label: 'TEA' },
  { id: 'coffee', minutes: 120, label: 'COFFEE' }, { id: 'cart', minutes: 240, label: 'CART' }
];
let win, tray, file, state, paused = false, locked = false, asleep = false, tail = 0, last = Date.now(), ticks = 0, status = 'grey';

if (!app.requestSingleInstanceLock()) app.quit(); else app.whenReady().then(start);

const day = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function load() {
  try { state = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { state = {}; }
  state = { date: day(), ms: 0, streak: 0, pos: null, ...state };
}
function save() {
  try { fs.writeFileSync(file + '.tmp', JSON.stringify(state)); fs.renameSync(file + '.tmp', file); } catch (e) { console.error(e); }
}
function rollDay() {
  if (state.date === day()) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  state.streak = state.date === day(y) && state.ms >= 30 * 60000 ? state.streak + 1 : 0;
  state.date = day(); state.ms = 0; tail = 0; save();
}
function tick() {
  const now = Date.now(), d = Math.min(now - last, 2000); last = now;
  rollDay();
  const idle = powerMonitor.getSystemIdleTime();
  if (paused || locked || asleep) { status = 'grey'; tail = 0; }
  else if (idle >= IDLE_LIMIT) { state.ms = Math.max(0, state.ms - tail); tail = 0; status = 'grey'; }
  else { state.ms += d; tail = Math.min(tail + d, idle * 1000); status = 'green'; }
  if (++ticks % 15 === 0) save();
  send();
}
function send() {
  if (!win || win.isDestroyed()) return;
  const min = state.ms / 60000, i = REWARDS.findIndex(r => r.minutes > min), next = REWARDS[i];
  const from = i > 0 ? REWARDS[i - 1].minutes : 0;
  win.webContents.send('state', { ms: state.ms, status,
    next: next && { id: next.id, label: next.label, left: Math.ceil(next.minutes - min), p: (min - from) / (next.minutes - from) } });
}
const hms = ms => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
function menu() {
  return Menu.buildFromTemplate([
    { label: `Today: ${hms(state.ms)}  (streak ${state.streak})`, enabled: false },
    { label: paused ? 'Resume the clock' : 'Pause the clock', click: () => { paused = !paused; tick(); } },
    { label: 'Start a new day', click: () => { state.ms = 0; tail = 0; save(); send(); } },
    { label: 'Start at login', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      enabled: app.isPackaged, click: m => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { type: 'separator' },
    { label: `Version ${app.getVersion()}`, enabled: false },
    { label: 'Quit', click: () => app.quit() }
  ]);
}
function trayIcon() {
  const n = 16, b = Buffer.alloc(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5); if (d > 7.5) continue;
    const ink = d > 6 || (x === 7 && y > 2 && y < 9) || (y === 8 && x > 6 && x < 12);
    b.set(ink ? [10, 31, 42, 255] : [220, 244, 255, 255], (y * n + x) * 4); // BGRA
  }
  return nativeImage.createFromBitmap(b, { width: n, height: n });
}
function start() {
  file = path.join(app.getPath('userData'), 'state.json'); load(); rollDay();
  app.setAppUserModelId('com.me.estraha'); Menu.setApplicationMenu(null);
  const area = screen.getPrimaryDisplay().workArea;
  const seen = p => p && screen.getAllDisplays().some(({ workArea: a }) => p[0] >= a.x && p[0] < a.x + a.width - 50 && p[1] >= a.y && p[1] < a.y + a.height - 50);
  const [x, y] = seen(state.pos) ? state.pos : [area.x + area.width - 312, area.y + 12];
  win = new BrowserWindow({ x, y, width: 300, height: 84, frame: false, transparent: true, resizable: false,
    maximizable: false, fullscreenable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, hasShadow: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false } });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile('widget.html');
  win.webContents.on('did-finish-load', send);
  win.on('moved', () => { state.pos = win.getPosition(); save(); });
  ipcMain.on('menu', () => menu().popup({ window: win }));
  tray = new Tray(trayIcon()); tray.setToolTip('Estraha');
  tray.on('click', () => tray.popUpContextMenu(menu()));
  tray.on('right-click', () => tray.popUpContextMenu(menu()));
  powerMonitor.on('lock-screen', () => { locked = true; });
  powerMonitor.on('unlock-screen', () => { locked = false; last = Date.now(); });
  powerMonitor.on('suspend', () => { asleep = true; save(); });
  powerMonitor.on('resume', () => { asleep = false; last = Date.now(); });
  app.on('before-quit', save);
  setInterval(tick, 1000);
}
