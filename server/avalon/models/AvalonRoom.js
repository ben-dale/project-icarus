const Room = require('../../common/models/Room');
const Avalon = require('./Avalon');

class AvalonRoom extends Room {

  constructor() {
    super()
    this.minPlayers = 5;
    this.maxPlayers = 10;
  }
  
  init(id, type) {
    this.id = id;
    this.ownerId = '';
    this.playerIds = [];
    this.disconnectedPlayerIds = [];
    this.game = new Avalon().init(type);
    return this;
  }

  copy() {
    const copy = new AvalonRoom();
    copy.id = this.id;
    copy.ownerId = this.ownerId;
    copy.playerIds = this.playerIds.slice();
    copy.disconnectedPlayerIds = this.disconnectedPlayerIds.slice();
    copy.game = this.game.copy();
    return copy;
  }

  // Gives up the seat. The roles have to fit those who are left.
  disconnectPlayer(playerId) {
    const copy = super.disconnectPlayer(playerId);
    if (!copy.game.closed) {
      copy.game.settings = copy.game.settings.fittedTo(copy.playerIds.length);
    }
    return copy;
  }

  next(store, allPlayers) {
    const copy = this.copy();
    copy.game = this.game.next(store, allPlayers);
    return copy;
  }

  fromRawObject(obj) {
    this.id = obj.id;
    this.ownerId = obj.ownerId;
    this.playerIds = obj.playerIds.slice();
    this.disconnectedPlayerIds = obj.disconnectedPlayerIds.slice();
    this.game = new Avalon().fromRawObject(obj.game);
    return this;
  }

  // Returns the stored room, or null.
  load(store, id) {
    const obj = store.get('room', id);
    return obj ? new AvalonRoom().fromRawObject(obj) : null;
  }

  loadAll(store) {
    return store.all('room').map(obj => new AvalonRoom().fromRawObject(obj));
  }

}

module.exports = AvalonRoom;
