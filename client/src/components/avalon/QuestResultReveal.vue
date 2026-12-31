<template>
  <section class="flex flex-1 flex-col gap-4">
    <StepHeading title="The result" :lines="lines" />
    <div class="grid grid-cols-2 gap-3">
      <template v-for="(result, index) in results" :key="index">
        <div
          v-if="result.revealed"
          :class="['turn-over flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl', (result.choice == 'SABOTAGE' ? 'bg-evil' : 'bg-good')]"
        >
          <GameIcon :name="result.choice == 'SABOTAGE' ? 'dagger' : words.goodIcon" class="size-9!" />
          {{result.choice == 'SABOTAGE' ? 'Sabotage' : 'Succeed'}}
        </div>
        <button
          v-else
          type="button"
          class="min-h-24 rounded-xl border-2 border-gold/60 bg-surface font-semibold disabled:border-line disabled:text-muted"
          :disabled="!playerIsOrganiser"
          @click="$emit('reveal-quest-vote', index)"
        >Reveal</button>
      </template>
    </div>
    <p
      v-if="questResult"
      :class="['flex items-center justify-center gap-2 rounded-xl p-3 text-center font-title text-lg', (questResult == 'FAIL' ? 'bg-evil' : 'bg-good')]"
      role="status"
    >
      <GameIcon :name="questResult == 'FAIL' ? 'dagger' : words.goodIcon" />
      The {{words.quest}} has {{questResult == 'FAIL' ? 'failed' : 'succeeded'}}.
    </p>
    <p v-if="questResult == 'FAIL'" class="text-center">Only {{words.evil}} can sabotage. Who was it?</p>
    <ActionBar
      :label="playerIsOrganiser ? 'Continue' : ''"
      :disabled="!questResult"
      :text="waitingText"
      @action="$emit('player-ready')"
    />
  </section>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import GameIcon from "@/components/ui/GameIcon.vue";
import StepHeading from "@/components/ui/StepHeading.vue";
import { injectWords } from "@/games";

export default {
  emits: ["player-ready", "reveal-quest-vote"],
  name: "QuestResultReveal",
  inject: injectWords,
  components: { ActionBar, GameIcon, StepHeading },
  props: {
    playerIsOrganiser: Boolean,
    organiserName: String,
    results: Array,
    questResult: String,
    sabotagesToFail: Number,
    waitingText: String
  },
  computed: {
    lines() {
      const lines = [
        this.playerIsOrganiser
          ? "Reveal the votes one by one."
          : `${this.organiserName} is revealing the votes.`
      ];
      if (this.sabotagesToFail > 1) {
        lines.push(`This ${this.words.quest} only fails with two Sabotages.`);
      }
      return lines;
    }
  }
};
</script>
