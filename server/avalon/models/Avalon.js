const CurrentQuest = require('./CurrentQuest');
const QuestLog = require('./QuestLog');
const Settings = require('./Settings');
const RoleRevealState = require('../states/RoleRevealState');
const QuestResultRevealState = require('../states/QuestResultRevealState');
const NextQuestState = require('../states/NextQuestState');
const RestartQuestState = require('../states/RestartQuestState');
const ProposalResultState = require('../states/ProposalResultState');
const BasicState = require('../states/BasicState');

const copyProposal = (proposal) => ({
  ...proposal,
  playerIds: proposal.playerIds.slice(),
  approvedIds: proposal.approvedIds.slice(),
  rejectedIds: proposal.rejectedIds.slice()
});

/**
 * A game of Avalon or of The Resistance, which is the same without special
 * roles and without a guess at the end.
 */
class Avalon {

  static TYPES = ['avalon', 'resistance'];

  fromRawObject(obj) {
    this.questLogs = obj.questLogs.map(ql => new QuestLog().fromRawObject(ql));
    this.proposals = (obj.proposals || []).map(copyProposal); // missing in older saved rooms
    this.settings = new Settings().fromRawObject(obj.settings);
    this.currentQuest = new CurrentQuest().fromRawObject(obj.currentQuest);
    this.screen = obj.screen;
    this.state = obj.state;
    this.closed = obj.closed;
    this.result = obj.result;
    this.type = obj.type || 'avalon'; // missing in older saved rooms
    return this;
  }

  copy() {
    const avalon = new Avalon();
    avalon.closed = this.closed;
    avalon.state = this.state;
    avalon.screen = this.screen;
    avalon.currentQuest = this.currentQuest.copy();
    avalon.settings = this.settings.copy();
    avalon.questLogs = this.questLogs.map(ql => ql.copy());
    avalon.proposals = this.proposals.map(copyProposal);
    avalon.result = this.result;
    avalon.type = this.type;
    return avalon;
  }

  init(type = 'avalon') {
    this.type = type;
    this.closed = false;
    this.screen = 'LOBBY';
    this.state = '';
    this.currentQuest = new CurrentQuest().init('');
    this.settings = new Settings().init();
    this.questLogs = [];
    this.proposals = [];
    this.result = '';
    return this;
  }

  // A new game that is still in the lobby, with the same settings.
  backToLobby() {
    const avalon = new Avalon().init(this.type);
    avalon.settings = this.settings.copy();
    return avalon;
  }

  // TODO remove mutation from this and have each block return new instance of Avalon
  next(store, allPlayers) {
    if ((this.screen == 'LOBBY' || (this.screen == 'GAME' && this.state == 'GAME_OVER'))) {
      return new RoleRevealState(this).start(store, allPlayers);
    } else if (this.screen == 'ROLE_REVEAL') {
      const copy = this.copy();
      new BasicState(copy, 'GAME', 'QUEST_PROPOSING').resetPlayers(store, allPlayers);
      return copy;
    } else if (this.screen == 'GAME' && this.state == 'QUEST_PROPOSING' && this.currentQuest.proposedPlayerIds.length == this.currentQuest.requiredPlayers) {
      const copy = this.copy();
      new BasicState(copy, 'GAME', 'QUEST_PROPOSAL').resetPlayers(store, allPlayers);
      return copy;
    } else if (this.screen == 'GAME' && this.state == 'QUEST_PROPOSAL') {
      const copy = this.copy();
      new ProposalResultState(copy).start(store, allPlayers);
      return copy;
    } else if (this.screen == 'GAME' && this.state == 'QUEST_PROPOSAL_RESULT' && this.currentQuest.proposalAccepted) {
      const copy = this.copy();
      new BasicState(copy, 'GAME', 'QUEST_STARTED').resetPlayers(store, allPlayers);
      return copy;
    } else if (this.screen == 'GAME' && this.state == 'QUEST_PROPOSAL_RESULT' && !this.currentQuest.proposalAccepted) {
      const copy = this.copy();
      new RestartQuestState(copy).start(store, allPlayers);
      return copy;
    } else if (this.screen == 'GAME' && this.state == 'QUEST_STARTED' && this.allPlayersHaveVotedOnQuestResult(allPlayers)) {
      const copy = this.copy();
      new QuestResultRevealState(copy).start(store, allPlayers);
      return copy;
    } else if (this.screen == 'GAME' && this.state == 'QUEST_RESULT_REVEAL' && this.allQuestVotesAreRevealed()) {
      const copy = this.copy();
      new NextQuestState(copy).start(store, allPlayers);
      return copy;
    } else if (this.screen == 'GAME' && this.state == 'MERLIN_ID' && this.currentQuest.proposedPlayerIds.length == 1) {
      const copy = this.copy();
      if (allPlayers.players.find(p => p.role == 'MERLIN' && p.id == this.currentQuest.proposedPlayerIds[0])) {
        new BasicState(copy, 'GAME', 'GAME_OVER').withResult('EVIL');
      } else {
        new BasicState(copy, 'GAME', 'GAME_OVER').withResult('GOOD');
      }
      allPlayers.resetReadyStatuses().save(store);
      return copy;
    }
    return this;
  }

  // Whether the current step needs something from this player.
  mustAct(player) {
    if (this.screen != 'GAME') {
      return true;
    }
    switch (this.state) {
      case 'QUEST_PROPOSING':
      case 'QUEST_PROPOSAL_RESULT':
      case 'QUEST_RESULT_REVEAL':
        return player.id == this.currentQuest.organiserId;
      case 'QUEST_STARTED':
        return this.currentQuest.hasProposedPlayerId(player.id);
      case 'MERLIN_ID':
        return player.role == 'ASSASSIN';
      default:
        return true;
    }
  }

  // The ids of the players who still have to act before the game moves on.
  waitingFor(allPlayers) {
    return allPlayers.filter(p => this.mustAct(p) && !p.ready).map(p => p.id);
  }

  // Whether a player has done what this step needs from them.
  canBeReady(player) {
    if (!this.mustAct(player)) {
      return false;
    }
    if (this.screen != 'GAME') {
      return true;
    }
    switch (this.state) {
      case 'QUEST_PROPOSING':
        return this.currentQuest.proposedPlayerIds.length == this.currentQuest.requiredPlayers;
      case 'QUEST_PROPOSAL':
      case 'QUEST_STARTED':
        return player.vote != '';
      case 'QUEST_RESULT_REVEAL':
        return this.allQuestVotesAreRevealed();
      case 'MERLIN_ID':
        return this.currentQuest.proposedPlayerIds.length == 1;
      default:
        return true;
    }
  }

  // Decisions are final while a player is marked as ready.
  isAwaiting(state, player) {
    return this.screen == 'GAME' && this.state == state && !player.ready;
  }

  canProposeTeam(player) {
    return this.isAwaiting('QUEST_PROPOSING', player) && player.id == this.currentQuest.organiserId;
  }

  // May be changed until the last vote is in.
  canVoteOnProposal() {
    return this.screen == 'GAME' && this.state == 'QUEST_PROPOSAL';
  }

  canVoteOnQuest(player) {
    return this.isAwaiting('QUEST_STARTED', player) && this.currentQuest.hasProposedPlayerId(player.id);
  }

  canRevealVotes(player) {
    return this.isAwaiting('QUEST_RESULT_REVEAL', player) && player.id == this.currentQuest.organiserId;
  }

  canChooseMerlin(player) {
    return this.isAwaiting('MERLIN_ID', player) && player.role == 'ASSASSIN';
  }

  revealVote(index) {
    const copy = this.copy();
    copy.currentQuest = copy.currentQuest.revealVote(index);
    if (copy.currentQuest.allVotesRevealed()) {
      copy.currentQuest = copy.currentQuest.withResult();
      const indexOfCurrentQuestLog = copy.questLogs.map(ql => ql.id).indexOf(copy.currentQuest.id);
      copy.questLogs[indexOfCurrentQuestLog].result = copy.currentQuest.result;
      copy.questLogs[indexOfCurrentQuestLog].sabotages = copy.currentQuest.votes.filter(v => v.choice == 'SABOTAGE').length;
    }
    return copy;
  }

  allQuestVotesAreRevealed() {
    return this.currentQuest.votes.filter(v => v.revealed).length == this.currentQuest.votes.length;
  }

  allPlayersHaveVotedOnQuestResult(allPlayers) {
    return allPlayers.players.filter(p => this.currentQuest.proposedPlayerIds.includes(p.id)).filter(p => p.vote != '').length == this.currentQuest.requiredPlayers
  }

}

module.exports = Avalon;
