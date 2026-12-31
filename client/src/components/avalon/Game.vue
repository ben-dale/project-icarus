<template>
  <div class="col-12 col-md-8 offset-md-2">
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
    <div v-if="game.settings.questLogEnabled" class="row">
      <QuestLog
        :questLog="game.questLogs"
        :players="players"
        :disagreements="game.currentQuest.disagreements"
      />
    </div>
    <hr v-if="game.settings.questLogEnabled" class="border border-primary" />
    <div v-if="game.state == 'QUEST_PROPOSING' && !playerIsOrganiser" class="row">
      <Waiting
        :lines="['There are five quests to complete. Each quest has a nominated player that acts as the quest\'s leader.', currentOrganiser.name + ' is the current quest leader and is choosing a team for Quest ' + game.currentQuest.id +  '.']"
        :isPlayerReady="isPlayerReady"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
      />
    </div>
    <div v-if="game.state == 'QUEST_PROPOSING' && playerIsOrganiser" class="row">
      <PlayerSelection
        :body="[
          'There are five quests to complete. You are tasked with proposing a team for Quest ' +game.currentQuest.id+'. Your proposal will be put to a majority vote when everyone is ready.',
          'Select ' + game.currentQuest.requiredPlayers + ' players to send on Quest ' +game.currentQuest.id+'.'
        ]"
        :players="players"
        :proposedPlayerIds="game.currentQuest.proposedPlayerIds"
        :requiredPlayers="game.currentQuest.requiredPlayers"
        :isPlayerReady="isPlayerReady"
        :onPlayerSelected="(playerId) => $emit('propose-player-for-quest', playerId)"
        :onPlayerDeselected="(playerId) => $emit('unpropose-player-for-quest', playerId)"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
      />
    </div>
    <div v-if="game.state == 'QUEST_PROPOSAL'" class="row">
      <QuestProposalVoteInput
        :organiser="currentOrganiser.name"
        :names="proposedQuestMemberNames"
        :isPlayerReady="isPlayerReady"
        :vote="vote"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
        @player-approve-proposal="$emit('player-approve-proposal', $event)"
      />
    </div>
    <div v-if="game.state == 'QUEST_PROPOSAL_RESULT'" class="row">
      <QuestProposalVoteResult
        :players="players"
        :proposalAccepted="game.currentQuest.proposalAccepted"
        :isPlayerReady="isPlayerReady"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
      />
    </div>

    <div
      class="row"
      v-if="game.state == 'QUEST_STARTED' && !game.currentQuest.proposedPlayerIds.includes(playerId)"
    >
      <Waiting
        :lines="['The quest is underway!', 'The result of the quest will be revealed when the quest has been completed and everyone is ready.']"
        :isPlayerReady="isPlayerReady"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
      />
    </div>

    <div
      class="row"
      v-if="game.state == 'QUEST_STARTED' && game.currentQuest.proposedPlayerIds.includes(playerId)"
    >
      <QuestOutcomeVoteInput
        :names="proposedQuestPlayerNames"
        :isEvil="team == 'EVIL'"
        :isPlayerReady="isPlayerReady"
        :vote="vote"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
        @player-succeed-quest="$emit('player-succeed-quest', $event)"
      />
    </div>

    <div v-if="game.state == 'QUEST_RESULT_REVEAL'" class="row mb-3">
      <QuestResultReveal
        :organiserName="currentOrganiser.name"
        :playerIsOrganiser="playerIsOrganiser"
        :results="game.currentQuest.votes"
        :questResult="game.currentQuest.result"
        :isPlayerReady="isPlayerReady"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
        @reveal-quest-vote="$emit('reveal-quest-vote', $event)"
      />
    </div>

    <div v-if="game.state == 'MERLIN_ID' && role == 'ASSASSIN'" class="row">
      <PlayerSelection
        :body="[
          'Your identity has been revealed to all players. You may now discuss openly with your team members who you believe Merlin is.', 
          'If you manage to successfully identify Merlin you will steal the win.'
        ]"
        :players="players.filter(p => p.team === 'GOOD')"
        :proposedPlayerIds="game.currentQuest.proposedPlayerIds"
        :requiredPlayers="1"
        :isPlayerReady="isPlayerReady"
        :onPlayerSelected="(playerId) => $emit('select-merlin-for-id', playerId)"
        :onPlayerDeselected="(playerId) => $emit('unselect-merlin-for-id', playerId)"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
      />
    </div>
    <div v-if="game.state == 'MERLIN_ID' && role != 'ASSASSIN'" class="row">
      <Waiting
        :lines="[players.filter(p => p.team == 'EVIL').map(p => p.name).join(', ') + ' are in Evil and now may openly discuss who they believe Merlin is.', players.find(p => p.role == 'ASSASSIN').name + ' is the Assassin. Their choice will be visible when everyone is ready.']"
        :isPlayerReady="isPlayerReady"
        @player-ready="$emit('player-ready')"
        @player-not-ready="$emit('player-not-ready')"
      />
    </div>

    <div v-if="game.state == 'GAME_OVER' && game.result == 'EVIL'" class="row">
      <Outcome
        winner="EVIL"
        outcome="Evil has taken the win!"
        buttonText="Play Again"
        :isPlayerReady="isPlayerReady"
        @player-ready="$emit('player-ready')"
      />
    </div>
    <div v-if="game.state == 'GAME_OVER' && game.result == 'GOOD'" class="row">
      <Outcome
        winner="GOOD"
        outcome="The Assassin was not able to identify Merlin. Good has taken the win!"
        buttonText="Play Again"
        :isPlayerReady="isPlayerReady"
        @player-ready="$emit('player-ready')"
      />
    </div>
  </div>
</template>

<script>
import QuestLog from "@/components/avalon/QuestLog.vue";
import QuestResultReveal from "@/components/avalon/QuestResultReveal.vue";
import QuestProposalVoteInput from "@/components/avalon/QuestProposalVoteInput.vue";
import QuestOutcomeVoteInput from "@/components/avalon/QuestOutcomeVoteInput.vue";
import Outcome from "@/components/avalon/Outcome.vue";
import QuestProposalVoteResult from "@/components/avalon/QuestProposalVoteResult.vue";
import PlayerReadyBar from "@/components/common/PlayerReadyBar.vue";
import Waiting from "@/components/common/Waiting.vue";
import PlayerSelection from "@/components/common/PlayerSelection.vue";

export default {
  emits: [
    "player-ready",
    "player-not-ready",
    "player-approve-proposal",
    "player-succeed-quest",
    "reveal-quest-vote",
    "propose-player-for-quest",
    "unpropose-player-for-quest",
    "select-merlin-for-id",
    "unselect-merlin-for-id"
  ],
  components: {
    QuestLog,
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
    isPlayerReady: Boolean
  },
  computed: {
    playerIsOrganiser: function() {
      return this.playerId == this.game.currentQuest.organiserId;
    },
    currentOrganiser: function() {
      return this.players.find(o => o.id == this.game.currentQuest.organiserId);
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
