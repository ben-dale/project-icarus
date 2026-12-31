const BasicState = require('./BasicState');
const Avalon = require('../models/Avalon');
const AvalonPlayer = require('../../avalon/models/AvalonPlayer');
const AllPlayers = require('../../common/models/AllPlayers');
const MockStore = require('../../mocks/MockStore');

test('create BasicState, reset player statuses and emit', () => {
  // Given
  const avalon = new Avalon().init();
  const roomId = 'roomId';
  const allPlayers = new AllPlayers().init([
    new AvalonPlayer().init('1', 'player1', roomId),
    new AvalonPlayer().init('2', 'player2', roomId),
    new AvalonPlayer().init('3', 'player3', roomId),
    new AvalonPlayer().init('4', 'player4', roomId),
    new AvalonPlayer().init('5', 'player5', roomId),
  ]);
  const store = new MockStore();

  // When
  new BasicState(avalon, 'GAME', 'QUEST_PROPOSING').resetPlayers(store, allPlayers);

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('QUEST_PROPOSING');
  expect(store.playerCount()).toBe(5);
});

test('create BasicState with result', () => {
  // Given
  const avalon = new Avalon().init();

  // When
  new BasicState(avalon, 'GAME', 'GAME_OVER').withResult('EVIL');

  // Then
  expect(avalon.screen).toBe('GAME');
  expect(avalon.state).toBe('GAME_OVER');
  expect(avalon.result).toBe('EVIL');
});
