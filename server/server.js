const createServer = require('./createServer');

const port = process.env.PORT || 3000;
const app = createServer({ dbPath: process.env.DB_PATH || 'icarus.db' });

app.server.listen(port, () => console.log(`Listening on port ${port}`));

let stopping = false;
async function stop() {
  if (stopping) {
    return;
  }
  stopping = true;
  await app.close();
  process.exit(0);
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
