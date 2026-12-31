const { newRoomId } = require('./ids');

test('room ids are easy to read out and type', () => {
  const ids = Array.from({ length: 200 }, newRoomId);
  ids.forEach(id => expect(id).toMatch(/^[BCDFGHJKLMNPQRSTVWXZ]{6}$/));
  expect(new Set(ids).size).toBe(200);
});
