const RestartQuest = require('./RestartQuestState');
const QuestLog = require('../models/QuestLog');
const Avalon = require('../models/Avalon');
const AvalonPlayer = require('../models/AvalonPlayer');
const AllPlayers = require('../../common/models/AllPlayers');
const MockStore = require('../../mocks/MockStore');

test('start', () => {
  // Given
  const avalon = new Avalon().init();
  avalon.currentQuest = avalon.currentQuest.withOrganiserId('2').withRequiredPlayers(3);
  avalon.questLogs[0] = new QuestLog().init(1, 2);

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
  new RestartQuest(avalon).start(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('QUEST_PROPOSING');
  expect(avalon.currentQuest.organiserId).toBe('3');
  expect(avalon.currentQuest.disagreements).toBe(1);
  expect(avalon.currentQuest.proposalAccepted).toBe(false);
  expect(avalon.currentQuest.requiredPlayers).toBe(3);

  expect(store.playerCount()).toBe(5);
  expect(new AvalonPlayer().load(store, '1')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '2')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '3')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '4')).toMatchObject({ ready: false, vote: '' });
  expect(new AvalonPlayer().load(store, '5')).toMatchObject({ ready: false, vote: '' });
});

test('start with next organiser first player', () => {
  // Given
  const avalon = new Avalon().init();
  avalon.currentQuest = avalon.currentQuest.withOrganiserId('5').withRequiredPlayers(3);
  avalon.questLogs[0] = new QuestLog().init(1, 2);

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
  new RestartQuest(avalon).start(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('QUEST_PROPOSING');
  expect(avalon.currentQuest.organiserId).toBe('1');
});

test('start with game over status', () => {
  const avalon = new Avalon().init();
  avalon.questLogs[0] = new QuestLog().init(1, 2);
  avalon.currentQuest = avalon.currentQuest
    .withOrganiserId('5')
    .withRequiredPlayers(3)
    .withDisagreement()
    .withDisagreement()
    .withDisagreement()
    .withDisagreement()
    .withDisagreement();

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
  new RestartQuest(avalon).start(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('GAME_OVER');
  expect(avalon.result).toBe('EVIL');
});
