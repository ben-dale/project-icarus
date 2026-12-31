const Store = require('../common/Store');

// An in-memory store with helpers for looking at the saved players.
class MockStore extends Store {

  playerCount() {
    return this.all('player').length;
  }

  players(predicate) {
    return this.all('player').filter(predicate);
  }

}

module.exports = MockStore;
