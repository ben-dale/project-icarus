const AvalonRoom = require('./models/AvalonRoom');
const AvalonPlayer = require('./models/AvalonPlayer');
const AllPlayers = require('../common/models/AllPlayers');
const { broadcast, visitorRoom } = require('./Broadcast');
const { newRoomId, newPlayerId, newToken, newRejoinCode } = require('../common/ids');

const isText = (value) => typeof value == 'string' && value.length > 0;
const has = (obj, key) => obj !== null && typeof obj == 'object' && Object.hasOwn(obj, key);

/**
 * Handles the messages of all players. A seat belongs to a player id, which
 * stays the same for the whole game, and is claimed with a secret token. Every
 * socket of a seated player joins two socket.io rooms: the game room's id and
 * the player's id.
 */
class AvalonSocket {

  constructor(io, store, { graceMs = 30000 } = {}) {
    this.io = io;
    this.store = store;
    this.graceMs = graceMs;
    this.timers = new Map(); // by player id: when a seat in a lobby is given up
    this.restore();
  }

  registerListeners(socket) {
    // Handlers return the id of the room they changed. It is sent out only
    // after the changes are saved.
    const on = (event, handler) => socket.on(event, (data) => {
      try {
        const payload = data !== null && typeof data == 'object' ? data : {};
        this.publish(this.store.transaction(() => handler.call(this, socket, payload)));
      } catch (err) {
        console.error(`${event} failed:`, err);
      }
    });
    on('init-avalon', this.createRoom);
    on('get-room', this.enterRoom);
    on('player-joined', this.playerJoined);
    on('player-rejoined', this.playerRejoined);
    on('player-updated', this.playerUpdated);
    on('room-updated', this.roomUpdated);
    on('game-ended', this.gameEnded);
    on('disconnect', this.playerDisconnected);
  }

  // After a restart nobody is connected yet. Browsers reconnect on their own.
  restore() {
    this.store.transaction(() => {
      new AvalonRoom().loadAll(this.store).forEach(room => {
        room.playerIds.forEach(id => { room = this.markDisconnected(room, id); });
        room.save(this.store);
      });
    });
  }

  close() {
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers.clear();
  }

  publish(roomId) {
    const room = roomId && new AvalonRoom().load(this.store, roomId);
    if (room) {
      broadcast(this.io, room, new AllPlayers().load(this.store, room.playerIds));
    }
  }

  createRoom(socket) {
    const room = new AvalonRoom().init(newRoomId());
    room.save(this.store);
    socket.emit('avalon-created', room.id);
  }

  // Someone opened the page of a room, or their connection came back.
  enterRoom(socket, { roomId, token }) {
    const room = isText(roomId) ? new AvalonRoom().load(this.store, roomId) : null;
    if (!room) {
      socket.emit('room-missing');
      return;
    }
    if (isText(token)) {
      const player = new AllPlayers().load(this.store, room.playerIds).players.find(p => p.token === token);
      if (player) {
        return this.seat(socket, room, player);
      }
      socket.emit('unseated');
    }
    socket.emit('room-updated', visitorRoom(room));
  }

  playerJoined(socket, { roomId, name }) {
    if (socket.data.playerId || !isText(roomId) || !isText(name) || name.trim() == '') {
      return;
    }
    const room = new AvalonRoom().load(this.store, roomId);
    if (!room) {
      socket.emit('room-missing');
      return;
    }
    if (room.game.closed) {
      socket.emit('room-updated', visitorRoom(room));
      return;
    }
    if (room.isFull()) {
      socket.emit('join-failed', { reason: 'full' });
      return;
    }
    const player = new AvalonPlayer().init(newPlayerId(), name.trim().substring(0, 8), room.id).withToken(newToken());
    const taken = new AllPlayers().load(this.store, room.playerIds).filter(p => p.name.toLowerCase() == player.name.toLowerCase());
    if (taken.length > 0) {
      socket.emit('join-failed', { reason: 'name' });
      return;
    }
    return this.seat(socket, room.addPlayerId(player.id), player);
  }

  // Takes over the seat of a disconnected player from another browser, using
  // the code shown to the remaining players.
  playerRejoined(socket, { roomId, code }) {
    if (socket.data.playerId || !isText(roomId) || !isText(code)) {
      return;
    }
    const room = new AvalonRoom().load(this.store, roomId);
    const playerId = room && room.playerIdForCode(code.trim().toUpperCase());
    if (!playerId) {
      socket.emit('join-failed', { reason: 'code' });
      return;
    }
    return this.seat(socket, room, new AvalonPlayer().load(this.store, playerId).withToken(newToken()));
  }

  seat(socket, room, player) {
    clearTimeout(this.timers.get(player.id));
    this.timers.delete(player.id);
    player.save(this.store);

    socket.data.playerId = player.id;
    socket.data.roomId = room.id;
    socket.join([room.id, player.id]);
    socket.emit('seated', { playerId: player.id, token: player.token });
    return this.advance(room.reconnectPlayer(player.id));
  }

  playerDisconnected(socket) {
    const { playerId, roomId } = socket.data;
    const room = roomId && new AvalonRoom().load(this.store, roomId);
    // They may have the game open in a second tab, or be back already.
    if (!room || !room.hasPlayerId(playerId) || this.isConnected(playerId)) {
      return;
    }
    this.markDisconnected(room, playerId).save(this.store);
    return room.id;
  }

  isConnected(playerId) {
    return this.io.sockets.adapter.rooms.has(playerId);
  }

  // Keeps the seat. In a lobby it is given up after a while; a game waits.
  markDisconnected(room, playerId) {
    if (!room.game.closed && !this.timers.has(playerId)) {
      const timer = setTimeout(() => {
        this.timers.delete(playerId);
        try {
          this.publish(this.store.transaction(() => this.giveUpSeat(room.id, playerId)));
        } catch (err) {
          console.error('giving up a seat failed:', err);
        }
      }, this.graceMs);
      this.timers.set(playerId, timer);
    }
    return room.disconnectActivePlayer(playerId, newRejoinCode());
  }

  giveUpSeat(roomId, playerId) {
    const room = new AvalonRoom().load(this.store, roomId);
    if (!room || room.game.closed || !room.disconnectedPlayerIds.includes(playerId)) {
      return;
    }
    this.store.delete('player', playerId);
    return this.advance(room.disconnectPlayer(playerId));
  }

  // Saves the room, and moves on once nobody has to act any more. A running
  // game does not need everyone connected, only those who have to act.
  advance(room) {
    const allPlayers = new AllPlayers().load(this.store, room.playerIds);
    const canGoOn = room.game.closed || room.disconnectedPlayerIds.length == 0;
    if (room.game.waitingFor(allPlayers).length == 0 && room.hasEnoughPlayers() && canGoOn) {
      room = room.next(this.store, allPlayers);
    }
    room.save(this.store);
    return room.id;
  }

  // The sender's room and player, or null for someone without a seat.
  sender(socket) {
    const { playerId, roomId } = socket.data;
    const room = roomId && new AvalonRoom().load(this.store, roomId);
    const player = room && room.hasPlayerId(playerId) && new AvalonPlayer().load(this.store, playerId);
    return player ? { room, player } : null;
  }

  playerUpdated(socket, data) {
    const sender = this.sender(socket);
    if (!sender) {
      return;
    }
    const { room } = sender;
    let { player } = sender;

    // A vote that comes too late, such as a double tap, is ignored as a whole.
    // Its ready must not count for the next step.
    if (has(data, 'approveProposal')) {
      if (!room.game.canVoteOnProposal()) {
        return;
      }
      player = player.withProposalApproved(data.approveProposal === true);
    }
    if (has(data, 'succeedQuest')) {
      if (!room.game.canVoteOnQuest(player)) {
        return;
      }
      player = player.withSucceedQuest(data.succeedQuest === true);
    }
    if (has(data, 'ready')) {
      player = player.withReady(data.ready === true && room.game.canBeReady(player));
    }
    player.save(this.store);
    return this.advance(room);
  }

  roomUpdated(socket, data) {
    const sender = this.sender(socket);
    if (!sender || !has(data, 'game')) {
      return;
    }
    const { room, player } = sender;
    const game = room.game;
    const settings = has(data.game, 'settings') ? data.game.settings : {};
    const quest = has(data.game, 'currentQuest') ? data.game.currentQuest : {};

    if (player.id == room.ownerId && game.screen == 'LOBBY') {
      if (has(settings, 'percivalEnabled')) {
        game.settings = game.settings.withPercivalEnabled(settings.percivalEnabled === true);
      }
      if (has(settings, 'oberonEnabled')) {
        game.settings = game.settings.withOberonEnabled(settings.oberonEnabled === true);
      }
      if (has(settings, 'morganaEnabled')) {
        game.settings = game.settings.withMorganaEnabled(settings.morganaEnabled === true);
      }
      if (has(settings, 'questLogEnabled')) {
        game.settings = game.settings.withQuestLogEnabled(settings.questLogEnabled === true);
      }
    }

    if (game.canProposeTeam(player)) {
      this.changeSelection(room, quest.playerIdToPropose, quest.playerIdToUnpropose, game.currentQuest.requiredPlayers);
    }
    if (game.canChooseMerlin(player)) {
      this.changeSelection(room, quest.merlinIdToPropose, quest.merlinIdToUnpropose, 1);
    }
    if (has(quest, 'voteToReveal') && game.canRevealVotes(player)) {
      room.game = game.revealVote(quest.voteToReveal);
    }

    room.save(this.store);
    return room.id;
  }

  // Returns to the lobby when someone is missing, or after a game to change the
  // roles or the players. Missing players lose their seat and can join again.
  gameEnded(socket) {
    const sender = this.sender(socket);
    if (!sender) {
      return;
    }
    const { player } = sender;
    let { room } = sender;
    const isOver = room.game.state == 'GAME_OVER' && player.id == room.ownerId;
    if (!room.game.closed || (room.disconnectedPlayerIds.length == 0 && !isOver)) {
      return;
    }
    room.disconnectedPlayerIds.forEach(id => {
      this.store.delete('player', id);
      room = room.disconnectPlayer(id);
    });
    new AllPlayers().load(this.store, room.playerIds).forEach(p => p.backToLobby().save(this.store));
    room.game = room.game.backToLobby();
    room.save(this.store);
    return room.id;
  }

  // Selects or deselects a player for the quest, or as the suspected Merlin.
  changeSelection(room, idToAdd, idToRemove, limit) {
    const quest = room.game.currentQuest;
    if (room.hasPlayerId(idToAdd) && !quest.hasProposedPlayerId(idToAdd) && quest.proposedPlayerIds.length < limit) {
      room.game.currentQuest = quest.withProposedPlayerId(idToAdd);
    } else if (quest.hasProposedPlayerId(idToRemove)) {
      room.game.currentQuest = quest.removeProposedPlayerId(idToRemove);
    }
  }

}

module.exports = AvalonSocket;
