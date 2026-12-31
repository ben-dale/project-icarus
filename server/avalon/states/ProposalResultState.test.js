const ProposalResult = require('./ProposalResultState');
const QuestLog = require('../models/QuestLog');
const Avalon = require('../models/Avalon');
const AvalonPlayer = require('../../avalon/models/AvalonPlayer');
const AllPlayers = require('../../common/models/AllPlayers');
const MockStore = require('../../mocks/MockStore');

test('start with rejected proposal', () => {
  // Given
  const avalon = new Avalon().init();

  const roomId = 'roomId';
  const store = new MockStore();
  const players = [
    new AvalonPlayer().init('1', 'player1', roomId).withReady(true).withProposalApproved(false),
    new AvalonPlayer().init('2', 'player2', roomId).withReady(true).withProposalApproved(false),
    new AvalonPlayer().init('3', 'player3', roomId).withReady(true).withProposalApproved(false),
    new AvalonPlayer().init('4', 'player4', roomId).withReady(true).withProposalApproved(false),
    new AvalonPlayer().init('5', 'player5', roomId).withReady(true).withProposalApproved(false)
  ];
  const allPlayers = new AllPlayers().init(players);

  // When
  new ProposalResult(avalon).start(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('QUEST_PROPOSAL_RESULT');
  expect(avalon.currentQuest.proposalAccepted).toBe(false);

  expect(store.playerCount()).toBe(5);
  expect(new AvalonPlayer().load(store, '1').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '2').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '3').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '4').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '5').ready).toBe(false);
});

test('start with approved proposal', () => {
  // Given
  const avalon = new Avalon().init();
  avalon.questLogs[0] = new QuestLog().init(1, 2);
  avalon.currentQuest.proposedPlayerIds = ['4', '5'];

  const roomId = 'roomId';
  const store = new MockStore();
  const players = [
    new AvalonPlayer().init('1', 'player1', roomId).withReady(true).withProposalApproved(true),
    new AvalonPlayer().init('2', 'player2', roomId).withReady(true).withProposalApproved(true),
    new AvalonPlayer().init('3', 'player3', roomId).withReady(true).withProposalApproved(true),
    new AvalonPlayer().init('4', 'player4', roomId).withReady(true).withProposalApproved(false),
    new AvalonPlayer().init('5', 'player5', roomId).withReady(true).withProposalApproved(false)
  ];
  const allPlayers = new AllPlayers().init(players);

  // When
  new ProposalResult(avalon).start(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('QUEST_PROPOSAL_RESULT');
  expect(avalon.currentQuest.proposalAccepted).toBe(true);
  expect(avalon.questLogs[0].playerIds).toStrictEqual(['4', '5']);

  expect(store.playerCount()).toBe(5);

  expect(store.playerCount()).toBe(5);
  expect(new AvalonPlayer().load(store, '1').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '2').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '3').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '4').ready).toBe(false);
  expect(new AvalonPlayer().load(store, '5').ready).toBe(false);
});
