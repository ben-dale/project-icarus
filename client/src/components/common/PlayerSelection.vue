<template>
  <section class="flex flex-1 flex-col gap-4">
    <StepHeading :title="title" :lines="body" />
    <PlayerGrid
      :players="players"
      :leaderId="leaderId"
      selectable
      :selectedIds="proposedPlayerIds"
      :full="requiredPlayers == proposedPlayerIds.length"
      @toggle="toggle"
    />
    <ActionBar
      :label="buttonText"
      :disabled="requiredPlayers != proposedPlayerIds.length"
      @action="$emit('confirm')"
    />
  </section>
</template>

<script>
import ActionBar from "@/components/common/ActionBar.vue";
import PlayerGrid from "@/components/common/PlayerGrid.vue";
import StepHeading from "@/components/ui/StepHeading.vue";

export default {
  emits: ["confirm"],
  name: "PlayerSelection",
  components: { ActionBar, PlayerGrid, StepHeading },
  props: {
    title: String,
    body: Array,
    players: Array,
    leaderId: String,
    requiredPlayers: Number,
    proposedPlayerIds: Array,
    buttonText: String,
    onPlayerSelected: Function,
    onPlayerDeselected: Function
  },
  methods: {
    toggle(playerId) {
      if (this.proposedPlayerIds.includes(playerId)) {
        this.onPlayerDeselected(playerId);
      } else {
        this.onPlayerSelected(playerId);
      }
    }
  }
};
</script>
