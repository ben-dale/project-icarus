<template>
  <div class="col-12 col-md-8 offset-md-2 mobile-bottom-page-padding">
    <div class="row pb-2 pt-3">
      <div class="col-12">
        <div class="mb-2">
          <div class="card bg-dark border border-primary">
            <div class="card-body pb-1">
              <PlayerReadyBar :nameColSpan="2" :players="players" />
            </div>
          </div>
        </div>
      </div>
    </div>
    <Board class="mb-3" :game="game" :players="players" />
    <VoteHistory v-if="game.settings.questLogEnabled" class="mb-3" :proposals="game.proposals" :players="players" />
    <RolePeek
      v-if="game.state != 'GAME_OVER'"
      class="mb-3"
      :team="team"
      :role="role"
      :settings="game.settings"
      :metadata="metadata"
      :players="players"
    />
    <div v-if="game.state == 'QUEST_PROPOSING' && !playerIsOrganiser" class="row">
      <Waiting
        :lines="['There are up to five quests. The leader proposes a team, and the next player becomes the leader after every quest and every rejected team.', currentOrganiser.name + ' is the current leader and is choosing a team for Quest ' + game.currentQuest.id +  '.']"
        :waitingText="waitingText"
      />
    </div>
    <div v-if="game.state == 'QUEST_PROPOSING' && playerIsOrganiser" class="row">
      <PlayerSelection
        :body="[
          'You are the leader and propose a team for Quest ' + game.currentQuest.id + '. Everyone then votes on your proposal. If it is rejected, the next player becomes the leader.',
          'Select ' + game.currentQuest.requiredPlayers + ' players to send on Quest ' +game.currentQuest.id+'.'
        ]"
        :players="players"
        :proposedPlayerIds="game.currentQuest.proposedPlayerIds"
        :requiredPlayers="game.currentQuest.requiredPlayers"
        :onPlayerSelected="(playerId) => $emit('propose-player-for-quest', playerId)"
        :onPlayerDeselected="(playerId) => $emit('unpropose-player-for-quest', playerId)"
        buttonText="Propose team"
        @confirm="$emit('player-ready')"
      />
    </div>
    <div v-if="game.state == 'QUEST_PROPOSAL'" class="row">
      <QuestProposalVoteInput
        :organiser="currentOrganiser.name"
        :names="proposedQuestMemberNames"
        :disagreements="game.currentQuest.disagreements"
        :vote="vote"
        @player-approve-proposal="$emit('player-approve-proposal', $event)"
        :waitingText="waitingText"
      />
    </div>
    <div v-if="game.state == 'QUEST_PROPOSAL_RESULT'" class="row">
      <QuestProposalVoteResult
        :players="players"
        :proposalAccepted="game.currentQuest.proposalAccepted"
        :names="proposedQuestMemberNames"
        :canContinue="playerIsOrganiser"
        @player-ready="$emit('player-ready')"
        :waitingText="waitingText"
      />
    </div>

    <div
      class="row"
      v-if="game.state == 'QUEST_STARTED' && !game.currentQuest.proposedPlayerIds.includes(playerId)"
    >
      <Waiting
        :lines="['The quest is underway!', 'The result will be revealed when everyone on the quest has made their choice.']"
        :waitingText="waitingText"
      />
    </div>

    <div
      class="row"
      v-if="game.state == 'QUEST_STARTED' && game.currentQuest.proposedPlayerIds.includes(playerId)"
    >
      <QuestOutcomeVoteInput
        :names="proposedQuestPlayerNames"
        :isEvil="team == 'EVIL'"
        :sabotagesToFail="game.currentQuest.sabotagesToFail"
        :vote="vote"
        @player-succeed-quest="$emit('player-succeed-quest', $event)"
        :waitingText="waitingText"
      />
    </div>

    <div v-if="game.state == 'QUEST_RESULT_REVEAL'" class="row mb-3">
      <QuestResultReveal
        :organiserName="currentOrganiser.name"
        :playerIsOrganiser="playerIsOrganiser"
        :results="game.currentQuest.votes"
        :questResult="game.currentQuest.result"
        :sabotagesToFail="game.currentQuest.sabotagesToFail"
        @player-ready="$emit('player-ready')"
        @reveal-quest-vote="$emit('reveal-quest-vote', $event)"
        :waitingText="waitingText"
      />
    </div>

    <div v-if="game.state == 'MERLIN_ID' && role == 'ASSASSIN'" class="row">
      <PlayerSelection
        :body="[
          'Good has completed three quests. The Evil players have been revealed to everyone and may now openly discuss who Merlin is.',
          'Choose who you believe Merlin is. If you are right, Evil wins.'
        ]"
        :players="players.filter(p => p.team === 'GOOD')"
        :proposedPlayerIds="game.currentQuest.proposedPlayerIds"
        :requiredPlayers="1"
        :onPlayerSelected="(playerId) => $emit('select-merlin-for-id', playerId)"
        :onPlayerDeselected="(playerId) => $emit('unselect-merlin-for-id', playerId)"
        buttonText="Confirm"
        @confirm="$emit('player-ready')"
      />
    </div>
    <div v-if="game.state == 'MERLIN_ID' && role != 'ASSASSIN'" class="row">
      <Waiting
        :lines="[players.filter(p => p.team == 'EVIL').map(p => p.name).join(', ') + ' are Evil and may now openly discuss who they believe Merlin is.', players.find(p => p.role == 'ASSASSIN').name + ' is the Assassin and chooses one player. If that player is Merlin, Evil wins. The result is shown right after.']"
        :waitingText="waitingText"
      />
    </div>

    <div v-if="game.state == 'GAME_OVER'" class="row">
      <Outcome
        :winner="game.result"
        :outcome="outcome"
        :chosenName="assassinsChoice"
        :players="players"
        :isOwner="isOwner"
        :isPlayerReady="isPlayerReady"
        :waitingText="waitingText"
        @player-ready="$emit('player-ready')"
        @end-game="$emit('end-game')"
      />
    </div>
  </div>
</template>

<script>
import Board from "@/components/avalon/Board.vue";
import VoteHistory from "@/components/avalon/VoteHistory.vue";
import RolePeek from "@/components/avalon/RolePeek.vue";
import QuestResultReveal from "@/components/avalon/QuestResultReveal.vue";
import QuestProposalVoteInput from "@/components/avalon/QuestProposalVoteInput.vue";
import QuestOutcomeVoteInput from "@/components/avalon/QuestOutcomeVoteInput.vue";
import Outcome from "@/components/avalon/Outcome.vue";
import QuestProposalVoteResult from "@/components/avalon/QuestProposalVoteResult.vue";
import PlayerReadyBar from "@/components/common/PlayerReadyBar.vue";
import Waiting from "@/components/common/Waiting.vue";
import PlayerSelection from "@/components/common/PlayerSelection.vue";
import { joinNames, namesOf } from "@/names";

export default {
  emits: [
    "player-ready",
    "end-game",
    "player-approve-proposal",
    "player-succeed-quest",
    "reveal-quest-vote",
    "propose-player-for-quest",
    "unpropose-player-for-quest",
    "select-merlin-for-id",
    "unselect-merlin-for-id"
  ],
  components: {
    Board,
    VoteHistory,
    RolePeek,
    QuestResultReveal,
    QuestProposalVoteInput,
    QuestOutcomeVoteInput,
    Outcome,
    QuestProposalVoteResult,
    Waiting,
    PlayerReadyBar,
    PlayerSelection
  },
  props: {
    game: Object,
    players: Array,
    playerId: String,
    team: String,
    role: String,
    vote: String,
    metadata: Array,
    isOwner: Boolean,
    isPlayerReady: Boolean
  },
  computed: {
    playerIsOrganiser: function() {
      return this.playerId == this.game.currentQuest.organiserId;
    },
    currentOrganiser: function() {
      return this.players.find(o => o.id == this.game.currentQuest.organiserId);
    },
    waitingText: function() {
      const names = namesOf(this.players, this.game.waitingFor);
      return names.length > 0 ? `Waiting for ${joinNames(names)}.` : "";
    },
    goodCompletedQuests: function() {
      return this.game.questLogs.filter(log => log.result == "SUCCEED").length >= 3;
    },
    // Only if the game got as far as the Assassin's guess.
    assassinsChoice: function() {
      return this.goodCompletedQuests ? this.proposedQuestMemberNames[0] : undefined;
    },
    outcome: function() {
      if (this.game.result == "GOOD") {
        return "The Assassin was not able to identify Merlin. Good has taken the win!";
      }
      let reason = "Three quests have failed.";
      if (this.goodCompletedQuests) {
        reason = "The Assassin identified Merlin.";
      } else if (this.game.currentQuest.disagreements >= 5) {
        reason = "Five teams in a row were rejected.";
      }
      return `${reason} Evil has taken the win!`;
    },
    proposedQuestPlayerNames: function() {
      let names = [];
      for (let i = 0; i < this.game.currentQuest.proposedPlayerIds.length; i++) {
        names.push(
          this.getPlayerNameById(this.game.currentQuest.proposedPlayerIds[i])
        );
      }
      return names;
    },
    proposedQuestMemberNames: function() {
      return this.game.currentQuest.proposedPlayerIds.map(id =>
        this.getPlayerNameById(id)
      );
    }
  },
  methods: {
    getPlayerById: function(id) {
      return this.players.find(o => o.id == id);
    },
    getPlayerNameById: function(id) {
      let player = this.players.find(o => o.id == id);
      return player && player.name ? player.name : "";
    }
  }
};
</script>
