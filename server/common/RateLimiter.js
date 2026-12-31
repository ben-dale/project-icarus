/**
 * Allows a number of actions per key in a period of time. Kept in memory only.
 */
class RateLimiter {

  constructor(limit, periodMs) {
    this.limit = limit;
    this.periodMs = periodMs;
    this.counts = new Map();
    this.startedAt = 0;
  }

  allow(key = '', now = Date.now()) {
    if (now - this.startedAt >= this.periodMs) {
      this.startedAt = now;
      this.counts.clear();
    }
    const count = (this.counts.get(key) || 0) + 1;
    this.counts.set(key, count);
    return count <= this.limit;
  }

}

module.exports = RateLimiter;
