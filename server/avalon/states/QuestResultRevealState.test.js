const QuestResultReveal = require('./QuestResultRevealState');
const Avalon = require('../models/Avalon');
const AvalonPlayer = require('../models/AvalonPlayer');
const AllPlayers = require('../../common/models/AllPlayers');
const MockStore = require('../../mocks/MockStore');

test('start', () => {
  // Given
  const avalon = new Avalon().init();

  const roomId = 'roomId';
  const store = new MockStore();
  const players = [
    new AvalonPlayer().init('1', 'player1', roomId).withReady(true).withSucceedQuest(true),
    new AvalonPlayer().init('2', 'player2', roomId).withReady(true).withSucceedQuest(true),
    new AvalonPlayer().init('3', 'player3', roomId).withReady(true).withSucceedQuest(true),
    new AvalonPlayer().init('4', 'player4', roomId).withReady(true).withSucceedQuest(true),
    new AvalonPlayer().init('5', 'player5', roomId).withReady(true).withSucceedQuest(true)
  ];
  const allPlayers = new AllPlayers().init(players);

  // When
  new QuestResultReveal(avalon).start(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('QUEST_RESULT_REVEAL');
  expect(avalon.currentQuest.votes).toStrictEqual([
    { choice: 'SUCCEED', revealed: false },
    { choice: 'SUCCEED', revealed: false },
    { choice: 'SUCCEED', revealed: false },
    { choice: 'SUCCEED', revealed: false },
    { choice: 'SUCCEED', revealed: false }
  ])

  expect(store.playerCount()).toBe(5);
  expect(new AvalonPlayer().load(store, '1')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '2')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '3')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '4')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '5')).toMatchObject({ ready: false, vote: '' });
});

test('start with two sabotage votes', () => {
  // Given
  const avalon = new Avalon().init();

  const roomId = 'roomId';
  const store = new MockStore();
  const players = [
    new AvalonPlayer().init('1', 'player1', roomId).withReady(true).withTeam('EVIL').withSucceedQuest(false),
    new AvalonPlayer().init('2', 'player2', roomId).withReady(true).withTeam('EVIL').withSucceedQuest(false),
    new AvalonPlayer().init('3', 'player3', roomId).withReady(true).withSucceedQuest(true),
    new AvalonPlayer().init('4', 'player4', roomId).withReady(true).withSucceedQuest(true),
    new AvalonPlayer().init('5', 'player5', roomId).withReady(true).withSucceedQuest(true)
  ];
  const allPlayers = new AllPlayers().init(players);

  // When
  new QuestResultReveal(avalon).start(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('QUEST_RESULT_REVEAL');
  expect(avalon.currentQuest.votes.filter(v => v.choice == 'SABOTAGE').length).toBe(2);
  expect(avalon.currentQuest.votes.filter(v => v.choice == 'SUCCEED').length).toBe(3);

  expect(store.playerCount()).toBe(5);
  expect(new AvalonPlayer().load(store, '1')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '2')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '3')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '4')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '5')).toMatchObject({ ready: false, vote: '' });
});
