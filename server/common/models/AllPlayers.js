const { randomInt } = require('node:crypto');
const AvalonPlayer = require('../../avalon/models/AvalonPlayer');
const RandomInteger = require('./RandomInteger')

class AllPlayers {

  init(players) {
    this.players = players.map(p => p.copy());
    return this;
  }

  get(i) {
    return this.players[i];
  }

  set(i, player) {
    this.players[i] = player;
    return this;
  }

  filter(predicate) {
    return this.players.filter(predicate);
  }

  forEach(lambda) {
    this.players.forEach(lambda);
    return this;
  }

  areReady() {
    return this.players.filter(p => !p.ready).length == 0;
  }

  resetReadyStatuses() {
    let alteredPlayers = this.players.map(p => p.copy().withReady(false));
    return new AllPlayers().init(alteredPlayers);
  }

  resetVotes() {
    let alteredPlayers = this.players.map(p => p.copy().clearVote());
    return new AllPlayers().init(alteredPlayers);
  }

  save(store) {
    this.players.forEach(p => p.save(store));
    return this;
  }

  load(store, ids) {
    return new AllPlayers().init(ids.map(id => new AvalonPlayer().load(store, id)));
  }

  shuffle() {
    const copyOfPlayers = this.players.map(p => p.copy());
    for (let i = copyOfPlayers.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [copyOfPlayers[i], copyOfPlayers[j]] = [copyOfPlayers[j], copyOfPlayers[i]];
    }
    return new AllPlayers().init(copyOfPlayers);
  }

  count() {
    return this.players.length;
  }

  selectPlayerAtRandom() {
    return this.players[new RandomInteger().between(0, this.players.length - 1)];
  }
}

module.exports = AllPlayers;
