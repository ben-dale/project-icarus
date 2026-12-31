<template>
  <div class="card bg-dark border border-primary text-light text-center">
    <div class="card-body px-2 py-3">
      <div class="d-flex">
        <div v-for="quest in game.questLogs" :key="quest.id" class="board-quest px-1">
          <div :class="['py-2 border', questClass(quest)]">
            <div>Quest {{quest.id}}</div>
            <div class="h4 mb-0">{{quest.requiredPlayers}}</div>
            <div>{{questText(quest)}}</div>
          </div>
        </div>
      </div>
      <p v-if="hardQuest" class="mt-2 mb-0">* Quest {{hardQuest.id}} only fails with two Sabotages.</p>
      <p v-if="hasResults" class="mt-2 mb-0">✗ is the number of Sabotages.</p>
      <p class="mt-2 mb-0">Rejected teams in a row: {{game.currentQuest.disagreements}} of 5</p>
      <p v-if="leaderNames" class="mb-0">Leader: {{leaderNames[0]}}, then {{leaderNames[1]}}</p>
    </div>
  </div>
</template>

<script>
export default {
  name: "Board",
  props: {
    game: Object,
    players: Array
  },
  computed: {
    hasResults() {
      return this.game.questLogs.some(q => q.result != "");
    },
    hardQuest() {
      return this.game.questLogs.find(q => q.sabotagesToFail > 1);
    },
    // The current and the next leader. Leaders take turns in the order of the
    // players. Nobody leads once the quests are over.
    leaderNames() {
      const index = this.players.findIndex(p => p.id == this.game.currentQuest.organiserId);
      if (index < 0 || ["MERLIN_ID", "GAME_OVER"].includes(this.game.state)) {
        return null;
      }
      return [this.players[index].name, this.players[(index + 1) % this.players.length].name];
    }
  },
  methods: {
    questClass(quest) {
      if (quest.result == "SUCCEED") {
        return "bg-info border-info";
      }
      if (quest.result == "FAIL") {
        return "bg-danger border-danger";
      }
      return quest.id == this.game.currentQuest.id ? "border-light" : "border-primary";
    },
    questText(quest) {
      if (quest.result == "") {
        return quest.sabotagesToFail > 1 ? "players *" : "players";
      }
      return `${quest.sabotages} ✗`;
    }
  }
};
</script>

<style scoped>
.board-quest {
  flex: 1 1 0;
  min-width: 0;
  font-size: 0.8rem;
}
</style>
