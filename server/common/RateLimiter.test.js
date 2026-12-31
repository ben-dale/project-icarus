const RateLimiter = require('./RateLimiter');

test('limits each key on its own and starts again after the period', () => {
  const limiter = new RateLimiter(2, 1000);
  expect([1, 2, 3].map(() => limiter.allow('a', 5000))).toStrictEqual([true, true, false]);
  expect(limiter.allow('b', 5500)).toBe(true);
  expect(limiter.allow('a', 5999)).toBe(false);
  expect(limiter.allow('a', 6000)).toBe(true);
});
