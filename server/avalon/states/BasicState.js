class BasicState {
  constructor(avalon, screen, state) {
    this.avalon = avalon;
    this.avalon.screen = screen;
    this.avalon.state = state;
  }

  withResult(result) {
    this.avalon.result = result;
    return this;
  }

  resetPlayers(store, allPlayers) {
    allPlayers.resetReadyStatuses().resetVotes().save(store);
  }
}

module.exports = BasicState;
