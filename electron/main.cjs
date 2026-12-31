const { app, BrowserWindow, shell, ipcMain } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PREFERRED_PORT = 45821;
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

let server = null;
let mainWindow = null;

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const requestHandler = (req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];
      let safePath = decodeURIComponent(reqUrl);
      if (safePath === '/') {
        safePath = '/index.html';
      }

      let filePath = path.resolve(DIST_DIR, '.' + safePath);
      if (!filePath.startsWith(DIST_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(500);
          res.end('Internal Server Error');
          return;
        }
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
      });
    };

    const httpServer = http.createServer(requestHandler);

    httpServer.once('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        const fallbackServer = http.createServer(requestHandler);
        fallbackServer.listen(0, 'localhost', () => {
          const address = fallbackServer.address();
          server = fallbackServer;
          resolve(address.port);
        });
        fallbackServer.once('error', reject);
      } else {
        reject(err);
      }
    });

    httpServer.listen(PREFERRED_PORT, 'localhost', () => {
      const address = httpServer.address();
      server = httpServer;
      resolve(address.port);
    });
  });
}

function getWindowStatePath() {
  return path.join(app.getPath('userData'), 'window-state.json');
}

function loadWindowState() {
  try {
    const raw = fs.readFileSync(getWindowStatePath(), 'utf8');
    const parsed = JSON.parse(raw);
    return {
      width: Number(parsed.width) || 1280,
      height: Number(parsed.height) || 800,
      x: typeof parsed.x === 'number' ? parsed.x : undefined,
      y: typeof parsed.y === 'number' ? parsed.y : undefined,
      isMaximized: parsed.isMaximized !== false,
    };
  } catch {
    return { width: 1280, height: 800, isMaximized: true };
  }
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const bounds = win.getNormalBounds();
    fs.writeFileSync(
      getWindowStatePath(),
      JSON.stringify({ ...bounds, isMaximized }),
      'utf8'
    );
  } catch {
    // Ignore write failures
  }
}

function createWindow(port) {
  const winState = loadWindowState();
  mainWindow = new BrowserWindow({
    width: winState.width,
    height: winState.height,
    x: winState.x,
    y: winState.y,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    backgroundColor: '#0e345a',
    title: 'مكتبة الجمال - نظام المبيعات والحسابات',
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0e345a',
      symbolColor: '#ffffff',
      height: 32,
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (winState.isMaximized) {
      mainWindow.maximize();
    }
    mainWindow.show();
  });

  mainWindow.on('close', () => {
    saveWindowState(mainWindow);
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const isAuthOrLocal =
      url.startsWith('http://localhost:') ||
      url.includes('accounts.google.com') ||
      url.includes('firebaseapp.com');

    if (isAuthOrLocal) {
      return { action: 'allow' };
    }

    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.loadURL(`http://localhost:${port}`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    ipcMain.on('set-titlebar-overlay', (_event, options) => {
      if (!mainWindow || mainWindow.isDestroyed() || !options) return;
      try {
        mainWindow.setTitleBarOverlay({
          color: options.color || '#0e345a',
          symbolColor: options.symbolColor || '#ffffff',
          height: 32,
        });
      } catch {
        // Ignore on platforms that do not support setTitleBarOverlay
      }
    });

    ipcMain.handle('save-backup', async (_event, jsonString) => {
      try {
        const backupDir = path.join(app.getPath('userData'), 'backups');
        fs.mkdirSync(backupDir, { recursive: true });
        const today = new Date().toISOString().slice(0, 10);
        fs.writeFileSync(path.join(backupDir, 'erp-latest-backup.json'), jsonString, 'utf8');
        fs.writeFileSync(path.join(backupDir, `erp-backup-${today}.json`), jsonString, 'utf8');
        return true;
      } catch {
        return false;
      }
    });

    const port = await startStaticServer();
    createWindow(port);

    app.on('activate', async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        const activePort = server ? server.address().port : await startStaticServer();
        createWindow(activePort);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('will-quit', () => {
    if (server) {
      server.close();
      server = null;
    }
  });
}
