const Avalon = require('./models/Avalon');
const AvalonRoom = require('./models/AvalonRoom');
const Player = require('../common/models/Player');
const AllPlayers = require('../common/models/AllPlayers');
const { broadcast, visitorRoom } = require('./Broadcast');
const { newRoomId, newPlayerId, newToken } = require('../common/ids');
const RateLimiter = require('../common/RateLimiter');

const isText = (value) => typeof value == 'string' && value.length > 0;
// One or two cheaters must never be enough to open someone else's seat.
const MIN_APPROVALS = 3;

const has = (obj, key) => obj !== null && typeof obj == 'object' && Object.hasOwn(obj, key);

/**
 * Handles the messages of all players. A seat belongs to a player id, which
 * stays the same for the whole game, and is claimed with a secret token. Every
 * socket of a seated player joins two socket.io rooms: the game room's id and
 * the player's id. Without the token, for example on another device, the other
 * players have to allow it.
 */
class AvalonSocket {

  constructor(io, store, { graceMs = 120000, requestMs = 120000, roomsPerHour = 20, messagesPer10s = 100 } = {}) {
    this.io = io;
    this.store = store;
    this.graceMs = graceMs;
    this.requestMs = requestMs;
    this.messagesPer10s = messagesPer10s;
    this.newRooms = new RateLimiter(roomsPerHour, 60 * 60 * 1000); // by address
    this.seatRequests = new Map(); // by the player id of the seat
    this.timers = new Map(); // by player id: when a seat in a lobby is given up
    this.restore();
  }

  registerListeners(socket) {
    const messages = new RateLimiter(this.messagesPer10s, 10 * 1000);
    socket.use((packet, next) => messages.allow() ? next() : socket.disconnect(true));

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
    on('create-room', this.createRoom);
    on('get-room', this.enterRoom);
    on('player-joined', this.playerJoined);
    on('seat-requested', this.seatRequested);
    on('seat-answered', this.seatAnswered);
    on('player-updated', this.playerUpdated);
    on('room-updated', this.roomUpdated);
    on('player-removed', this.playerRemoved);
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
    this.seatRequests.forEach(request => clearTimeout(request.timer));
    this.seatRequests.clear();
  }

  publish(roomId) {
    const room = roomId && new AvalonRoom().load(this.store, roomId);
    if (room) {
      const seatRequests = [...this.seatRequests.values()].filter(r => r.roomId == room.id).map(r => ({
        id: r.id,
        playerId: r.playerId,
        approvedIds: [...r.approvedIds],
        needed: this.approvalsNeeded(room)
      }));
      broadcast(this.io, room, new AllPlayers().load(this.store, room.playerIds), seatRequests);
    }
  }

  sendToVisitor(socket, room) {
    socket.emit('room-updated', visitorRoom(room, new AllPlayers().load(this.store, room.playerIds)));
  }

  createRoom(socket, { type }) {
    if (!Avalon.TYPES.includes(type)) {
      return;
    }
    // Set by Fly's proxy, which replaces whatever the browser sends.
    const address = socket.handshake.headers['fly-client-ip'] || socket.handshake.address;
    if (!this.newRooms.allow(address)) {
      socket.emit('create-failed');
      return;
    }
    let id = newRoomId();
    while (new AvalonRoom().load(this.store, id)) {
      id = newRoomId(); // never take over a running game
    }
    const room = new AvalonRoom().init(id, type);
    room.save(this.store);
    socket.emit('room-created', room.id);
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
    this.sendToVisitor(socket, room);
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
      this.sendToVisitor(socket, room);
      return;
    }
    if (room.isFull()) {
      socket.emit('join-failed', { reason: 'full' });
      return;
    }
    const player = new Player().init(newPlayerId(), name.trim().substring(0, 8), room.id).withToken(newToken());
    const taken = new AllPlayers().load(this.store, room.playerIds).filter(p => p.name.toLowerCase() == player.name.toLowerCase());
    if (taken.length > 0) {
      socket.emit('join-failed', { reason: 'name' });
      return;
    }
    return this.seat(socket, room.addPlayerId(player.id), player);
  }

  // Someone without the token says that they are a missing player.
  seatRequested(socket, { roomId, playerId }) {
    if (socket.data.playerId || !isText(roomId) || !isText(playerId)) {
      return;
    }
    const room = new AvalonRoom().load(this.store, roomId);
    if (!room) {
      socket.emit('room-missing');
      return;
    }
    if (!room.game.closed || !room.disconnectedPlayerIds.includes(playerId)) {
      this.sendToVisitor(socket, room);
      return;
    }
    if (socket.data.requestedId || this.seatRequests.has(playerId)) {
      socket.emit('seat-refused', { reason: 'busy' });
      return;
    }
    const timer = setTimeout(() => {
      this.endRequest(playerId, 'timeout');
      this.publish(room.id);
    }, this.requestMs);
    this.seatRequests.set(playerId, { id: newPlayerId(), roomId: room.id, playerId, socket, approvedIds: new Set(), timer });
    socket.data.requestedId = playerId;
    socket.emit('seat-pending', { playerId });
    return room.id;
  }

  // Another player allows or denies it. The answer names the request, so that
  // it can never count for a later one.
  seatAnswered(socket, { requestId, allow }) {
    const sender = this.sender(socket);
    const request = sender && [...this.seatRequests.values()].find(r => r.id === requestId && r.roomId == sender.room.id);
    if (!request) {
      return;
    }
    const { room, player } = sender;
    if (allow !== true) {
      this.endRequest(request.playerId, 'denied');
      return room.id;
    }
    request.approvedIds.add(player.id);
    const approvals = [...request.approvedIds].filter(id => !room.disconnectedPlayerIds.includes(id)).length;
    if (approvals < this.approvalsNeeded(room)) {
      return room.id;
    }
    const returning = new Player().load(this.store, request.playerId).withToken(newToken());
    return this.seat(request.socket, room, returning);
  }

  // More than half of the connected players.
  approvalsNeeded(room) {
    const connected = room.playerIds.length - room.disconnectedPlayerIds.length;
    return Math.max(MIN_APPROVALS, Math.floor(connected / 2) + 1);
  }

  // Forgets a request. With a reason, the person asking is told.
  endRequest(playerId, reason) {
    const request = this.seatRequests.get(playerId);
    if (!request) {
      return;
    }
    clearTimeout(request.timer);
    this.seatRequests.delete(playerId);
    delete request.socket.data.requestedId;
    if (reason) {
      request.socket.emit('seat-refused', { reason });
    }
  }

  seat(socket, room, player) {
    clearTimeout(this.timers.get(player.id));
    this.timers.delete(player.id);
    const isRequester = this.seatRequests.get(player.id)?.socket === socket;
    this.endRequest(player.id, isRequester ? undefined : 'returned');
    player.save(this.store);

    socket.data.playerId = player.id;
    socket.data.roomId = room.id;
    socket.join([room.id, player.id]);
    socket.emit('seated', { playerId: player.id, token: player.token });
    return this.advance(room.reconnectPlayer(player.id));
  }

  playerDisconnected(socket) {
    const { playerId, roomId, requestedId } = socket.data;
    if (requestedId) {
      const request = this.seatRequests.get(requestedId);
      this.endRequest(requestedId);
      return request.roomId;
    }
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
    return room.disconnectActivePlayer(playerId);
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
    const player = room && room.hasPlayerId(playerId) && new Player().load(this.store, playerId);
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
      if (Avalon.TYPES.includes(data.game.type) && data.game.type != game.type) {
        game.type = data.game.type;
        // Nobody should start a different game than they agreed to.
        new AllPlayers().load(this.store, room.playerIds).resetReadyStatuses().save(this.store);
      }
      if (has(settings, 'questLogEnabled')) {
        game.settings = game.settings.withQuestLogEnabled(settings.questLogEnabled === true);
      }
    }
    if (player.id == room.ownerId && game.screen == 'LOBBY' && game.type == 'avalon') {
      if (has(settings, 'percivalEnabled')) {
        game.settings = game.settings.withPercivalEnabled(settings.percivalEnabled === true);
      }
      if (has(settings, 'oberonEnabled')) {
        const oberon = game.settings.withOberonEnabled(settings.oberonEnabled === true);
        game.settings = oberon.fittedTo(room.playerIds.length);
      }
      if (has(settings, 'morganaEnabled')) {
        const morgana = game.settings.withMorganaEnabled(settings.morganaEnabled === true);
        // Refused if it does not fit, rather than switching off Oberon instead.
        if (morgana.fittedTo(room.playerIds.length).oberonEnabled == morgana.oberonEnabled) {
          game.settings = morgana;
        }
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

  // In the lobby, the owner can remove someone who blocks the start. They may
  // join again.
  playerRemoved(socket, { playerId }) {
    const sender = this.sender(socket);
    if (!sender) {
      return;
    }
    const { room, player } = sender;
    if (room.game.closed || player.id != room.ownerId || playerId === player.id || !isText(playerId) || !room.hasPlayerId(playerId)) {
      return;
    }
    clearTimeout(this.timers.get(playerId));
    this.timers.delete(playerId);
    this.store.delete('player', playerId);
    this.io.to(playerId).emit('removed');
    [...(this.io.sockets.adapter.rooms.get(playerId) || [])].forEach(id => {
      const removed = this.io.sockets.sockets.get(id);
      removed.leave(room.id);
      removed.leave(playerId);
      delete removed.data.playerId;
      delete removed.data.roomId;
    });
    return this.advance(room.disconnectPlayer(playerId));
  }

  // Returns everyone to the lobby: because someone is missing or came too late,
  // or to change the roles. That is up to the owner, unless the owner is the one
  // who is missing. Missing players lose their seat and can join again.
  gameEnded(socket) {
    const sender = this.sender(socket);
    if (!sender) {
      return;
    }
    const { player } = sender;
    let { room } = sender;
    const mayEnd = player.id == room.ownerId || room.disconnectedPlayerIds.includes(room.ownerId);
    if (!room.game.closed || !mayEnd) {
      return;
    }
    room.disconnectedPlayerIds.forEach(id => {
      this.endRequest(id, 'ended');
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
    if ([idToAdd, idToRemove].some(id => id !== undefined && !isText(id))) {
      return;
    }
    const quest = room.game.currentQuest;
    if (room.hasPlayerId(idToAdd) && !quest.hasProposedPlayerId(idToAdd) && quest.proposedPlayerIds.length < limit) {
      room.game.currentQuest = quest.withProposedPlayerId(idToAdd);
    } else if (quest.hasProposedPlayerId(idToRemove)) {
      room.game.currentQuest = quest.removeProposedPlayerId(idToRemove);
    }
  }

}

module.exports = AvalonSocket;
