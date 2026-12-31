<template>
  <div>
    <ol class="flex justify-between gap-1">
      <li v-for="quest in quests" :key="quest.id" class="flex flex-1 flex-col items-center gap-1">
        <span
          :class="['relative grid size-12 place-items-center rounded-full border-2', look(quest)]"
        >
          <GameIcon v-if="quest.result" :name="quest.result == 'SUCCEED' ? words.goodIcon : 'dagger'" class="size-7!" />
          <span v-else class="text-lg font-semibold">{{quest.requiredPlayers}}</span>
          <span
            v-if="quest.sabotagesToFail > 1"
            class="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-ivory text-xs font-bold text-night"
          >2</span>
        </span>
        <span class="text-[0.6875rem] whitespace-nowrap text-muted" aria-hidden="true">{{caption(quest)}}</span>
        <span class="sr-only">{{description(quest)}}</span>
      </li>
    </ol>
    <div class="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted">
      <span v-if="leaders">Leader: {{leaders[0]}}, then {{leaders[1]}}</span>
      <span>Rejected teams in a row: {{disagreements}} of 5</span>
      <span class="flex gap-1" aria-hidden="true">
        <span
          v-for="i in 5"
          :key="i"
          :class="['size-2.5 rounded-full border', (i <= disagreements ? 'border-ivory bg-ivory' : 'border-line')]"
        ></span>
      </span>
    </div>
    <p v-if="currentIsHard" class="mt-1 text-center text-xs">{{Quest}} {{currentId}} only fails with two Sabotages.</p>
  </div>
</template>

<script>
import GameIcon from "./GameIcon.vue";
import { capitalized, injectWords } from "@/games";

export default {
  name: "QuestTrack",
  inject: injectWords,
  components: { GameIcon },
  props: {
    quests: Array,
    currentId: Number,
    disagreements: Number,
    leaders: Array // names of the current and the next leader, if there is one
  },
  computed: {
    Quest() {
      return capitalized(this.words.quest);
    },
    currentIsHard() {
      return this.quests.some(q => q.id == this.currentId && !q.result && q.sabotagesToFail > 1);
    }
  },
  methods: {
    look(quest) {
      switch (quest.result) {
        case "SUCCEED":
          return "border-good bg-good";
        case "FAIL":
          return "border-evil bg-evil";
        default:
          return quest.id == this.currentId ? "border-ivory bg-raised" : "border-line text-muted";
      }
    },
    caption(quest) {
      if (!quest.result) {
        return `${this.Quest} ${quest.id}`;
      }
      return quest.sabotages == 0 ? "Success" : `${quest.sabotages} Sabotage${quest.sabotages == 1 ? "" : "s"}`;
    },
    description(quest) {
      const parts = [`${this.Quest} ${quest.id}, ${quest.requiredPlayers} players`];
      if (quest.result) {
        parts.push(`${quest.result == "SUCCEED" ? "succeeded" : "failed"} with ${quest.sabotages} Sabotage${quest.sabotages == 1 ? "" : "s"}`);
      }
      if (quest.sabotagesToFail > 1) {
        parts.push("only fails with two Sabotages");
      }
      return parts.join(", ");
    }
  }
};
</script>
