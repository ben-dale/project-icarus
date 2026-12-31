class Player {

  withReady(ready) {
    const copy = this.copy();
    copy.ready = ready;
    return copy;
  }

  save(store) {
    store.set('player', this.id, this.roomId, this);
    return this;
  }

}

module.exports = Player;
