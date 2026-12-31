const Store = require('./Store');

test('returns null for unknown records', () => {
  expect(new Store().get('room', 'nope')).toBeNull();
});

test('keeps rooms and players with the same id apart', () => {
  const store = new Store();
  store.set('room', '1', '1', { a: 1 });
  store.set('player', '1', '1', { b: 2 });
  store.set('room', '1', '1', { a: 3 });

  expect(store.get('room', '1')).toStrictEqual({ a: 3 });
  expect(store.all('player')).toStrictEqual([{ b: 2 }]);
});

test('undoes a failed transaction', () => {
  const store = new Store();
  expect(() => store.transaction(() => {
    store.set('room', '1', '1', {});
    throw new Error('oops');
  })).toThrow('oops');

  expect(store.get('room', '1')).toBeNull();
});

test('purges rooms unused for 12 hours with their players', () => {
  const store = new Store();
  store.set('room', '1', '1', {});
  store.set('player', 'p', '1', {});

  store.purge(Date.now() + 11 * 3600 * 1000);
  expect(store.all('player').length).toBe(1);

  store.purge(Date.now() + 13 * 3600 * 1000);
  expect(store.get('room', '1')).toBeNull();
  expect(store.all('player').length).toBe(0);
});

test('purges rooms without players after one hour', () => {
  const store = new Store();
  store.set('room', 'empty', 'empty', { playerIds: [] });
  store.set('room', 'used', 'used', { playerIds: ['p'] });

  store.purge(Date.now() + 59 * 60 * 1000);
  expect(store.all('room').length).toBe(2);

  store.purge(Date.now() + 61 * 60 * 1000);
  expect(store.all('room')).toStrictEqual([{ playerIds: ['p'] }]);
});
