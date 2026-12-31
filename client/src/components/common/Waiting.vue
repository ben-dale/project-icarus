<template>
  <section class="flex flex-1 flex-col gap-4">
    <StepHeading :title="title" :lines="lines" />
    <PlayerGrid v-if="players" :players="players" :leaderId="leaderId" :showReady="showReady" />
    <ActionBar :text="waitingText" />
  </section>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import PlayerGrid from "@/components/common/PlayerGrid.vue";
import StepHeading from "@/components/ui/StepHeading.vue";

export default {
  name: "Waiting",
  components: { ActionBar, PlayerGrid, StepHeading },
  props: {
    title: String,
    lines: Array,
    players: Array,
    leaderId: String,
    showReady: Boolean,
    waitingText: String
  }
};
</script>
