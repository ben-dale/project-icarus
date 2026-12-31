const AvalonPlayer = require('./AvalonPlayer');
const MockStore = require('../../mocks/MockStore');

test('init creates new player', () => {
  const player = new AvalonPlayer().init('2930e', 'ben', '5t6y');

  expect(player.id).toBe('2930e');
  expect(player.name).toBe('Ben');
  expect(player.vote).toBe('');
  expect(player.ready).toBe(false);
});

test('sets team', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withTeam('GOOD');
  expect(player.team).toBe('GOOD')
});

test('sets vote to proposal approved value', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withProposalApproved(true);

  expect(player.vote).toBe('APPROVE');
});

test('sets vote to proposal rejected value', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withProposalApproved(false);

  expect(player.vote).toBe('REJECT');
})

test('clears vote', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withProposalApproved(true).clearVote();

  expect(player.vote).toBe('');
});

test('sets vote to succeed quest for good player', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withTeam('GOOD').withSucceedQuest(true);

  expect(player.vote).toBe('SUCCEED');
});

test('sets vote to succeed quest for evil player', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withTeam('EVIL').withSucceedQuest(true);

  expect(player.vote).toBe('SUCCEED');
});

test('does not set vote to sabotage quest for good player', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withTeam('GOOD').withSucceedQuest(false);

  expect(player.vote).toBe('SUCCEED');
});

test('sets vote to sabotage quest for evil player', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withTeam('EVIL').withSucceedQuest(false);

  expect(player.vote).toBe('SABOTAGE');
});

test('sets role', () => {
  const player = new AvalonPlayer().init('111', 'Ben', '5t6y').withRole('MERLIN');
  expect(player.role).toBe('MERLIN')
});

test('saves and loads a player with their token', () => {
  const store = new MockStore();
  const player = new AvalonPlayer().init('playerId', 'Ben', '5t6y').withToken('secret');

  player.save(store);

  expect(new AvalonPlayer().load(store, 'playerId')).toStrictEqual(player);
  expect(new AvalonPlayer().load(store, 'unknown')).toBeNull();
});
