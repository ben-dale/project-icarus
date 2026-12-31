const Player = require('../../common/models/Player');

class AvalonPlayer extends Player {

  init(id, name, roomId) {
    this.id = id;
    this.name = name.charAt(0).toUpperCase() + name.slice(1);
    this.roomId = roomId;
    this.vote = '';
    this.ready = false;
    this.team = '';
    this.role = '';
    this.metadata = [];
    this.token = '';
    return this;
  }

  fromRawObject(obj) {
    this.id = obj.id;
    this.name = obj.name;
    this.roomId = obj.roomId;
    this.vote = obj.vote;
    this.ready = obj.ready;
    this.team = obj.team;
    this.role = obj.role;
    this.metadata = obj.metadata.slice();
    this.token = obj.token;
    return this;
  }

  copy() {
    const copy = new AvalonPlayer();
    copy.id = this.id;
    copy.name = this.name;
    copy.roomId = this.roomId;
    copy.vote = this.vote;
    copy.ready = this.ready;
    copy.team = this.team;
    copy.role = this.role;
    copy.metadata = this.metadata.slice();
    copy.token = this.token;
    return copy;
  }

  // Keeps the seat and forgets everything about the game.
  backToLobby() {
    return new AvalonPlayer().init(this.id, this.name, this.roomId).withToken(this.token);
  }

  clearVote() {
    const copy = this.copy();
    copy.vote = '';
    return copy;
  }

  withTeam(team) {
    const copy = this.copy();
    copy.team = team;
    return copy;
  }

  withRole(role) {
    const copy = this.copy();
    copy.role = role;
    return copy;
  }

  withProposalApproved(proposalApproved) {
    const copy = this.copy();
    copy.vote = proposalApproved ? 'APPROVE' : 'REJECT';
    return copy;
  }

  withSucceedQuest(succeedQuest) {
    const copy = this.copy();
    copy.vote = succeedQuest ? 'SUCCEED' : (copy.team == 'EVIL' ? 'SABOTAGE' : 'SUCCEED');
    return copy;
  }

  withMetadata(metadata) {
    const copy = this.copy();
    copy.metadata = metadata.slice();
    return copy;
  }

  withToken(token) {
    const copy = this.copy();
    copy.token = token;
    return copy;
  }

  // Returns the stored player, or null.
  load(store, id) {
    const obj = store.get('player', id);
    return obj ? new AvalonPlayer().fromRawObject(obj) : null;
  }

}

module.exports = AvalonPlayer;
