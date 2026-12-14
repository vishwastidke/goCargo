import dotenv from 'dotenv';
import http from 'http';
import app from './app.js';
import { checkDBConnection, pool } from './db/index.js';
import { stopHoldQueue } from './jobs/holdQueue.js';
import { ensureRunning, ensureRunningSoon, markActive, onIdle } from './jobs/lifecycle.js';
import { initSocket } from '../socket/index.js';
import { setIo } from '../socket/bookingEvents.js';

dotenv.config({ path: '../.env' });

const PORT = process.env.PORT || 3000;

await checkDBConnection();

const httpServer = http.createServer(app);
const io = initSocket(httpServer);
setIo(io);

// A connected chat user counts as activity, and wakes the background work if needed
io.on('connection', (socket) => {
  ensureRunningSoon();
  socket.onAny(() => markActive());
});

// When idle, drop all sockets so their keep-alive pings stop and Railway can sleep
onIdle(() => io.disconnectSockets(true));

httpServer.listen(PORT, () => {
  console.log(`server is running on PORT: ${PORT}`);
  ensureRunning().catch((err) => console.error('[lifecycle] boot start failed:', err.message));
});

let shuttingDown = false;

async function shutdown() {
  if (shuttingDown) return; // ignore a second Ctrl+C
  shuttingDown = true;

  try {
    // Closes all socket connections and the HTTP server together
    await new Promise((resolve) => io.close(resolve));
    await stopHoldQueue();
    await pool.end();
  } catch (err) {
    console.error('Error during shutdown', err);
  }
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
