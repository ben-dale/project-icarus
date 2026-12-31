const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const createServer = require('./createServer');
const TestClient = require('./mocks/TestClient');

const REQUIRED = [2, 3, 2, 3, 3]; // team sizes with five players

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

async function newRoom() {
  const creator = connect();
  creator.socket.emit('init-avalon');
  await creator.message('avalon-created');
  creator.close();
  return creator.received('avalon-created')[0];
}

async function lobby(count = 5) {
  const roomId = await newRoom();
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
  const players = await lobby(options?.count);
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
  await leader.until(() => leader.room.game.currentQuest.proposedPlayerIds.length == team.length, 'team');
  allReady(players);
  await all(players, c => c.state('QUEST_PROPOSAL'));
}

async function vote(players, approve) {
  players.forEach(c => { c.approve(approve); c.ready(); });
  await all(players, c => c.state('QUEST_PROPOSAL_RESULT'));
  allReady(players);
}

// Plays one quest up to the point where all votes are revealed.
async function playQuest(players, { sabotage }) {
  const size = REQUIRED[players[0].room.game.currentQuest.id - 1];
  const evilFirst = [...players].sort((a, b) => a.me.team.localeCompare(b.me.team));
  const team = evilFirst.slice(0, size);
  await propose(players, team);
  await vote(players, true);
  await all(players, c => c.state('QUEST_STARTED'));
  team.forEach(c => c.succeed(!(sabotage && c.me.team == 'EVIL')));
  allReady(players);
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
    allReady(players);
    await all(players, c => c.state(i < 2 ? 'QUEST_PROPOSING' : 'MERLIN_ID'));
  }
}

async function assassinate(players, target) {
  withRole(players, 'ASSASSIN').quest({ merlinIdToPropose: target.id });
  allReady(players);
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
      allReady(players);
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

  test('never sends anyone a secret', async () => {
    const players = await started({ settings: { percivalEnabled: true, morganaEnabled: true } });
    await playQuest(players, { sabotage: true });
    allReady(players);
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

  test('a game waits for a dropped player and then goes on', async () => {
    await start();
    const players = await started();
    const [gone, ...rest] = players;
    gone.close();
    await all(rest, c => c.until(() => c.room.disconnectedPlayerIds.length == 1, 'drop'));

    // Nothing happens while the game is paused, however long it takes.
    rest.forEach(c => c.ready());
    await new Promise(resolve => setTimeout(resolve, 80));
    await rest[0].settled();
    expect(rest[0].players.length).toBe(5);
    expect(rest[0].players.some(p => p.ready)).toBe(false);

    const back = connect(gone.roomId);
    back.token = gone.token;
    await back.message('player-assigned');
    expect(back.me).toStrictEqual(gone.me);

    const again = [back, ...rest];
    await all(again, c => c.until(() => c.room?.disconnectedPlayerIds.length == 0, 'return'));
    await playQuest(again, { sabotage: false });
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

  test('another browser can take over with the code, once', async () => {
    await start();
    const [gone, ...rest] = await started();
    gone.close();
    await rest[0].until(() => rest[0].room.disconnectedPlayerIds.length == 1, 'drop');
    const code = rest[0].room.rejoinCodes[gone.id];

    const phone = connect(gone.roomId);
    await phone.message('room-updated');
    expect(phone.room).not.toHaveProperty('rejoinCodes');
    phone.socket.emit('player-rejoined', { roomId: gone.roomId, code: 'WRONG' });
    await phone.message('join-failed');
    phone.socket.emit('player-rejoined', { roomId: gone.roomId, code: code.toLowerCase() });
    await phone.message('seated');
    expect(phone.id).toBe(gone.id);
    expect(phone.token).not.toBe(gone.token);

    const thief = connect(gone.roomId);
    await thief.message('room-updated');
    thief.socket.emit('player-rejoined', { roomId: gone.roomId, code });
    await thief.message('join-failed');
    expect(thief.received('seated').length).toBe(0);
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

      allReady(after);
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
    thief.socket.emit('player-rejoined', { roomId: first.roomId, code: first.id });
    await thief.message('join-failed');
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

    // A team cannot be larger than the quest allows.
    players.forEach(c => leader.quest({ playerIdToPropose: c.id }));
    await leader.settled();
    expect(leader.room.game.currentQuest.proposedPlayerIds.length).toBe(2);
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
    for (const event of ['get-room', 'player-joined', 'player-rejoined', 'player-updated', 'room-updated']) {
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
});
