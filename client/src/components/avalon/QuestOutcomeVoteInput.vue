<template>
  <section class="flex flex-1 flex-col gap-4">
    <StepHeading title="You are on the quest" :lines="lines" />
    <PlayerGrid :players="team" showReady />
    <p class="mt-auto min-h-6 text-center" role="status">{{note}}</p>
    <div class="grid grid-cols-2 gap-3">
      <ChoiceCard icon="chalice" label="Succeed" :selected="choice == 'SUCCEED'" :disabled="confirmed" @click="choose('SUCCEED')" />
      <ChoiceCard icon="dagger" label="Sabotage" :selected="choice == 'SABOTAGE'" :disabled="confirmed" @click="choose('SABOTAGE')" />
    </div>
    <ActionBar v-if="confirmed" :text="waitingText" />
    <ActionBar
      v-else
      label="Confirm"
      :disabled="choice == ''"
      @action="$emit('player-succeed-quest', choice == 'SUCCEED')"
    />
  </section>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import PlayerGrid from "@/components/common/PlayerGrid.vue";
import ChoiceCard from "@/components/ui/ChoiceCard.vue";
import StepHeading from "@/components/ui/StepHeading.vue";

// Must look the same for Good and Evil, as others may be looking. Only someone
// Good who taps Sabotage learns that they cannot.
export default {
  emits: ["player-succeed-quest"],
  name: "QuestOutcomeVoteInput",
  components: { ActionBar, ChoiceCard, PlayerGrid, StepHeading },
  props: {
    isEvil: Boolean,
    sabotagesToFail: Number,
    team: Array,
    vote: String, // empty until it is confirmed
    waitingText: String
  },
  data() {
    return { selected: "", note: "" };
  },
  computed: {
    confirmed() {
      return Boolean(this.vote);
    },
    choice() {
      return this.vote || this.selected;
    },
    lines() {
      const lines = ["How would you like to proceed? Your vote will be kept anonymous."];
      if (this.sabotagesToFail > 1) {
        lines.push("This quest only fails with two Sabotages.");
      }
      return lines;
    }
  },
  methods: {
    choose(choice) {
      const allowed = choice == "SUCCEED" || this.isEvil;
      this.note = allowed ? "" : "Good players can only choose Succeed.";
      if (allowed) {
        this.selected = choice;
      }
    }
  }
};
</script>
