const http = require('node:http');
const path = require('node:path');
const express = require('express');
const { Server } = require('socket.io');
const Store = require('./common/Store');
const AvalonSocket = require('./avalon/AvalonSocket');

const PUBLIC_DIR = path.join(__dirname, 'public');
const HOUR_MS = 60 * 60 * 1000;

// The page only uses its own files. Bootstrap embeds small images in its styles,
// and some elements have a style of their own.
const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "connect-src 'self' ws: wss:",
    "img-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'"
  ].join('; '),
  'Referrer-Policy': 'no-referrer', // the address of a room is an invitation
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff'
};

/**
 * Builds the whole application without listening yet. Rooms live in this one
 * process, so only ever run a single instance per database. The limits are those
 * of AvalonSocket.
 */
function createServer({ dbPath, ...limits } = {}) {
  const store = new Store(dbPath);
  store.purge();

  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set(SECURITY_HEADERS);
    next();
  });
  app.get('/healthz', (req, res) => {
    store.get('room', '');
    res.type('text').send('ok');
  });
  app.use('/assets', express.static(path.join(PUBLIC_DIR, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use('/assets', (req, res) => res.sendStatus(404));
  app.use(express.static(PUBLIC_DIR));
  // Any other address is a page of the client, such as /avalon/1a2b3c4d.
  app.get('/{*page}', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

  const server = http.createServer(app);
  const io = new Server(server, { serveClient: false, maxHttpBufferSize: 10_000 });
  const avalon = new AvalonSocket(io, store, limits);
  io.on('connection', (socket) => avalon.registerListeners(socket));

  const purge = setInterval(() => store.purge(), HOUR_MS);
  purge.unref();

  return {
    server,
    store,
    async close() {
      clearInterval(purge);
      await io.close(); // also closes the HTTP server
      avalon.close();
      store.close();
    }
  };
}

module.exports = createServer;
