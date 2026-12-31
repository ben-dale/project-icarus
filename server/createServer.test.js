const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const createServer = require('./createServer');
const TestClient = require('./mocks/TestClient');

let app, port, clients;

async function start(options) {
  app = createServer({ graceMs: 40, ...options });
  await new Promise(resolve => app.server.listen(0, resolve));
  port = app.server.address().port;
}

function connect(roomId) {
  const client = new TestClient(port, roomId);
  clients.push(client);
  return client;
}

async function newRoom(type = 'avalon') {
  const creator = connect();
  creator.socket.emit('create-room', { type });
  await creator.message('room-created');
  creator.close();
  return creator.received('room-created')[0];
}

async function lobby(count = 5, type) {
  const roomId = await newRoom(type);
  const seated = [];
  for (let i = 0; i < count; i++) {
    const client = connect(roomId);
    await client.join(`user${i}`);
    seated.push(client);
  }
  await all(seated, c => c.until(() => c.players.length == count, 'all players'));
  return seated;
}

const all = (list, fn) => Promise.all(list.map(fn));
const allReady = (list) => list.forEach(c => c.ready());
const organiser = (list) => list.find(c => c.id == c.room.game.currentQuest.organiserId);
const withRole = (list, role) => list.find(c => c.me.role == role);

async function started(options) {
  const players = await lobby(options?.count, options?.type);
  if (options?.settings) {
    players[0].settings(options.settings);
  }
  allReady(players);
  await all(players, c => c.until(() => c.room.game.screen == 'ROLE_REVEAL', 'roles'));
  allReady(players);
  await all(players, c => c.state('QUEST_PROPOSING'));
  return players;
}

async function propose(players, team) {
  const leader = organiser(players);
  team.forEach(c => leader.quest({ playerIdToPropose: c.id }));
  leader.ready();
  await all(players, c => c.state('QUEST_PROPOSAL'));
}

async function vote(players, approve) {
  players.forEach(c => c.approve(approve));
  await all(players, c => c.state('QUEST_PROPOSAL_RESULT'));
  organiser(players).ready();
}

// Plays one quest up to the point where all votes are revealed. Evil players on
// the team sabotage it, at most as many as sabotages.
async function playQuest(players, { sabotage, sabotages = sabotage ? Infinity : 0 }) {
  const size = players[0].room.game.currentQuest.requiredPlayers;
  const evilFirst = [...players].sort((a, b) => a.me.team.localeCompare(b.me.team));
  const team = evilFirst.slice(0, size);
  await propose(players, team);
  await vote(players, true);
  await all(players, c => c.state('QUEST_STARTED'));
  team.forEach((c, i) => c.succeed(!(c.me.team == 'EVIL' && i < sabotages)));
  await all(players, c => c.state('QUEST_RESULT_REVEAL'));
  const leader = organiser(players);
  for (let i = 0; i < size; i++) {
    leader.quest({ voteToReveal: i });
  }
  await all(players, c => c.until(() => c.room.game.currentQuest.result != '', 'result'));
}

async function winThreeQuests(players) {
  for (let i = 0; i < 3; i++) {
    await playQuest(players, { sabotage: false });
    organiser(players).ready();
    await all(players, c => c.state(i < 2 ? 'QUEST_PROPOSING' : 'MERLIN_ID'));
  }
}

async function assassinate(players, target) {
  withRole(players, 'ASSASSIN').quest({ merlinIdToPropose: target.id });
  withRole(players, 'ASSASSIN').ready();
  await all(players, c => c.state('GAME_OVER'));
}

beforeEach(() => { clients = []; });
afterEach(async () => {
  clients.forEach(c => c.close());
  await app.close();
});

describe('a full game', () => {
  beforeEach(() => start());

  test('Good wins when the Assassin guesses wrong, and can play again', async () => {
    const players = await started();
    await winThreeQuests(players);
    await assassinate(players, withRole(players, 'GUARD'));

    players.forEach(c => expect(c.room.game.result).toBe('GOOD'));
    players.forEach(c => expect(c.players.filter(p => p.role == 'MERLIN').length).toBe(1));

    allReady(players);
    await all(players, c => c.until(() => c.room.game.screen == 'ROLE_REVEAL', 'new roles'));
    players.filter(c => c.me.role == 'GUARD').forEach(c => expect(c.me.metadata).toStrictEqual([]));
  });

  test('after a game only the owner can return everyone to the lobby', async () => {
    const players = await started();
    await winThreeQuests(players);
    await assassinate(players, withRole(players, 'GUARD'));
    players[1].endGame();
    await players[1].settled();
    expect(players[1].room.game.state).toBe('GAME_OVER');
    players[0].endGame();
    await all(players, c => c.until(() => c.room.game.screen == 'LOBBY', 'lobby'));
    expect(players[1].room.game).toMatchObject({ closed: false, result: '', questLogs: [], proposals: [] });
  });

  test('keeps a history of every proposed team and vote', async () => {
    const players = await started();
    const [first, second] = [organiser(players).id, () => organiser(players).id];
    const team = players.slice(0, 2);
    await propose(players, team);
    players.forEach((c, i) => c.approve(i == 0));
    players[1].approve(true); // changed before the last vote, or ignored after it
    await all(players, c => c.state('QUEST_PROPOSAL_RESULT'));
    const [proposal] = players[0].room.game.proposals;
    expect(proposal).toMatchObject({ questId: 1, leaderId: first, playerIds: team.map(c => c.id), accepted: false });
    expect([...proposal.approvedIds, ...proposal.rejectedIds].sort()).toStrictEqual(players.map(c => c.id).sort());

    organiser(players).ready();
    await all(players, c => c.state('QUEST_PROPOSING'));
    expect(second()).not.toBe(first);
    await playQuest(players, { sabotage: true });
    const { proposals, questLogs } = players[0].room.game;
    expect(proposals.map(p => p.accepted)).toStrictEqual([false, true]);
    expect(questLogs[0]).toMatchObject({ result: 'FAIL', sabotages: 2 });
  });

  test('a vote can be changed until the last one is in', async () => {
    const players = await started();
    await propose(players, players.slice(0, 2));
    players[0].approve(false);
    await players[0].until(() => players[0].me.vote == 'REJECT', 'vote');
    players.forEach(c => c.approve(true));
    await all(players, c => c.state('QUEST_PROPOSAL_RESULT'));
    expect(players[0].room.game.proposals[0].rejectedIds).toStrictEqual([]);
  });

  test('a late vote of the leader does not skip the result', async () => {
    const players = await started();
    await propose(players, players.slice(0, 2));
    players.forEach(c => c.approve(true));
    await all(players, c => c.state('QUEST_PROPOSAL_RESULT'));
    organiser(players).approve(true);
    await organiser(players).settled();
    expect(players[0].room.game.state).toBe('QUEST_PROPOSAL_RESULT');
  });

  test('without the setting there is no vote history', async () => {
    const players = await started({ settings: { questLogEnabled: false } });
    await propose(players, players.slice(0, 2));
    players.forEach(c => c.approve(true));
    await all(players, c => c.state('QUEST_PROPOSAL_RESULT'));
    players.forEach(c => expect(c.room.game.proposals).toStrictEqual([]));
  });

  test('Evil wins by finding Merlin', async () => {
    const players = await started();
    await winThreeQuests(players);
    await assassinate(players, withRole(players, 'MERLIN'));

    players.forEach(c => expect(c.room.game.result).toBe('EVIL'));
  });

  test('Evil wins after three failed quests', async () => {
    const players = await started();
    for (let i = 0; i < 3; i++) {
      await playQuest(players, { sabotage: true });
      players.forEach(c => expect(c.room.game.currentQuest.result).toBe('FAIL'));
      organiser(players).ready();
      await all(players, c => c.state(i < 2 ? 'QUEST_PROPOSING' : 'GAME_OVER'));
    }
    players.forEach(c => expect(c.room.game.result).toBe('EVIL'));
  });

  test('Evil wins after five rejected teams, each with a new leader', async () => {
    const players = await started();
    const leaders = new Set();
    for (let i = 0; i < 5; i++) {
      leaders.add(organiser(players).id);
      await propose(players, players.slice(0, 2));
      await vote(players, false);
      await all(players, c => c.state(i < 4 ? 'QUEST_PROPOSING' : 'GAME_OVER'));
    }
    expect(leaders.size).toBe(5);
    players.forEach(c => expect(c.room.game.result).toBe('EVIL'));
  });

  test('one Sabotage does not fail the fourth quest with seven players', async () => {
    const players = await started({ count: 7 });
    for (const [sabotages, size, result] of [[0, 2, 'SUCCEED'], [1, 3, 'FAIL'], [1, 3, 'FAIL'], [1, 4, 'SUCCEED']]) {
      expect(players[0].room.game.currentQuest.requiredPlayers).toBe(size);
      await playQuest(players, { sabotages });
      players.forEach(c => expect(c.room.game.currentQuest.result).toBe(result));
      organiser(players).ready();
      await all(players, c => c.state('QUEST_PROPOSING'));
    }
    expect(players[0].room.game.currentQuest.id).toBe(5);
  });

  test('Oberon and the other Evil players do not know each other', async () => {
    const players = await started({ count: 7, settings: { oberonEnabled: true } });
    const oberon = withRole(players, 'OBERON');
    const evil = players.filter(c => c.me.team == 'EVIL' && c != oberon);
    expect(oberon.me.metadata).toStrictEqual([]);
    evil.forEach(c => expect([...c.me.metadata].sort()).toStrictEqual(evil.map(e => e.id).sort()));
    expect(withRole(players, 'MERLIN').me.metadata).toContain(oberon.id);
  });

  test('the order of known players does not give away their roles', async () => {
    for (let i = 0; i < 5; i++) {
      const players = await started({ count: 7, settings: { percivalEnabled: true, morganaEnabled: true, oberonEnabled: true } });
      const seats = players[0].room.playerIds;
      players.forEach(c => expect(c.me.metadata).toStrictEqual(seats.filter(id => c.me.metadata.includes(id))));
      expect(withRole(players, 'PERCIVAL').me.metadata.length).toBe(2);
      expect(withRole(players, 'MERLIN').me.metadata.length).toBe(3);
    }
  });

  test('never sends anyone a secret', async () => {
    const players = await started({ settings: { percivalEnabled: true, morganaEnabled: true } });
    await playQuest(players, { sabotage: true });
    organiser(players).ready();
    await all(players, c => c.state('QUEST_PROPOSING'));
    await winThreeQuests(players);
    const assassin = withRole(players, 'ASSASSIN');
    const target = withRole(players, 'MERLIN');
    assassin.quest({ merlinIdToPropose: target.id });
    await assassin.until(() => assassin.room.game.currentQuest.proposedPlayerIds.length == 1, 'choice');
    await all(players, c => c.settled());

    const evil = players.filter(c => c.me.team == 'EVIL').map(c => c.id);
    for (const c of players) {
      const others = players.filter(o => o != c);
      const everything = JSON.stringify(c.messages);
      others.forEach(o => expect(everything).not.toContain(o.token));

      c.received('player-assigned').forEach(p => expect(p.id).toBe(c.id));
      c.received('players-updated').flat().forEach(p => {
        expect(p).not.toHaveProperty('token');
        expect(p).not.toHaveProperty('metadata');
        // Only Evil is ever named before the game is over.
        expect(['', undefined, 'ASSASSIN', 'MORGANA']).toContain(p.role);
        expect(['', undefined, 'APPROVE', 'REJECT']).toContain(p.vote);
      });
      c.received('room-updated').forEach(room => {
        const quest = room.game.currentQuest;
        if (quest.votes.length == 0 || quest.votes.some(v => !v.revealed)) {
          const log = room.game.questLogs.find(l => l.id == quest.id);
          expect(log?.sabotages || 0).toBe(0);
        }
        room.game.currentQuest.votes.filter(v => !v.revealed).forEach(v => expect(v.choice).toBe(''));
        if (room.game.state == 'MERLIN_ID' && c != assassin) {
          expect(room.game.currentQuest.proposedPlayerIds).toStrictEqual([]);
        }
      });
    }
    // Roles were unknown to everyone until Evil had to show itself.
    const guard = withRole(players, 'GUARD');
    const named = guard.received('players-updated').findIndex(list => list.some(p => p.team));
    const lists = guard.received('players-updated');
    lists.slice(0, named).flat().forEach(p => expect(p.role).toBeUndefined());
    expect(target.me.metadata.sort()).toStrictEqual(evil.sort());
    expect(guard.me.metadata).toStrictEqual([]);
  });
});

describe('The Resistance', () => {
  beforeEach(() => start());
  const resistance = (count, settings) => started({ count, type: 'resistance', settings });

  test.each([[5, 2], [6, 2], [7, 3], [8, 3], [9, 3], [10, 4]])('%i players have %i Spies, who know each other', async (count, spies) => {
    const settings = { percivalEnabled: true, morganaEnabled: true, questLogEnabled: false };
    const players = await resistance(count, settings);
    const evil = players.filter(c => c.me.role == 'SPY');
    expect(evil.length).toBe(spies);
    evil.forEach(c => expect(c.me).toMatchObject({ team: 'EVIL', metadata: evil.map(e => e.id) }));
    const good = players.filter(c => c.me.role == 'RESISTANCE');
    expect(good.length).toBe(count - spies);
    good.forEach(c => expect(c.me).toMatchObject({ team: 'GOOD', metadata: [] }));
    // Roles are not for this game, the vote history is.
    expect(players[0].room.game).toMatchObject({
      type: 'resistance', settings: { percivalEnabled: false, morganaEnabled: false, questLogEnabled: false }
    });
  });

  test('three successful missions win at once, and only then are the roles shown', async () => {
    const players = await resistance();
    for (let i = 0; i < 3; i++) {
      await playQuest(players, { sabotage: false });
      organiser(players).ready();
      await all(players, c => c.state(i < 2 ? 'QUEST_PROPOSING' : 'GAME_OVER'));
    }
    for (const c of players) {
      expect(c.room.game.result).toBe('GOOD');
      expect(c.messages.some(([, data]) => data?.game?.state == 'MERLIN_ID')).toBe(false);
      const lists = c.received('players-updated');
      expect(lists.at(-1).filter(p => p.role == 'SPY').length).toBe(2);
      const named = lists.findIndex(list => list.some(p => p.team || p.role));
      expect(lists.slice(named).every(list => list.every(p => p.role))).toBe(true);
    }
    allReady(players);
    await all(players, c => c.until(() => c.room.game.screen == 'ROLE_REVEAL', 'new roles'));
    expect(['RESISTANCE', 'SPY']).toContain(players[0].me.role);
  });

  test('three failed missions win for the Spies', async () => {
    const players = await resistance();
    for (let i = 0; i < 3; i++) {
      await playQuest(players, { sabotage: true });
      organiser(players).ready();
      await all(players, c => c.state(i < 2 ? 'QUEST_PROPOSING' : 'GAME_OVER'));
    }
    expect(players[0].room.game.result).toBe('EVIL');
  });

  test('the same group goes on with Avalon', async () => {
    const players = await resistance();
    const [owner, other] = players;
    owner.socket.emit('room-updated', { game: { type: 'avalon' } }); // not during a game
    await owner.settled();
    expect(owner.room.game.type).toBe('resistance');

    owner.endGame();
    await all(players, c => c.until(() => c.room.game.screen == 'LOBBY', 'lobby'));
    expect(owner.room.game.type).toBe('resistance');
    other.socket.emit('room-updated', { game: { type: 'avalon' } }); // not the owner
    owner.socket.emit('room-updated', { game: { type: 'chess' } });
    await all([owner, other], c => c.settled());
    expect(owner.room.game.type).toBe('resistance');

    other.ready();
    await other.until(() => other.me.ready, 'ready');
    owner.socket.emit('room-updated', { game: { type: 'avalon' } });
    await all(players, c => c.until(() => c.room.game.type == 'avalon' && !c.me.ready, 'Avalon'));
    allReady(players);
    await all(players, c => c.until(() => c.room.game.screen == 'ROLE_REVEAL', 'roles'));
    expect(withRole(players, 'MERLIN')).toBeDefined();
  });

  test('an unknown game is not created', async () => {
    const client = connect();
    [undefined, null, 'chess', {}, ['avalon']].forEach(type => client.socket.emit('create-room', { type }));
    await client.settled();
    expect(client.received('room-created')).toStrictEqual([]);
  });
});

describe('connections', () => {
  test('a dropped player gets their seat in the lobby back', async () => {
    await start({ graceMs: 10000 });
    const [first, second] = await lobby(2);
    first.close();
    await second.until(() => second.room.disconnectedPlayerIds.length == 1, 'drop');

    const back = connect(first.roomId);
    back.token = first.token;
    await back.message('seated');

    expect(back.id).toBe(first.id);
    expect(back.token).toBe(first.token);
    await second.until(() => second.room.disconnectedPlayerIds.length == 0, 'return');
    expect(second.room.ownerId).toBe(first.id);
  });

  test('a seat in the lobby is given up after a while', async () => {
    await start();
    const [first, second] = await lobby(2);
    first.close();
    await second.until(() => second.players.length == 1, 'seat given up');
    await second.until(() => second.room.ownerId == second.id, 'new owner');

    const back = connect(first.roomId);
    back.token = first.token;
    await back.message('unseated');
    await back.message('room-updated');
    expect(back.received('seated').length).toBe(0);
  });

  test('a game goes on without a dropped player until they have to act', async () => {
    await start();
    const players = await started();
    const leader = organiser(players);
    const gone = players.find(c => c != leader);
    const rest = players.filter(c => c != gone);
    gone.close();
    await all(rest, c => c.until(() => c.room.disconnectedPlayerIds.length == 1, 'drop'));

    // The leader does not need them to choose a team, but the vote does.
    rest.slice(0, 2).forEach(c => leader.quest({ playerIdToPropose: c.id }));
    leader.ready();
    await all(rest, c => c.state('QUEST_PROPOSAL'));
    rest.forEach(c => c.approve(true));
    await rest[0].until(() => rest[0].room.game.waitingFor.length == 1, 'the last vote');
    await new Promise(resolve => setTimeout(resolve, 80));
    await rest[0].settled();
    expect(rest[0].room.game.waitingFor).toStrictEqual([gone.id]);
    expect(rest[0].room.game.state).toBe('QUEST_PROPOSAL');
    expect(rest[0].players.length).toBe(5);

    const back = connect(gone.roomId);
    back.token = gone.token;
    await back.message('player-assigned');
    expect(back.me).toStrictEqual(gone.me);
    back.approve(false);
    await all([back, ...rest], c => c.state('QUEST_PROPOSAL_RESULT'));
  });

  test('a vote counts even if the player drops afterwards', async () => {
    await start();
    const players = await started();
    await propose(players, players.slice(0, 2));
    const [gone, ...rest] = players;
    gone.approve(true);
    await gone.until(() => gone.me.ready, 'vote');
    gone.close();
    rest.forEach(c => c.approve(true));
    await all(rest, c => c.state('QUEST_PROPOSAL_RESULT'));
    expect(rest[0].room.game.proposals[0].approvedIds.length).toBe(5);
  });

  test('back to the lobby while someone is missing, who can then join again', async () => {
    await start();
    const players = await started({ settings: { percivalEnabled: true } });
    const [gone, ...rest] = players; // gone is the owner
    rest[0].endGame(); // the owner is there
    await rest[0].settled();
    expect(rest[0].room.game.closed).toBe(true);

    gone.close();
    await rest[0].until(() => rest[0].room.disconnectedPlayerIds.length == 1, 'drop');
    const visitor = connect(gone.roomId);
    await visitor.message('room-updated');
    visitor.endGame();
    await visitor.settled();
    expect(rest[0].room.game.closed).toBe(true);

    rest[0].endGame();
    await all(rest, c => c.until(() => c.room.game.screen == 'LOBBY' && c.me.role == '' && c.players.length == 4, 'lobby'));
    rest.forEach(c => expect(c.me).toMatchObject({ ready: false, vote: '', team: '', metadata: [] }));
    expect(rest[0].room).toMatchObject({ ownerId: rest[0].id, disconnectedPlayerIds: [] });
    expect(rest[0].room.game.settings.percivalEnabled).toBe(true);

    const back = connect(gone.roomId);
    back.token = gone.token;
    await back.message('unseated');
    await back.join('user0');
    const again = [...rest, back];
    await all(again, c => c.until(() => c.players.length == 5, 'five players'));
    allReady(again);
    await all(again, c => c.until(() => c.room.game.screen == 'ROLE_REVEAL', 'new game'));
  });

  test('the owner can return everyone to the lobby at any time, so that a latecomer can join', async () => {
    await start();
    const players = await lobby(5);
    const late = connect(players[0].roomId);
    await late.message('room-updated');
    allReady(players);
    await all(players, c => c.until(() => c.room.game.screen == 'ROLE_REVEAL', 'roles'));

    players[0].endGame();
    await all(players, c => c.until(() => c.room.game.screen == 'LOBBY' && c.me.role == '', 'lobby'));
    expect(players[0].players.length).toBe(5);
    await late.join('late');
    await players[0].until(() => players[0].players.length == 6, 'six players');
  });

  test('others cannot end a game just because someone dropped out', async () => {
    await start();
    const players = await started();
    players[4].close();
    await players[1].until(() => players[1].room.disconnectedPlayerIds.length == 1, 'drop');
    players[1].endGame();
    await players[1].settled();
    expect(players[1].room.game.closed).toBe(true);
    players[0].endGame();
    await players[1].until(() => players[1].room.game.screen == 'LOBBY' && players[1].players.length == 4, 'lobby');
  });

  test('the owner removes players from the lobby', async () => {
    await start();
    const [owner, second, third] = await lobby(3);
    second.remove(third.id); // not the owner
    owner.remove(owner.id);
    owner.remove('nobody');
    await all([owner, second], c => c.settled());
    expect(owner.players.length).toBe(3);

    owner.remove(third.id);
    await third.message('removed');
    await owner.until(() => owner.players.length == 2, 'removal');
    third.ready(); // no longer has a seat
    await third.settled();
    expect(owner.players.length).toBe(2);

    const back = connect(owner.roomId);
    back.token = third.token;
    await back.message('unseated');
    third.socket.emit('player-joined', { roomId: owner.roomId, name: 'again' });
    await owner.until(() => owner.players.length == 3, 'joined again');
  });

  test('removing the last one who is not ready starts the game, and then nobody can be removed', async () => {
    await start();
    const players = await lobby(6);
    allReady(players.slice(0, 5));
    players[0].remove(players[5].id);
    await players[0].until(() => players[0].room.game.screen == 'ROLE_REVEAL', 'start');
    players[0].remove(players[1].id);
    await players[0].settled();
    expect(players[0].players.length).toBe(5);
  });

  test('Morgana and Oberon together need seven players', async () => {
    await start();
    const players = await lobby(7);
    const [owner] = players;
    const settings = () => owner.room.game.settings;
    owner.settings({ morganaEnabled: true, oberonEnabled: true });
    await owner.until(() => settings().morganaEnabled && settings().oberonEnabled, 'both');

    owner.remove(players[6].id);
    await owner.until(() => owner.players.length == 6, 'removal');
    expect(settings()).toMatchObject({ morganaEnabled: true, oberonEnabled: false });

    owner.settings({ oberonEnabled: true });
    await owner.settled();
    expect(settings().oberonEnabled).toBe(false);
    owner.settings({ morganaEnabled: false });
    owner.settings({ oberonEnabled: true });
    await owner.until(() => settings().oberonEnabled && !settings().morganaEnabled, 'Oberon instead');
  });

  test('a second tab keeps the seat connected', async () => {
    await start();
    const [first, second] = await lobby(2);
    const tab = connect(first.roomId);
    tab.token = first.token;
    await tab.message('seated');
    first.close();
    await new Promise(resolve => setTimeout(resolve, 80));
    await second.settled();
    expect(second.players.length).toBe(2);
    expect(second.room.disconnectedPlayerIds).toStrictEqual([]);
  });

  describe('another device', () => {
    const request = (c) => c.room.seatRequests[0];
    const answer = (c, allow, id = request(c).id) => c.socket.emit('seat-answered', { requestId: id, allow });

    // A running game with one player missing and a visitor asking for the seat.
    async function requested(options) {
      await start(options);
      const [gone, ...rest] = await started();
      gone.close();
      await all(rest, c => c.until(() => c.room.disconnectedPlayerIds.length == 1, 'drop'));
      const phone = await ask(gone);
      await all(rest, c => c.until(() => c.room.seatRequests.length == 1, 'request'));
      return { gone, rest, phone };
    }

    async function ask(gone) {
      const phone = connect(gone.roomId);
      await phone.message('room-updated');
      phone.socket.emit('seat-requested', { roomId: gone.roomId, playerId: gone.id });
      return phone;
    }

    test('gets the seat once enough others allow it', async () => {
      const { gone, rest, phone } = await requested();
      expect(phone.room.absentPlayers).toStrictEqual([{ id: gone.id, name: 'User0' }]);
      expect(request(rest[0])).toMatchObject({ playerId: gone.id, approvedIds: [], needed: 3 });

      answer(rest[0], true);
      answer(rest[0], true); // one player counts once
      answer(rest[1], true);
      await all(rest.slice(0, 2), c => c.settled());
      expect(request(rest[0]).approvedIds.length).toBe(2);
      expect(phone.received('seated').length).toBe(0);

      answer(rest[2], true);
      await phone.message('player-assigned');
      expect(phone.id).toBe(gone.id);
      expect(phone.me.role).toBe(gone.me.role);
      expect(phone.token).not.toBe(gone.token);
      await rest[0].until(() => rest[0].room.disconnectedPlayerIds.length == 0 && !request(rest[0]), 'return');
    });

    test('a cheater cannot allow it alone, not even with a second tab', async () => {
      const { rest, phone } = await requested();
      const tab = connect(rest[0].roomId);
      tab.token = rest[0].token;
      await tab.message('room-updated');
      answer(rest[0], true);
      answer(tab, true);
      phone.socket.emit('seat-answered', { requestId: request(rest[0]).id, allow: true });
      await all([rest[0], tab, phone], c => c.settled());
      expect(request(rest[0]).approvedIds).toStrictEqual([rest[0].id]);
      expect(phone.received('seated').length).toBe(0);
    });

    test('always needs three, even if hardly anyone is connected', async () => {
      const { rest } = await requested();
      rest[2].close();
      rest[3].close();
      await rest[0].until(() => rest[0].room.disconnectedPlayerIds.length == 3, 'drops');
      expect(request(rest[0]).needed).toBe(3);
    });

    test('one player can deny it, and old answers do not count for a new request', async () => {
      const { gone, rest, phone } = await requested();
      const old = request(rest[0]).id;
      answer(rest[0], true);
      answer(rest[1], false);
      await phone.message('seat-refused');
      expect(phone.received('seat-refused')).toStrictEqual([{ reason: 'denied' }]);

      await ask(gone);
      await all(rest, c => c.until(() => request(c) && request(c).id != old, 'new request'));
      rest.forEach(c => answer(c, true, old));
      await all(rest, c => c.settled());
      expect(request(rest[0]).approvedIds).toStrictEqual([]);
    });

    test('only one request per seat, which ends when the visitor leaves', async () => {
      const { gone, rest, phone } = await requested();
      const second = await ask(gone);
      await second.message('seat-refused');
      expect(second.received('seat-refused')).toStrictEqual([{ reason: 'busy' }]);
      phone.close();
      await rest[0].until(() => !request(rest[0]), 'end');
    });

    test('ends when the player returns, after a while, and with the game', async () => {
      const { gone, rest, phone } = await requested();
      const back = connect(gone.roomId);
      back.token = gone.token;
      await back.message('seated');
      await phone.message('seat-refused');
      expect(phone.received('seat-refused')).toStrictEqual([{ reason: 'returned' }]);

      back.close();
      await rest[0].until(() => rest[0].room.disconnectedPlayerIds.length == 1, 'drop');
      const again = await ask(gone);
      await again.message('seat-pending');
      rest[0].endGame();
      await again.message('seat-refused');
      expect(again.received('seat-refused')).toStrictEqual([{ reason: 'ended' }]);
      await app.close();

      const later = await requested({ requestMs: 100 });
      await later.phone.message('seat-refused');
      expect(later.phone.received('seat-refused')).toStrictEqual([{ reason: 'timeout' }]);
      await later.rest[0].until(() => !request(later.rest[0]), 'end');
    });
  });

  test('a game survives a restart of the server', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icarus-'));
    try {
      const dbPath = path.join(dir, 'test.db');
      await start({ dbPath });
      const before = await started();
      await playQuest(before, { sabotage: true });
      await app.close();

      await start({ dbPath });
      const after = before.map(c => {
        const client = connect(c.roomId);
        client.token = c.token;
        return client;
      });
      await all(after, c => c.until(() => c.me && c.room?.disconnectedPlayerIds.length == 0, 'everyone back'));
      expect(after.map(c => c.me.role)).toStrictEqual(before.map(c => c.me.role));
      expect(after[0].room.game.questLogs[0].result).toBe('FAIL');

      organiser(after).ready();
      await all(after, c => c.state('QUEST_PROPOSING'));
      await playQuest(after, { sabotage: false });
    } finally {
      clients.forEach(c => c.close());
      await app.close();
      fs.rmSync(dir, { recursive: true });
      await start(); // for afterEach
    }
  });
});

describe('what is not allowed', () => {
  beforeEach(() => start());

  test('knowing a player id does not give access to their seat', async () => {
    const [first] = await started();
    const thief = connect(first.roomId);
    thief.token = first.id;
    await thief.message('unseated');
    thief.socket.emit('seat-requested', { roomId: first.roomId, playerId: first.id }); // not missing
    await thief.settled();
    expect(first.room.seatRequests).toStrictEqual([]);
    expect(thief.received('player-assigned').length).toBe(0);
  });

  test('acting out of turn', async () => {
    const players = await started();
    const leader = organiser(players);
    const other = players.find(c => c != leader);

    other.quest({ playerIdToPropose: other.id });
    other.quest({ merlinIdToPropose: other.id });
    other.approve(true);
    other.succeed(false);
    leader.ready(); // without a team
    leader.settings({ oberonEnabled: true });
    await all([other, leader], c => c.settled());
    expect(leader.room.game.currentQuest.proposedPlayerIds).toStrictEqual([]);
    expect(leader.room.game.settings.oberonEnabled).toBe(false);
    expect(leader.me.ready).toBe(false);
    expect(other.me.vote).toBe('');

    // Only those who have to act are waited for, and nobody else can go on.
    expect(leader.room.game.waitingFor).toStrictEqual([leader.id]);
    other.ready();
    await other.settled();
    expect(other.me.ready).toBe(false);

    // A team cannot be larger than the quest allows.
    players.forEach(c => leader.quest({ playerIdToPropose: c.id }));
    await leader.settled();
    expect(leader.room.game.currentQuest.proposedPlayerIds.length).toBe(2);
  });

  test('ids that are not text', async () => {
    const players = await started();
    const leader = organiser(players);
    for (const id of [[players[0].id], [[players[0].id]], { toString: players[0].id }, 5, null, '']) {
      leader.quest({ playerIdToPropose: id });
      leader.quest({ playerIdToUnpropose: id });
      leader.quest({ merlinIdToPropose: id });
    }
    await leader.settled();
    expect(leader.room.game.currentQuest.proposedPlayerIds).toStrictEqual([]);
    await playQuest(players, { sabotage: false });
  });

  test('too many rooms or messages', async () => {
    await app.close();
    await start({ roomsPerHour: 2, messagesPer10s: 10 });
    const creator = connect();
    [1, 2, 3].forEach(() => creator.socket.emit('create-room', { type: 'avalon' }));
    await creator.message('create-failed');
    expect(creator.received('room-created').length).toBe(2);

    const flooder = connect();
    for (let i = 0; i < 20; i++) {
      flooder.socket.emit('get-room', { roomId: 'x' });
    }
    await new Promise(resolve => flooder.socket.on('disconnect', resolve));
    expect(flooder.received('room-missing').length).toBeLessThanOrEqual(10);
    await creator.settled(); // others are not affected
  });

  test('voting on a quest without being on it, or sabotaging as Good', async () => {
    const players = await started();
    const good = players.filter(c => c.me.team == 'GOOD');
    const evil = players.find(c => c.me.team == 'EVIL');
    await propose(players, good.slice(0, 2));
    await vote(players, true);
    await all(players, c => c.state('QUEST_STARTED'));
    evil.succeed(false);
    good[0].succeed(false);
    await all([evil, good[0]], c => c.settled());

    expect(evil.me.vote).toBe('');
    expect(good[0].me.vote).toBe('SUCCEED');
  });

  test('joining twice, a full room, a started game or an unknown room', async () => {
    const players = await lobby(10);
    players[0].socket.emit('player-joined', { roomId: players[0].roomId, name: 'again' });
    await players[0].settled();
    expect(players[0].players.length).toBe(10);

    const namesake = connect((await lobby(1))[0].roomId);
    await namesake.message('room-updated');
    namesake.socket.emit('player-joined', { roomId: namesake.roomId, name: ' USER0' });
    await namesake.message('join-failed');
    expect(namesake.received('join-failed')[0]).toStrictEqual({ reason: 'name' });

    const eleventh = connect(players[0].roomId);
    await eleventh.message('room-updated');
    eleventh.socket.emit('player-joined', { roomId: players[0].roomId, name: 'late' });
    await eleventh.message('join-failed');
    expect(eleventh.received('join-failed')[0]).toStrictEqual({ reason: 'full' });

    allReady(players);
    await players[0].until(() => players[0].room.game.closed, 'start');
    eleventh.socket.emit('player-joined', { roomId: players[0].roomId, name: 'late' });
    await eleventh.settled();
    expect(eleventh.received('seated').length).toBe(0);

    const lost = connect('unknown');
    await lost.message('room-missing');
  });

  test('nonsense does not disturb the server', async () => {
    const [client] = await lobby(1);
    for (const event of ['get-room', 'player-joined', 'seat-requested', 'seat-answered', 'player-updated', 'room-updated', 'player-removed', 'game-ended']) {
      for (const junk of [undefined, null, 1, 'x', [], { game: null }, { game: { currentQuest: 5 } }, { roomId: {} }, { roomId: 'x', name: {} }]) {
        client.socket.emit(event, junk);
      }
    }
    await client.settled();
    expect(client.socket.connected).toBe(true);
  });
});

test('answers the health check', async () => {
  await start();
  const res = await fetch(`http://localhost:${port}/healthz`);
  expect(res.status).toBe(200);
  expect(res.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  expect(res.headers.get('referrer-policy')).toBe('no-referrer');
});
