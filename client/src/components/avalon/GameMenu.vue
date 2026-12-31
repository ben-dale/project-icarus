<template>
  <button
    type="button"
    class="flex min-h-12 w-full flex-col items-center justify-center text-xs text-muted"
    @click="open = true"
  >
    <GameIcon name="scroll" class="text-gold" />
    Menu
  </button>
  <BottomSheet title="Menu" :open="open" @close="open = false">
    <p class="mb-4">Game code: <b class="tracking-widest select-all">{{roomId}}</b></p>
    <ConfirmButton
      v-if="canEnd"
      class="mb-4"
      label="Back to the lobby"
      confirmLabel="End this game for everyone?"
      @confirm="$emit('end-game')"
    />
    <template v-if="proposals">
      <h3 class="mb-2 font-semibold">Vote history</h3>
      <VoteHistory :proposals="proposals" :players="players" />
    </template>
  </BottomSheet>
</template>

<script>
import VoteHistory from "@/components/avalon/VoteHistory.vue";
import ConfirmButton from "@/components/common/ConfirmButton.vue";
import BottomSheet from "@/components/ui/BottomSheet.vue";
import GameIcon from "@/components/ui/GameIcon.vue";

export default {
  emits: ["end-game"],
  name: "GameMenu",
  components: { BottomSheet, ConfirmButton, GameIcon, VoteHistory },
  props: {
    roomId: String,
    canEnd: Boolean,
    proposals: Array, // only if there is a vote history
    players: Array
  },
  data() {
    return { open: false };
  }
};
</script>
