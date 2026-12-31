/**
 * The only place that decides what each person may see. Nothing else sends
 * rooms or players, so secrets cannot slip out elsewhere.
 */

// What everyone in the room may know about each player.
function publicPlayers(game, allPlayers) {
  return allPlayers.players.map(p => {
    const view = { id: p.id, name: p.name, ready: p.ready };
    if (game.screen != 'GAME') {
      return view;
    }
    switch (game.state) {
      case 'QUEST_PROPOSAL_RESULT':
        return { ...view, vote: p.vote };
      case 'MERLIN_ID':
        // Evil is known by now, but who Merlin is has to stay secret.
        return { ...view, team: p.team, role: p.team == 'EVIL' ? p.role : '' };
      case 'GAME_OVER':
        return { ...view, team: p.team, role: p.role };
      default:
        return view;
    }
  });
}

// What a player may know about themselves. metadata lists the players whose
// identity their role reveals to them. They are sent in the order of the seats,
// because the order in which roles are dealt would give away who is who.
function privatePlayer(player, allPlayers) {
  return {
    id: player.id,
    name: player.name,
    ready: player.ready,
    vote: player.vote,
    team: player.team,
    role: player.role,
    metadata: allPlayers.players.map(p => p.id).filter(id => player.metadata.includes(id))
  };
}

// The room as seen by someone without a seat. They may be a missing player on
// another device, so they learn who is missing.
function visitorRoom(room, allPlayers) {
  const absentPlayers = allPlayers.players
    .filter(p => room.disconnectedPlayerIds.includes(p.id))
    .map(p => ({ id: p.id, name: p.name }));
  return { ...publicRoom(room), absentPlayers };
}

function publicRoom(room, { withAssassinsChoice = false, waitingFor = [], seatRequests = [] } = {}) {
  const currentQuest = room.game.currentQuest.withOnlyRevealedVotes();
  if (room.game.state == 'MERLIN_ID' && !withAssassinsChoice) {
    currentQuest.proposedPlayerIds = [];
  }
  return {
    id: room.id,
    ownerId: room.ownerId,
    playerIds: room.playerIds,
    disconnectedPlayerIds: room.disconnectedPlayerIds,
    seatRequests,
    game: {
      type: room.game.type,
      closed: room.game.closed,
      screen: room.game.screen,
      state: room.game.state,
      result: room.game.result,
      settings: room.game.settings,
      questLogs: room.game.questLogs,
      proposals: room.game.settings.questLogEnabled ? room.game.proposals : [],
      waitingFor,
      currentQuest
    }
  };
}

// Sends the current state to every seated player.
function broadcast(io, room, allPlayers, seatRequests = []) {
  // Players first: the room refers to them.
  allPlayers.forEach(p => io.to(p.id).emit('player-assigned', privatePlayer(p, allPlayers)));
  io.to(room.id).emit('players-updated', publicPlayers(room.game, allPlayers));

  const waitingFor = room.game.waitingFor(allPlayers);
  const assassin = room.game.state == 'MERLIN_ID' && allPlayers.players.find(p => p.role == 'ASSASSIN');
  if (assassin) {
    io.to(room.id).except(assassin.id).emit('room-updated', publicRoom(room, { waitingFor, seatRequests }));
    io.to(assassin.id).emit('room-updated', publicRoom(room, { withAssassinsChoice: true, waitingFor, seatRequests }));
  } else {
    io.to(room.id).emit('room-updated', publicRoom(room, { waitingFor, seatRequests }));
  }
}

module.exports = { broadcast, visitorRoom, publicPlayers, publicRoom };
