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
      :lines="[
        `${currentOrganiser.name} leads ${Quest} ${game.currentQuest.id} and is choosing ${game.currentQuest.requiredPlayers} players.`,
        'Say who you trust, and who you don\'t.'
      ]"
      :players="players"
      :leaderId="currentOrganiser.id"
      :waitingText="waitingText"
    />
    <PlayerSelection
      v-if="game.state == 'QUEST_PROPOSING' && playerIsOrganiser"
      title="Choose a team"
      :body="[
        `You lead ${Quest} ${game.currentQuest.id}. Talk it over, then select ${game.currentQuest.requiredPlayers} players.`,
        'Everyone votes on your team. If it is rejected, the next player leads.'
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
      :title="`On the ${words.quest}`"
      :lines="[`The team is choosing in secret. ${currentOrganiser.name} then reveals the votes one by one.`]"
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
        'Good completed three quests, but Evil can still win. Discuss openly with the other Evil players.',
        'Choose who you think is Merlin.'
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
      :lines="[
        `${joinNames(evilPlayers.map(p => p.name))} are Evil and may now openly discuss who Merlin is.`,
        `${assassinName} is the Assassin and chooses. If it is Merlin, Evil wins.`,
        'Good players: don\'t give Merlin away.'
      ]"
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
    <template #right>
      <GameMenu
        :roomId="roomId"
        :canEnd="isOwner && game.state != 'GAME_OVER'"
        :proposals="game.settings.questLogEnabled ? game.proposals : undefined"
        :players="players"
        @end-game="$emit('end-game')"
      />
    </template>
  </GameScreen>
</template>

<script>
import GameMenu from "@/components/avalon/GameMenu.vue";
import RolePeek from "@/components/avalon/RolePeek.vue";
import QuestResultReveal from "@/components/avalon/QuestResultReveal.vue";
import QuestProposalVoteInput from "@/components/avalon/QuestProposalVoteInput.vue";
import QuestOutcomeVoteInput from "@/components/avalon/QuestOutcomeVoteInput.vue";
import Outcome from "@/components/avalon/Outcome.vue";
import QuestProposalVoteResult from "@/components/avalon/QuestProposalVoteResult.vue";
import Waiting from "@/components/common/Waiting.vue";
import PlayerSelection from "@/components/common/PlayerSelection.vue";
import GameScreen from "@/components/ui/GameScreen.vue";
import QuestTrack from "@/components/ui/QuestTrack.vue";
import { joinNames, namesOf } from "@/names";
import { capitalized, injectWords } from "@/games";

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
  inject: injectWords,
  components: {
    GameScreen,
    QuestTrack,
    GameMenu,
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
    roomId: String,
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
  watch: {
    // Every step starts at the top.
    "game.state"() {
      document.documentElement.scrollTop = 0;
    }
  },
  computed: {
    Quest: function() {
      return capitalized(this.words.quest);
    },
    playerIsOrganiser: function() {
      return this.playerId == this.game.currentQuest.organiserId;
    },
    currentOrganiser: function() {
      // Missing for a moment when they are dropped on the way to the lobby.
      return this.getPlayerById(this.game.currentQuest.organiserId) || { id: "", name: "" };
    },
    assassinName: function() {
      return this.players.find(p => p.role == "ASSASSIN")?.name;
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
      return this.goodCompletedQuests && this.game.type != "resistance" ? this.proposedQuestMemberNames[0] : undefined;
    },
    outcome: function() {
      if (this.game.result == "GOOD") {
        const reason = this.game.type == "resistance"
          ? "Three missions have succeeded."
          : "The Assassin was not able to identify Merlin.";
        return `${reason} ${this.words.goodWon}`;
      }
      let reason = `Three ${this.words.quest}s have failed.`;
      if (this.goodCompletedQuests) {
        reason = "The Assassin identified Merlin.";
      } else if (this.game.currentQuest.disagreements >= 5) {
        reason = "Five teams in a row were rejected.";
      }
      return `${reason} ${this.words.evilWon}`;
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
    joinNames,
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
