class Room {

  // Need to be implemented by child classes
  constructor() {
    this.minPlayers = 100;
    this.maxPlayers = 100;
  }

  init(id) { }
  copy() { }
  fromRawObject(obj) { }

  addPlayerId(playerId) {
    const copy = this.copy();
    copy.playerIds.push(playerId);
    if (copy.ownerId == '') {
      copy.ownerId = playerId;
    }
    return copy;
  }

  // Keeps the seat. The code lets the player return from another browser.
  disconnectActivePlayer(playerId, code) {
    const copy = this.copy();
    if (!copy.disconnectedPlayerIds.includes(playerId)) {
      copy.disconnectedPlayerIds.push(playerId);
    }
    copy.rejoinCodes[playerId] = code;
    return copy;
  }

  reconnectPlayer(playerId) {
    const copy = this.copy();
    copy.disconnectedPlayerIds = this.disconnectedPlayerIds.filter(pid => pid != playerId);
    delete copy.rejoinCodes[playerId];
    return copy;
  }

  // The disconnected player a code belongs to, or undefined.
  playerIdForCode(code) {
    return this.disconnectedPlayerIds.find(pid => this.rejoinCodes[pid] === code);
  }

  // Gives up the seat.
  disconnectPlayer(playerId) {
    const copy = this.reconnectPlayer(playerId);
    copy.playerIds = this.playerIds.filter(pid => pid !== playerId);
    if (copy.ownerId == playerId && copy.playerIds.length > 0) {
      copy.ownerId = copy.playerIds[0];
    } else if (copy.playerIds.length == 0) {
      copy.ownerId = '';
    }
    return copy;
  }

  hasEnoughPlayers() {
    return this.playerIds.length >= this.minPlayers && this.playerIds.length <= this.maxPlayers;
  }

  isFull() {
    return this.playerIds.length >= this.maxPlayers;
  }

  hasPlayerId(playerId) {
    return this.playerIds.filter(pid => pid == playerId).length != 0;
  }

  save(store) {
    store.set('room', this.id, this.id, this);
    return this;
  }

}

module.exports = Room;
