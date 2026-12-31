<template>
  <GameScreen>
    <template #top>
      <QuestTrack
        :quests="game.questLogs"
        :currentId="game.currentQuest.id"
        :disagreements="game.currentQuest.disagreements"
        :leaders="leaderNames"
      />
    </template>
    <template #notice><slot /></template>

    <Waiting
      v-if="game.state == 'QUEST_PROPOSING' && !playerIsOrganiser"
      title="Choosing a team"
      :lines="['There are up to five quests. The leader proposes a team, and the next player becomes the leader after every quest and every rejected team.', currentOrganiser.name + ' is the current leader and is choosing a team for Quest ' + game.currentQuest.id + '.']"
      :players="players"
      :leaderId="currentOrganiser.id"
      :waitingText="waitingText"
    />
    <PlayerSelection
      v-if="game.state == 'QUEST_PROPOSING' && playerIsOrganiser"
      title="Choose a team"
      :body="[
        'You are the leader and propose a team for Quest ' + game.currentQuest.id + '. Everyone then votes on your proposal. If it is rejected, the next player becomes the leader.',
        'Select ' + game.currentQuest.requiredPlayers + ' players to send on Quest ' + game.currentQuest.id + '.'
      ]"
      :players="players"
      :leaderId="currentOrganiser.id"
      :proposedPlayerIds="game.currentQuest.proposedPlayerIds"
      :requiredPlayers="game.currentQuest.requiredPlayers"
      :onPlayerSelected="(playerId) => $emit('propose-player-for-quest', playerId)"
      :onPlayerDeselected="(playerId) => $emit('unpropose-player-for-quest', playerId)"
      buttonText="Propose team"
      @confirm="$emit('player-ready')"
    />
    <QuestProposalVoteInput
      v-if="game.state == 'QUEST_PROPOSAL'"
      :organiser="currentOrganiser.name"
      :leaderId="currentOrganiser.id"
      :team="proposedTeam"
      :disagreements="game.currentQuest.disagreements"
      :vote="vote"
      :waitingText="waitingText"
      @player-approve-proposal="$emit('player-approve-proposal', $event)"
    />
    <QuestProposalVoteResult
      v-if="game.state == 'QUEST_PROPOSAL_RESULT'"
      :players="players"
      :proposalAccepted="game.currentQuest.proposalAccepted"
      :names="proposedQuestMemberNames"
      :canContinue="playerIsOrganiser"
      :waitingText="waitingText"
      @player-ready="$emit('player-ready')"
    />
    <Waiting
      v-if="game.state == 'QUEST_STARTED' && !game.currentQuest.proposedPlayerIds.includes(playerId)"
      title="On the quest"
      :lines="['The quest is underway!', 'The result will be revealed when everyone on the quest has made their choice.']"
      :players="proposedTeam"
      showReady
      :waitingText="waitingText"
    />
    <QuestOutcomeVoteInput
      v-if="game.state == 'QUEST_STARTED' && game.currentQuest.proposedPlayerIds.includes(playerId)"
      :team="proposedTeam"
      :isEvil="team == 'EVIL'"
      :sabotagesToFail="game.currentQuest.sabotagesToFail"
      :vote="vote"
      :waitingText="waitingText"
      @player-succeed-quest="$emit('player-succeed-quest', $event)"
    />
    <QuestResultReveal
      v-if="game.state == 'QUEST_RESULT_REVEAL'"
      :organiserName="currentOrganiser.name"
      :playerIsOrganiser="playerIsOrganiser"
      :results="game.currentQuest.votes"
      :questResult="game.currentQuest.result"
      :sabotagesToFail="game.currentQuest.sabotagesToFail"
      :waitingText="waitingText"
      @player-ready="$emit('player-ready')"
      @reveal-quest-vote="$emit('reveal-quest-vote', $event)"
    />
    <PlayerSelection
      v-if="game.state == 'MERLIN_ID' && role == 'ASSASSIN'"
      title="Who is Merlin?"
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
    <Waiting
      v-if="game.state == 'MERLIN_ID' && role != 'ASSASSIN'"
      title="Who is Merlin?"
      :lines="[evilPlayers.map(p => p.name).join(', ') + ' are Evil and may now openly discuss who they believe Merlin is.', players.find(p => p.role == 'ASSASSIN').name + ' is the Assassin and chooses one player. If that player is Merlin, Evil wins. The result is shown right after.']"
      :players="evilPlayers"
      :waitingText="waitingText"
    />
    <Outcome
      v-if="game.state == 'GAME_OVER'"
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

    <template v-if="game.state != 'GAME_OVER'" #left>
      <RolePeek :team="team" :role="role" :settings="game.settings" :metadata="metadata" :players="players" />
    </template>
    <template v-if="game.settings.questLogEnabled" #right>
      <button
        type="button"
        class="flex min-h-12 w-full flex-col items-center justify-center text-xs text-muted"
        @click="historyOpen = true"
      >
        <GameIcon name="scroll" class="text-gold" />
        History
      </button>
      <BottomSheet title="Vote history" :open="historyOpen" @close="historyOpen = false">
        <VoteHistory :proposals="game.proposals" :players="players" />
      </BottomSheet>
    </template>
  </GameScreen>
</template>

<script>
import VoteHistory from "@/components/avalon/VoteHistory.vue";
import RolePeek from "@/components/avalon/RolePeek.vue";
import QuestResultReveal from "@/components/avalon/QuestResultReveal.vue";
import QuestProposalVoteInput from "@/components/avalon/QuestProposalVoteInput.vue";
import QuestOutcomeVoteInput from "@/components/avalon/QuestOutcomeVoteInput.vue";
import Outcome from "@/components/avalon/Outcome.vue";
import QuestProposalVoteResult from "@/components/avalon/QuestProposalVoteResult.vue";
import Waiting from "@/components/common/Waiting.vue";
import PlayerSelection from "@/components/common/PlayerSelection.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import QuestTrack from "@/components/ui/QuestTrack.vue";
import { joinNames, namesOf } from "@/names";

// The default slot is for notices below the top strip.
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
  name: "Game",
  components: {
    BottomSheet,
    GameIcon,
    GameScreen,
    QuestTrack,
    VoteHistory,
    RolePeek,
    QuestResultReveal,
    QuestProposalVoteInput,
    QuestOutcomeVoteInput,
    Outcome,
    QuestProposalVoteResult,
    Waiting,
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
  data() {
    return { historyOpen: false };
  },
  watch: {
    // Every step starts at the top.
    "game.state"() {
      document.documentElement.scrollTop = 0;
    }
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
    proposedTeam: function() {
      return this.game.currentQuest.proposedPlayerIds.map(this.getPlayerById).filter(p => p);
    },
    evilPlayers: function() {
      return this.players.filter(p => p.team == "EVIL");
    },
    // The current and the next leader. Leaders take turns in the order of the
    // players. Nobody leads once the quests are over.
    leaderNames: function() {
      const index = this.players.findIndex(p => p.id == this.game.currentQuest.organiserId);
      if (index < 0 || ["MERLIN_ID", "GAME_OVER"].includes(this.game.state)) {
        return undefined;
      }
      return [this.players[index].name, this.players[(index + 1) % this.players.length].name];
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
