const { app, BrowserWindow, shell } = require('electron');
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

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    title: 'مكتبة الجمال - نظام المبيعات والحسابات',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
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
