const AllPlayers = require('./AllPlayers');
const AvalonPlayer = require('../../avalon/models/AvalonPlayer');
const MockStore = require('../../mocks/MockStore');

test('returns false when all players are not ready', () => {
  let players = [new AvalonPlayer().init('111', 'Ben').withReady(false)];

  expect(new AllPlayers().init(players).areReady()).toBe(false);
});

test('returns true when all players are ready', () => {
  let players = [new AvalonPlayer().init('111', 'Ben').withReady(true)];

  expect(new AllPlayers().init(players).areReady()).toBe(true);
});

test('resets all player statuses', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withReady(true);

  const allPlayers = new AllPlayers().init([player]).resetReadyStatuses();

  expect(allPlayers.players[0].ready).toBe(false);
});

test('shuffles all players', () => {
  const player1 = new AvalonPlayer().init('111', 'Ben', '5t6y');
  const player2 = new AvalonPlayer().init('222', 'Sam', '5t6y');
  const allPlayers = new AllPlayers().init([player1, player2]).shuffle();

  expect(allPlayers.players.length).toBe(2)
});

test('returns a random player id', () => {
  const player1 = new AvalonPlayer().init('111', 'Ben', '5t6y');
  const allPlayers = new AllPlayers().init([player1]);

  expect(allPlayers.selectPlayerAtRandom().id).toBe('111')
});

test('saves and loads players in order', () => {
  const store = new MockStore();
  new AllPlayers().init([new AvalonPlayer().init('222', 'Sam', 'r'), new AvalonPlayer().init('111', 'Ben', 'r')]).save(store);

  expect(new AllPlayers().load(store, ['222', '111']).players.map(p => p.name)).toStrictEqual(['Sam', 'Ben']);
});
