const AvalonRoom = require('./AvalonRoom');
const MockStore = require('../../mocks/MockStore');

test('disconnects owner and clears room owner', () => {
  const room = new AvalonRoom().init('111').addPlayerId('123');

  const result = room.disconnectPlayer('123');

  expect(result.playerIds).toStrictEqual([]);
  expect(result.ownerId).toBe('');
});

test('reconnects player', () => {
  const room = new AvalonRoom().init('111').addPlayerId('123').addPlayerId('456').disconnectActivePlayer('456', 'CODE');
  expect(room.playerIdForCode('CODE')).toBe('456');
  expect(room.playerIdForCode('OTHER')).toBeUndefined();

  const result = room.reconnectPlayer('456');

  expect(result.playerIds).toStrictEqual(['123', '456']);
  expect(result.disconnectedPlayerIds).toStrictEqual([]);
  expect(result.playerIdForCode('CODE')).toBeUndefined();
});

test('saves and loads a room', () => {
  const store = new MockStore();
  const room = new AvalonRoom().init('325t3').addPlayerId('1').disconnectActivePlayer('1', 'CODE');

  room.save(store);

  expect(new AvalonRoom().load(store, '325t3')).toStrictEqual(room);
  expect(new AvalonRoom().load(store, 'unknown')).toBeNull();
});
