const { io } = require('socket.io-client');

/**
 * A player's browser for tests: it keeps the latest state like the real client
 * and remembers every message it was ever sent.
 */
class TestClient {

  constructor(port, roomId) {
    this.roomId = roomId;
    this.messages = [];
    this.players = [];
    this.waiting = new Set();
    this.socket = io(`http://localhost:${port}`, { transports: ['websocket'], forceNew: true, reconnection: false });
    this.socket.on('connect', () => {
      if (this.roomId) {
        this.socket.emit('get-room', { roomId: this.roomId, token: this.token });
      }
    });
    this.socket.onAny((event, data) => {
      this.messages.push([event, data]);
      switch (event) {
        case 'seated': this.id = data.playerId; this.token = data.token; break;
        case 'room-updated': this.room = data; break;
        case 'players-updated': this.players = data; break;
        case 'player-assigned': this.me = data; break;
      }
      this.waiting.forEach(check => check());
    });
  }

  until(condition, what = condition.toString()) {
    return new Promise((resolve, reject) => {
      const check = () => {
        if (condition()) {
          this.waiting.delete(check);
          clearTimeout(timer);
          resolve();
        }
      };
      const timer = setTimeout(() => {
        this.waiting.delete(check);
        reject(new Error(`timed out waiting for ${what}, state ${this.room?.game.state}`));
      }, 2000);
      this.waiting.add(check);
      check();
    });
  }

  received(event) {
    return this.messages.filter(([e]) => e == event).map(([, data]) => data);
  }

  message(event) {
    return this.until(() => this.received(event).length > 0, event);
  }

  state(state) {
    return this.until(() => this.room?.game.state == state, state);
  }

  // Resolves once the server has handled everything sent so far.
  async settled() {
    const before = this.received('room-missing').length;
    this.socket.emit('get-room', { roomId: 'no such room' });
    await this.until(() => this.received('room-missing').length > before, 'reply');
  }

  async join(name) {
    await this.message('room-updated');
    this.socket.emit('player-joined', { roomId: this.roomId, name });
    await this.message('seated');
  }

  ready(ready = true) { this.socket.emit('player-updated', { ready }); }
  approve(approve) { this.socket.emit('player-updated', { approveProposal: approve, ready: true }); }
  succeed(succeed) { this.socket.emit('player-updated', { succeedQuest: succeed, ready: true }); }
  quest(currentQuest) { this.socket.emit('room-updated', { game: { currentQuest } }); }
  settings(settings) { this.socket.emit('room-updated', { game: { settings } }); }
  endGame() { this.socket.emit('game-ended'); }
  remove(playerId) { this.socket.emit('player-removed', { playerId }); }
  close() { this.socket.close(); }

}

module.exports = TestClient;
