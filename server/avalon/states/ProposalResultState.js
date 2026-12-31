class ProposalResult {
  constructor(avalon) {
    this.avalon = avalon;
  }

  start(store, allPlayers) {
    this.avalon.screen = 'GAME';
    this.avalon.state = 'QUEST_PROPOSAL_RESULT';

    const playersThatApproved = allPlayers.filter(p => p.vote == 'APPROVE').length;
    const playersThatRejected = allPlayers.filter(p => p.vote == 'REJECT').length;
    if (playersThatApproved > playersThatRejected) {
      this.avalon.currentQuest.proposalAccepted = true;
      const indexOfCurrentQuestLog = this.avalon.questLogs.map(ql => ql.id).indexOf(this.avalon.currentQuest.id);
      this.avalon.questLogs[indexOfCurrentQuestLog].playerIds = this.avalon.currentQuest.proposedPlayerIds.slice();
    }

    this.avalon.proposals.push({
      questId: this.avalon.currentQuest.id,
      leaderId: this.avalon.currentQuest.organiserId,
      playerIds: this.avalon.currentQuest.proposedPlayerIds.slice(),
      approvedIds: allPlayers.filter(p => p.vote == 'APPROVE').map(p => p.id),
      rejectedIds: allPlayers.filter(p => p.vote == 'REJECT').map(p => p.id),
      accepted: this.avalon.currentQuest.proposalAccepted
    });

    allPlayers.resetReadyStatuses().save(store);
  }
}

module.exports = ProposalResult;
