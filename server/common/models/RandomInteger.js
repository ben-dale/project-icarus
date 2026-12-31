const { randomInt } = require('node:crypto');

class RandomInteger {
  between(min, max) {
    return randomInt(min, max + 1);
  }
}

module.exports = RandomInteger;